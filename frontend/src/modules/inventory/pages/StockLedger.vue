<script setup lang="ts">
/**
 * Kartu Stok (Stock Ledger) — per-item movement history composed from posted
 * warehouse documents (GRN in, goods issue out, transfer in/out, adjustment).
 */
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import { useResource } from '@/composables/useResource'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Select from '@/components/ui/Select.vue'
import Badge from '@/components/ui/Badge.vue'
import DataTable from '@/components/data/DataTable.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { formatIDR, formatQty } from '@/utils/format'
import type { BaseDoc, ColumnDef, Item } from '@/types'

const { t } = useI18n()
const route = useRoute()

const { data: items } = useQuery({
  queryKey: ['master', 'items'],
  queryFn: () => api.get<Item[]>('inventory/items'),
})

const itemCode = ref(String(route.query.item ?? ''))
watch(
  () => route.query.item,
  (v) => (itemCode.value = String(v ?? itemCode.value)),
)

const itemOptions = computed(() =>
  (items.value ?? [])
    .filter((i) => Object.keys(i.stock ?? {}).length > 0)
    .map((i) => ({ value: i.code, label: `${i.code} — ${i.name}` })),
)
const item = computed(() => (items.value ?? []).find((i) => i.code === itemCode.value))

/* Source documents (all companies demo scope; movement ledger is read-only) */
const { data: grnPage } = useResource<Record<string, unknown>>(['grn', 'ledger'], 'procurement/goods-receipts', { perPage: 100, companyId: 'ALL' })
const { data: issuePage } = useResource<Record<string, unknown>>(['goods-issue', 'ledger'], 'inventory/goods-issues', { perPage: 100, companyId: 'ALL' })
const { data: trfPage } = useResource<Record<string, unknown>>(['stock-transfer', 'ledger'], 'inventory/transfers', { perPage: 100, companyId: 'ALL' })
const { data: adjPage } = useResource<Record<string, unknown>>(['stock-adjustment', 'ledger'], 'inventory/adjustments', { perPage: 100, companyId: 'ALL' })

interface Move {
  date: string
  doc: string
  kind: string
  inQty: number
  outQty: number
  balance: number
  unitCost: number
  ref: string
}

const moves = computed<Move[]>(() => {
  const code = itemCode.value
  if (!code) return []
  const out: Move[] = []
  const push = (m: Omit<Move, 'balance'>) => out.push({ ...m, balance: 0 })
  const active = (doc: BaseDoc) => ['POSTED', 'COMPLETED'].includes(doc.status)

  for (const g of ((grnPage.value as { items?: BaseDoc[] } | undefined)?.items ?? [])) {
    if (!active(g)) continue
    for (const l of (g.lines ?? []) as Record<string, unknown>[]) {
      if (String(l.itemCode) !== code) continue
      push({ date: g.docDate, doc: g.docNumber, kind: 'Masuk (GRN)', inQty: Number(l.qty ?? 0), outQty: 0, unitCost: Number(Number(l.qty ?? 0) ? Math.round((g.amount || 0) / (Number(l.qty ?? 0) || 1)) : 0), ref: `/procurement/goods-receipts/${g.id}` })
    }
  }
  for (const gi of ((issuePage.value as { items?: BaseDoc[] } | undefined)?.items ?? [])) {
    if (!active(gi)) continue
    for (const l of (gi.lines ?? []) as Record<string, unknown>[]) {
      if (String(l.itemCode) !== code) continue
      push({ date: gi.docDate, doc: gi.docNumber, kind: 'Keluar (Pengeluaran)', inQty: 0, outQty: Number(l.qty ?? 0), unitCost: Number(l.price ?? 0), ref: `/inventory/goods-issues/${gi.id}` })
    }
  }
  for (const tr of ((trfPage.value as { items?: BaseDoc[] } | undefined)?.items ?? [])) {
    if (!active(tr)) continue
    for (const l of (tr.lines ?? []) as Record<string, unknown>[]) {
      if (String(l.itemCode) !== code) continue
      const meta = (tr.meta ?? {}) as Record<string, unknown>
      push({ date: tr.docDate, doc: tr.docNumber, kind: `Transfer ${tr.warehouseId} → ${meta.toWarehouse ?? '?'}`, inQty: 0, outQty: 0, unitCost: 0, ref: `/inventory/transfers/${tr.id}` })
      void l
    }
  }
  for (const ad of ((adjPage.value as { items?: BaseDoc[] } | undefined)?.items ?? [])) {
    if (!active(ad)) continue
    for (const l of (ad.lines ?? []) as Record<string, unknown>[]) {
      if (String(l.itemCode) !== code) continue
      const qty = Number(l.qty ?? 0)
      push({ date: ad.docDate, doc: ad.docNumber, kind: 'Koreksi (Penyesuaian)', inQty: qty > 0 ? qty : 0, outQty: qty < 0 ? -qty : 0, unitCost: Number(l.price ?? 0), ref: `/inventory/adjustments/${ad.id}` })
    }
  }
  out.sort((a, b) => a.date.localeCompare(b.date))
  let bal = 0
  for (const m of out) {
    bal += m.inQty - m.outQty
    m.balance = bal
  }
  return out.reverse()
})

