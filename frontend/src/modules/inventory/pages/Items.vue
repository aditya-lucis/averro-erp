<script setup lang="ts">
/** Item master — stock by warehouse, valuation method, lot/serial flags. */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import Select from '@/components/ui/Select.vue'
import Modal from '@/components/ui/Modal.vue'
import Badge from '@/components/ui/Badge.vue'
import DataTable from '@/components/data/DataTable.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import { formatIDR, formatQty } from '@/utils/format'
import type { ColumnDef, Item, Warehouse } from '@/types'
import { useResource } from '@/composables/useResource'

const { t } = useI18n()

const { data: items, isLoading, refetch } = useQuery({
  queryKey: ['master', 'items'],
  queryFn: () => api.get<Item[]>('inventory/items'),
})
const { data: warehouses } = useResource<Warehouse[]>(['master', 'warehouses'], 'org/warehouses')

const q = ref('')
const category = ref('')
const onlyLow = ref(false)

const categories = computed(() => [...new Set((items.value ?? []).map((i) => i.category))].sort())

const stockOf = (i: Item) => Object.values(i.stock ?? {}).reduce((a, b) => a + b, 0)

const filtered = computed(() => {
  let out = items.value ?? []
  const needle = q.value.trim().toLowerCase()
  if (needle) out = out.filter((i) => `${i.name} ${i.code} ${i.category}`.toLowerCase().includes(needle))
  if (category.value) out = out.filter((i) => i.category === category.value)
  if (onlyLow.value) out = out.filter((i) => stockOf(i) < i.reorderPoint)
  return out
})

const columns: ColumnDef[] = [
  { key: 'code', label: { id: 'Kode', en: 'Code' }, type: 'text', width: '100px' },
  { key: 'name', label: { id: 'Nama Item', en: 'Item Name' }, type: 'text' },
  { key: 'category', label: { id: 'Kategori', en: 'Category' }, type: 'text' },
  { key: 'uom', label: { id: 'Satuan', en: 'UoM' }, type: 'text', align: 'center' },
  { key: 'stockTotal', label: { id: 'Stok Total', en: 'Total Stock' }, type: 'qty' },
  { key: 'reorderPoint', label: { id: 'Titik Pesan', en: 'Reorder Point' }, type: 'qty' },
  { key: 'method', label: { id: 'Valuasi', en: 'Valuation' }, type: 'text' },
  { key: 'cost', label: { id: 'Harga Pokok', en: 'Cost' }, type: 'money' },
  { key: 'price', label: { id: 'Harga Jual', en: 'Price' }, type: 'money' },
]

const rowsWithStock = computed(() =>
  filtered.value.map((i) => ({ ...i, stockTotal: stockOf(i) })),
)

const selected = ref<Item | null>(null)
function openDetail(row: Record<string, unknown>) {
  selected.value = row as unknown as Item
}

const stockRows = computed(() => {
  const i = selected.value
  if (!i) return []
  return Object.entries(i.stock ?? {}).map(([whId, qty]) => {
    const wh = (warehouses.value ?? []).find((w) => w.id === whId)
    return { warehouse: wh?.name ?? whId, city: wh?.city ?? '—', qty, value: qty * i.cost }
  })
})

const lowCount = computed(() => (items.value ?? []).filter((i) => stockOf(i) < i.reorderPoint).length)
const totalValue = computed(() => (items.value ?? []).reduce((s, i) => s + stockOf(i) * i.cost, 0))
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">Item (Master Barang)</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Barang dagang, bahan baku, sparepart, jasa — metode valuasi per item</p>
      </div>
      <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Item Terdaftar" :value="String(items?.length ?? 0)" icon="package" />
      <KpiCard label="Nilai Persediaan" :value="formatIDR(totalValue)" icon="inventory" />
      <KpiCard label="Perlu Reorder" :value="String(lowCount)" icon="warning" tone="warning" />
      <KpiCard label="Lacak Lot/Seri" :value="String((items ?? []).filter((i) => i.trackLot || i.trackSerial).length)" icon="scan" tone="positive" />
    </div>

    <Card>
      <div class="mb-4 grid gap-3 md:grid-cols-3">
        <Input v-model="q" placeholder="Cari kode / nama / kategori…" />
        <Select v-model="category">
          <option value="">Semua kategori</option>
          <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
        </Select>
        <label class="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <input v-model="onlyLow" type="checkbox" class="rounded border-slate-300 dark:border-slate-600" />
          Hanya di bawah titik pesan
        </label>
      </div>
      <DataTable
        :columns="columns"
        :rows="rowsWithStock as unknown as Record<string, unknown>[]"
        :loading="isLoading"
        row-key="id"
        :page="1"
        :per-page="rowsWithStock.length"
        :total="rowsWithStock.length"
        @row-click="openDetail"
      >
        <template #actions="{ row }">
          <Button variant="ghost" size="sm" @click.stop="openDetail(row)">Detail</Button>
        </template>
      </DataTable>
    </Card>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>

    <Modal :open="Boolean(selected)" @close="selected = null" :title="selected?.name ?? ''" size="lg">
      <div v-if="selected" class="space-y-4">
        <div class="flex flex-wrap gap-2">
          <Badge tone="primary">{{ selected.code }}</Badge>
          <Badge tone="info">{{ selected.method }}</Badge>
          <Badge v-if="selected.trackLot" tone="warning">Lot</Badge>
          <Badge v-if="selected.trackSerial" tone="warning">Serial</Badge>
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <div><p class="text-xs text-slate-400">Kategori</p><p class="font-medium">{{ selected.category }}</p></div>
          <div><p class="text-xs text-slate-400">Satuan</p><p class="font-medium">{{ selected.uom }}</p></div>
          <div><p class="text-xs text-slate-400">Harga pokok</p><p class="font-medium tnum">{{ formatIDR(selected.cost) }}</p></div>
          <div><p class="text-xs text-slate-400">Harga jual</p><p class="font-medium tnum">{{ formatIDR(selected.price) }}</p></div>
        </div>
        <div>
          <p class="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Stok per gudang</p>
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-slate-200 text-left text-xs text-slate-400 dark:border-slate-700">
                <th class="py-1.5">Gudang</th><th class="py-1.5">Kota</th><th class="py-1.5 text-right">Qty</th><th class="py-1.5 text-right">Nilai</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(s, k) in stockRows" :key="k" class="border-b border-slate-100 dark:border-slate-800">
                <td class="py-1.5">{{ s.warehouse }}</td><td class="py-1.5">{{ s.city }}</td>
                <td class="py-1.5 text-right tnum">{{ formatQty(s.qty) }}</td>
                <td class="py-1.5 text-right tnum">{{ formatIDR(s.value) }}</td>
              </tr>
              <tr v-if="stockRows.length === 0"><td colspan="4" class="py-2 text-center text-slate-400">Item jasa / tanpa stok</td></tr>
            </tbody>
          </table>
        </div>
        <div class="flex flex-wrap gap-2">
          <RouterLink :to="`/inventory/stock-ledger?item=${encodeURIComponent(selected.code)}`">
            <Button variant="outline" size="sm">Kartu Stok Item Ini</Button>
          </RouterLink>
          <RouterLink to="/procurement/requisitions/new">
            <Button variant="primary" size="sm">Usulkan Pembelian</Button>
          </RouterLink>
        </div>
      </div>
    </Modal>
  </div>
</template>
