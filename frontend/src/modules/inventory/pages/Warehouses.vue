<script setup lang="ts">
/** Warehouse master — sites, bins and live utilization from item stock. */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api, isMockMode } from '@/api'
import { useAuthStore } from '@/stores/auth'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Select from '@/components/ui/Select.vue'
import Modal from '@/components/ui/Modal.vue'
import Badge from '@/components/ui/Badge.vue'
import ProgressBar from '@/components/ui/ProgressBar.vue'
import DataTable from '@/components/data/DataTable.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import { formatIDR } from '@/utils/format'
import type { ColumnDef, Item, Warehouse } from '@/types'

const { t } = useI18n()
const auth = useAuthStore()

const { data: warehouses, isLoading, refetch } = useQuery({
  queryKey: ['master', 'warehouses'],
  queryFn: () => api.get<Warehouse[]>('org/warehouses'),
})

const { data: items } = useQuery({
  queryKey: ['master', 'items', 'warehouses-page'],
  queryFn: () => api.get<Item[]>('inventory/items'),
})

const companyFilter = ref('')

/* Per-warehouse aggregates derived from item stock (all companies, demo data). */
interface WhRow extends Warehouse {
  company: string
  skus: number
  units: number
  stockValue: number
  utilization: number
}

const rows = computed<WhRow[]>(() => {
  const list = warehouses.value ?? []
  const itList = items.value ?? []
  return list.map((w) => {
    let skus = 0
    let units = 0
    let value = 0
    for (const it of itList) {
      const qty = it.stock[w.id] ?? 0
      if (qty > 0) {
        skus += 1
        units += qty
        value += qty * it.cost
      }
    }
    // bins in use derived from SKU spread; utilization shown against capacity
    const capacity = Math.max(w.bins, skus)
    return { ...w, company: companyName(w.companyId), skus, units, stockValue: value, utilization: Math.round((skus / capacity) * 100) }
  })
})

function companyName(id: string): string {
  const c = auth.companies.find((x) => x.id === id)
  return c?.name ?? id
}

const filtered = computed(() => {
  if (!companyFilter.value) return rows.value
  return rows.value.filter((r) => r.companyId === companyFilter.value)
})

const columns: ColumnDef[] = [
  { key: 'code', label: { id: 'Kode', en: 'Code' }, type: 'text', width: '80px' },
  { key: 'name', label: { id: 'Nama Gudang', en: 'Warehouse Name' }, type: 'text' },
  { key: 'company', label: { id: 'Entitas', en: 'Entity' }, type: 'text' },
  { key: 'city', label: { id: 'Kota', en: 'City' }, type: 'text' },
  { key: 'manager', label: { id: 'Penanggung Jawab', en: 'Manager' }, type: 'text' },
  { key: 'bins', label: { id: 'Bin', en: 'Bins' }, type: 'number', align: 'center' },
  { key: 'skus', label: { id: 'SKU Simpan', en: 'SKUs Stored' }, type: 'number', align: 'center' },
  { key: 'stockValue', label: { id: 'Nilai Stok', en: 'Stock Value' }, type: 'money' },
  { key: 'utilization', label: { id: 'Okupansi', en: 'Utilization' }, type: 'percent' },
]

const totalBins = computed(() => (warehouses.value ?? []).reduce((s, w) => s + w.bins, 0))
const totalValue = computed(() => rows.value.reduce((s, r) => s + r.stockValue, 0))
const avgUtil = computed(() => {
  const list = rows.value
  return list.length ? Math.round(list.reduce((s, r) => s + r.utilization, 0) / list.length) : 0
})

/* Detail modal with per-warehouse top stock items */
const selected = ref<WhRow | null>(null)
const selectedItems = computed(() => {
  if (!selected.value || !items.value) return []
  return items.value
    .map((it) => ({ item: it, qty: it.stock[selected.value!.id] ?? 0, value: (it.stock[selected.value!.id] ?? 0) * it.cost }))
    .filter((r) => r.qty > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 8)
})

const selectedByCategory = computed(() => {
  if (!selected.value || !items.value) return []
  const map = new Map<string, number>()
  for (const it of items.value) {
    const qty = it.stock[selected.value!.id] ?? 0
    if (qty > 0) map.set(it.category, (map.get(it.category) ?? 0) + qty * it.cost)
  }
  return [...map.entries()].map(([category, value]) => ({ category, value })).sort((a, b) => b.value - a.value)
})

function openDetail(row: Record<string, unknown>) {
  selected.value = row as unknown as WhRow
}

