<script setup lang="ts">
/** Valuasi Persediaan — FIFO/WAC per item with stock aging snapshot. */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Select from '@/components/ui/Select.vue'
import DataTable from '@/components/data/DataTable.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import { formatIDR, formatQty } from '@/utils/format'
import type { ColumnDef, Item } from '@/types'

const { t } = useI18n()

const { data: items, refetch } = useQuery({
  queryKey: ['master', 'items'],
  queryFn: () => api.get<Item[]>('inventory/items'),
})

const methodFilter = ref('')
const stockOf = (i: Item) => Object.values(i.stock ?? {}).reduce((a, b) => a + b, 0)

const rows = computed(() => {
  const list = items.value ?? []
  return list
    .filter((i) => stockOf(i) > 0)
    .filter((i) => !methodFilter.value || i.method === methodFilter.value)
    .map((i) => ({
      code: i.code,
      name: i.name,
      category: i.category,
      method: i.method,
      qty: stockOf(i),
      uom: i.uom,
      unitCost: i.cost,
      value: stockOf(i) * i.cost,
      share: 0,
      slow: i.trackLot ? 'Perlu cek umur lot' : '',
    }))
    .sort((a, b) => b.value - a.value)
})
const total = computed(() => rows.value.reduce((s, r) => s + r.value, 0))
const rowsWithShare = computed(() => rows.value.map((r) => ({ ...r, share: total.value ? (r.value / total.value) * 100 : 0 })))

const columns: ColumnDef[] = [
  { key: 'code', label: { id: 'Kode', en: 'Code' }, type: 'text', width: '100px' },
  { key: 'name', label: { id: 'Nama Item', en: 'Item' }, type: 'text' },
  { key: 'method', label: { id: 'Metode', en: 'Method' }, type: 'text' },
  { key: 'qty', label: { id: 'Qty', en: 'Qty' }, type: 'qty' },
  { key: 'unitCost', label: { id: 'Harga Pokok', en: 'Unit Cost' }, type: 'money' },
  { key: 'value', label: { id: 'Nilai', en: 'Value' }, type: 'money' },
  { key: 'share', label: { id: 'Porsi', en: 'Share' }, type: 'percent' },
]

const fifoCount = computed(() => rows.value.filter((r) => r.method === 'FIFO').length)
const wacCount = computed(() => rows.value.filter((r) => r.method === 'WAC').length)
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">Valuasi Persediaan</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Nilai berjalan per metode valuasi — FIFO / rata-rata tertimbang (WAC)</p>
      </div>
      <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Total Nilai" :value="formatIDR(total)" icon="inventory" />
      <KpiCard label="Item Bernilai" :value="String(rows.length)" icon="package" />
      <KpiCard label="Metode FIFO" :value="String(fifoCount)" icon="gitBranch" tone="positive" />
      <KpiCard label="Metode WAC" :value="String(wacCount)" icon="percent" tone="warning" />
    </div>

    <Card>
      <div class="mb-4 max-w-xs">
        <Select v-model="methodFilter">
          <option value="">Semua metode</option>
          <option value="FIFO">FIFO</option>
          <option value="WAC">Rata-rata tertimbang (WAC)</option>
        </Select>
      </div>
      <DataTable
        :columns="columns"
        :rows="rowsWithShare as unknown as Record<string, unknown>[]"
        row-key="code"
        :page="1"
        :per-page="rowsWithShare.length"
        :total="rowsWithShare.length"
        dense
      />
      <div class="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500 dark:text-slate-400">
        <p>Nilai total kuartalan berjalan: <span class="font-semibold tnum text-slate-700 dark:text-slate-200">{{ formatIDR(total) }}</span></p>
        <p class="text-xs">{{ t('app.mockNoticeBody') }}</p>
      </div>
    </Card>

    <Card title="Catatan Metode">
      <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
        <li>• FIFO: lapisan biaya berdasarkan urutan penerimaan; keluar dari lapisan tertua.</li>
        <li>• WAC: harga pokok dihitung ulang pada setiap penerimaan (qty lama × biaya lama + masukan baru).</li>
        <li>• Perhitungan lapisan biaya dilakukan di backend — antarmuka ini menampilkan hasil valuasi.</li>
        <li>• Landed cost masuk ke harga pokok melalui dokumen LC (bukan beban periodik).</li>
        <li class="text-xs">Total qty snapshot: {{ formatQty(rows.reduce((s, r) => s + r.qty, 0)) }} unit.</li>
      </ul>
    </Card>
  </div>
</template>