const columns: ColumnDef[] = [
  { key: 'date', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
  { key: 'doc', label: { id: 'Dokumen', en: 'Document' }, type: 'text' },
  { key: 'kind', label: { id: 'Jenis', en: 'Kind' }, type: 'text' },
  { key: 'inQty', label: { id: 'Masuk', en: 'In' }, type: 'qty' },
  { key: 'outQty', label: { id: 'Keluar', en: 'Out' }, type: 'qty' },
  { key: 'balance', label: { id: 'Saldo', en: 'Balance' }, type: 'qty' },
  { key: 'unitCost', label: { id: 'Nilai/Unit', en: 'Unit Value' }, type: 'money' },
]

const totalIn = computed(() => moves.value.reduce((s, m) => s + m.inQty, 0))
const totalOut = computed(() => moves.value.reduce((s, m) => s + m.outQty, 0))
const currentValue = computed(() => (item.value ? Object.values(item.value.stock ?? {}).reduce((a, b) => a + b, 0) * item.value.cost : 0))
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">Kartu Stok</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Riwayat pergerakan per item — disusun dari dokumen gudang yang telah diposting</p>
      </div>
      <div class="flex items-center gap-2">
        <Badge tone="info">Valuasi: {{ item?.method ?? '—' }}</Badge>
      </div>
    </div>

    <Card>
      <div class="grid gap-3 md:grid-cols-2">
        <div>
          <label class="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">Item</label>
          <Select v-model="itemCode">
            <option value="">— Pilih item —</option>
            <option v-for="o in itemOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
          </Select>
        </div>
        <div v-if="item" class="grid grid-cols-3 gap-3 text-sm">
          <div><p class="text-xs text-slate-400">Stok Kini</p><p class="font-semibold tnum">{{ formatQty(Object.values(item.stock ?? {}).reduce((a, b) => a + b, 0)) }} {{ item.uom }}</p></div>
          <div><p class="text-xs text-slate-400">Nilai</p><p class="font-semibold tnum">{{ formatIDR(currentValue) }}</p></div>
          <div><p class="text-xs text-slate-400">Titik Pesan</p><p class="font-semibold tnum">{{ formatQty(item.reorderPoint) }}</p></div>
        </div>
      </div>
    </Card>

    <Card v-if="itemCode" title="Pergerakan (terbaru lebih dulu)">
      <DataTable
        :columns="columns"
        :rows="moves as unknown as Record<string, unknown>[]"
        row-key="doc"
        :page="1"
        :per-page="moves.length"
        :total="moves.length"
        dense
      >
        <template #actions="{ row }">
          <RouterLink :to="String(row.ref ?? '')"><Button variant="ghost" size="sm">Buka</Button></RouterLink>
        </template>
      </DataTable>
      <div class="mt-3 flex gap-6 text-sm text-slate-500 dark:text-slate-400">
        <p>Total masuk: <span class="font-medium text-emerald-600 dark:text-emerald-400 tnum">{{ formatQty(totalIn) }}</span></p>
        <p>Total keluar: <span class="font-medium text-rose-600 dark:text-rose-400 tnum">{{ formatQty(totalOut) }}</span></p>
      </div>
    </Card>

    <EmptyState
      v-else
      icon="journal"
      title="Pilih item"
      body="Pilih item untuk melihat kartu stok — masuk dari GRN, keluar dari pengeluaran/transfer, dan koreksi dari penyesuaian."
    />
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>
  </div>
</template>