function kpiTone(u: number): 'positive' | 'negative' | 'warning' {
  return u >= 85 ? 'negative' : u >= 60 ? 'warning' : 'positive'
}
function badgeTone(u: number): 'success' | 'warning' | 'danger' {
  return u >= 85 ? 'danger' : u >= 60 ? 'warning' : 'success'
}
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">Gudang (Master Lokasi)</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Situs penyimpanan lintas entitas — bin, okupansi, dan nilai stok</p>
      </div>
      <div class="flex gap-2">
        <RouterLink to="/inventory/warehouse-3d">
          <Button variant="outline" size="sm">Peta 3D Gudang</Button>
        </RouterLink>
        <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Gudang Terdaftar" :value="String(warehouses?.length ?? 0)" icon="warehouse" />
      <KpiCard label="Total Bin" :value="String(totalBins)" icon="boxes" />
      <KpiCard label="Nilai Stok" :value="formatIDR(totalValue)" icon="wallet" tone="positive" />
      <KpiCard label="Okupansi Rata-rata" :value="`${avgUtil}%`" icon="percent" :tone="kpiTone(avgUtil)" />
    </div>

    <Card>
      <div class="mb-4 grid gap-3 md:grid-cols-3">
        <Select v-model="companyFilter">
          <option value="">Semua entitas</option>
          <option v-for="c in auth.companies" :key="c.id" :value="c.id">{{ c.name }}</option>
        </Select>
        <p class="self-center text-xs text-slate-400 md:col-span-2">
          Okupansi = SKU tersimpan ÷ kapasitas bin; nilai stok = kuantitas × biaya standar (FIFO/WAC).
        </p>
      </div>
      <DataTable
        :columns="columns"
        :rows="filtered as unknown as Record<string, unknown>[]"
        :loading="isLoading"
        row-key="id"
        :page="1"
        :per-page="filtered.length"
        :total="filtered.length"
        @row-click="openDetail"
      >
        <template #actions="{ row }">
          <Button variant="ghost" size="sm" @click.stop="openDetail(row)">Detail</Button>
        </template>
      </DataTable>
    </Card>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>

    <Modal :open="Boolean(selected)" :title="selected?.name ?? ''" size="lg" @close="selected = null">
      <div v-if="selected" class="space-y-4">
        <div class="grid gap-3 sm:grid-cols-2">
          <div><p class="text-xs text-slate-400">Kode / Kota</p><p class="font-medium">{{ selected.code }} · {{ selected.city }}</p></div>
          <div><p class="text-xs text-slate-400">Entitas</p><p class="font-medium">{{ selected.company }}</p></div>
          <div><p class="text-xs text-slate-400">Penanggung Jawab</p><p class="font-medium">{{ selected.manager }}</p></div>
          <div><p class="text-xs text-slate-400">Bin / SKU</p><p class="font-medium">{{ selected.bins }} bin · {{ selected.skus }} SKU</p></div>
          <div><p class="text-xs text-slate-400">Nilai Stok</p><p class="font-medium">{{ formatIDR(selected.stockValue) }}</p></div>
          <div>
            <p class="text-xs text-slate-400">Okupansi</p>
            <Badge :tone="badgeTone(selected.utilization)">{{ selected.utilization }}%</Badge>
          </div>
        </div>

        <div>
          <p class="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Nilai stok per kategori</p>
          <div class="space-y-2">
            <div v-for="c in selectedByCategory" :key="c.category" class="flex items-center gap-3">
              <span class="w-32 shrink-0 truncate text-sm text-slate-600 dark:text-slate-300">{{ c.category }}</span>
              <ProgressBar :value="Math.round((c.value / selected.stockValue) * 100)" class="flex-1" />
              <span class="w-28 shrink-0 text-right text-sm tabular-nums text-slate-500 dark:text-slate-400">{{ formatIDR(c.value) }}</span>
            </div>
          </div>
        </div>

        <div>
          <p class="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Item bernilai terbesar ({{ selectedItems.length }})</p>
          <ul class="space-y-1 text-sm text-slate-500 dark:text-slate-400">
            <li v-for="r in selectedItems" :key="r.item.id">
              • {{ r.item.code }} — {{ r.item.name }} · {{ r.qty }} {{ r.item.uom }} ({{ formatIDR(r.value) }})
            </li>
          </ul>
        </div>

        <div class="flex flex-wrap gap-2">
          <RouterLink :to="`/inventory/warehouse-3d?wh=${selected.id}`">
            <Button variant="outline" size="sm">Lihat Peta 3D</Button>
          </RouterLink>
          <RouterLink to="/inventory/stock-ledger">
            <Button variant="outline" size="sm">Kartu Stok</Button>
          </RouterLink>
        </div>
        <p v-if="isMockMode" class="text-xs text-slate-400">Alokasi per bin pada peta 3D adalah representasi demo.</p>
      </div>
    </Modal>
  </div>
</template>
