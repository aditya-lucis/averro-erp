<script setup lang="ts">
/** Vendor master — searchable supplier directory with evaluation snapshot. */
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
import { formatIDR } from '@/utils/format'
import type { ColumnDef, Partner } from '@/types'
import { useResource } from '@/composables/useResource'

const { t } = useI18n()

const { data: vendors, isLoading, refetch } = useQuery({
  queryKey: ['master', 'vendors'],
  queryFn: () => api.get<Partner[]>('procurement/vendors'),
})

/* PO stats per vendor for the KPI strip and modal detail */
const { data: poRows } = useResource<Record<string, unknown>[]>(['po', 'all', 'vendors-page'], 'procurement/purchase-orders', { perPage: 100, companyId: 'ALL' })

const q = ref('')
const category = ref('')
const city = ref('')

const categories = computed(() => [...new Set((vendors.value ?? []).map((v) => v.category ?? 'Lainnya'))].sort())
const cities = computed(() => [...new Set((vendors.value ?? []).map((v) => v.city))].sort())

const filtered = computed(() => {
  let out = vendors.value ?? []
  const needle = q.value.trim().toLowerCase()
  if (needle) out = out.filter((v) => `${v.name} ${v.code} ${v.contact} ${v.city}`.toLowerCase().includes(needle))
  if (category.value) out = out.filter((v) => (v.category ?? 'Lainnya') === category.value)
  if (city.value) out = out.filter((v) => v.city === city.value)
  return out
})

const columns: ColumnDef[] = [
  { key: 'code', label: { id: 'Kode', en: 'Code' }, type: 'text', width: '90px' },
  { key: 'name', label: { id: 'Nama Pemasok', en: 'Vendor Name' }, type: 'text' },
  { key: 'category', label: { id: 'Kategori', en: 'Category' }, type: 'text' },
  { key: 'city', label: { id: 'Kota', en: 'City' }, type: 'text' },
  { key: 'contact', label: { id: 'Kontak', en: 'Contact' }, type: 'text' },
  { key: 'terms', label: { id: 'Termin', en: 'Terms' }, type: 'text' },
  { key: 'rating', label: { id: 'Rating', en: 'Rating' }, type: 'number', align: 'center' },
  { key: 'npwp', label: { id: 'NPWP', en: 'NPWP' }, type: 'text', hidden: true },
]

/* Detail modal */
const selected = ref<Partner | null>(null)
const selectedPos = computed(() =>
  (poRows.value ?? []).filter((r) => (r.counterparty as { name?: string } | undefined)?.name === selected.value?.name),
)

function openDetail(row: Record<string,unknown>) {
  selected.value = row as unknown as Partner
}

const avgRating = computed(() => {
  const list = vendors.value ?? []
  return list.length ? (list.reduce((s, v) => s + (v.rating ?? 0), 0) / list.length).toFixed(1) : '—'
})
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">Pemasok (Vendor Master)</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Direktori pemasok aktif — data induk bersama modul Pengadaan</p>
      </div>
      <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Pemasok Terdaftar" :value="String(vendors?.length ?? 0)" icon="building" />
      <KpiCard label="Kota Jangkauan" :value="String(cities.length)" icon="mapPin" tone="positive" />
      <KpiCard label="Rating Rata-rata" :value="String(avgRating)" icon="star" tone="positive" />
      <KpiCard label="PO Vendor Ini" :value="String(poRows?.length ?? 0)" icon="package" hint="Semua vendor · data demo" />
    </div>

    <Card>
      <div class="mb-4 grid gap-3 md:grid-cols-3">
        <Input v-model="q" placeholder="Cari nama / kode / kontak…" />
        <Select v-model="category">
          <option value="">Semua kategori</option>
          <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
        </Select>
        <Select v-model="city">
          <option value="">Semua kota</option>
          <option v-for="c in cities" :key="c" :value="c">{{ c }}</option>
        </Select>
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

    <Modal :open="Boolean(selected)" @close="selected = null" :title="selected?.name ?? ''" size="lg">
      <div v-if="selected" class="space-y-4">
        <div class="grid gap-3 sm:grid-cols-2">
          <div><p class="text-xs text-slate-400">Kode</p><p class="font-medium">{{ selected.code }}</p></div>
          <div><p class="text-xs text-slate-400">NPWP</p><p class="font-medium">{{ selected.npwp ?? '—' }}</p></div>
          <div><p class="text-xs text-slate-400">Kategori</p><p class="font-medium">{{ selected.category ?? '—' }}</p></div>
          <div><p class="text-xs text-slate-400">Kontak</p><p class="font-medium">{{ selected.contact }}</p></div>
          <div><p class="text-xs text-slate-400">Termin</p><p class="font-medium">{{ selected.terms }}</p></div>
          <div><p class="text-xs text-slate-400">Status</p>
            <Badge :tone="selected.isBlacklisted ? 'danger' : 'success'">{{ selected.isBlacklisted ? 'Blacklist' : 'Aktif' }}</Badge>
          </div>
        </div>
        <div>
          <p class="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">PO terakhir dengan pemasok ini ({{ selectedPos.length }})</p>
          <ul class="space-y-1 text-sm text-slate-500 dark:text-slate-400">
            <li v-for="p in selectedPos.slice(0, 5)" :key="String(p.id)">
              • {{ p.docNumber }} — {{ formatIDR(Number(p.amount)) }} · {{ p.status }}
            </li>
            <li v-if="selectedPos.length === 0">• Belum ada PO pada data demo</li>
          </ul>
        </div>
        <div class="flex flex-wrap gap-2">
          <RouterLink :to="`/procurement/purchase-orders?q=${encodeURIComponent(selected.code)}`">
            <Button variant="outline" size="sm">Lihat PO Pemasok</Button>
          </RouterLink>
          <RouterLink to="/procurement/vendor-evaluations">
            <Button variant="outline" size="sm">Evaluasi Pemasok</Button>
          </RouterLink>
        </div>
      </div>
    </Modal>
  </div>
</template>
