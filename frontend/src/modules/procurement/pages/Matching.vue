<script setup lang="ts">
/**
 * Three-Way Matching workbench (BR-FIN-001) — reconciles PO ↔ GRN ↔ AP Bill
 * per item with the 2% / Rp 500.000 line tolerance [ASUMSI], and links to the
 * AP bill detail where the matching action actually runs.
 */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useResource } from '@/composables/useResource'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import Select from '@/components/ui/Select.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import DataTable from '@/components/data/DataTable.vue'
import { formatIDR } from '@/utils/format'
import type { BaseDoc, ColumnDef } from '@/types'

const { t } = useI18n()

interface MatchLine {
  itemCode: string
  itemName: string
  uom: string
  ordered: number
  received: number
  billedQty: number
  poPrice: number
  billPrice: number
  qtyOk: boolean
  priceOk: boolean
  variance: number
}

const TOL_PCT = 0.02
const TOL_IDR = 500_000

const { data: poPage } = useResource<Record<string, unknown>>(['po', 'match-list'], 'procurement/purchase-orders', { perPage: 100, companyId: 'ALL' })
const { data: grnPage } = useResource<Record<string, unknown>>(['grn', 'match-list'], 'procurement/goods-receipts', { perPage: 100, companyId: 'ALL' })
const { data: billPage } = useResource<Record<string, unknown>>(['ap-bill', 'match-list'], 'finance/vendor-bills', { perPage: 100, companyId: 'ALL' })

const pos = computed(() => ((poPage.value as { items?: BaseDoc[] } | undefined)?.items ?? []) as BaseDoc[])
const selectedPoNumber = ref('')
const poOptions = computed(() =>
  pos.value
    .filter((p) => ['APPROVED', 'IN_PROGRESS', 'COMPLETED'].includes(p.status))
    .map((p) => ({ value: p.docNumber, label: `${p.docNumber} — ${p.counterparty?.name ?? ''}` })),
)
const po = computed(() => pos.value.find((p) => p.docNumber === selectedPoNumber.value))

const grns = computed(() => ((grnPage.value as { items?: BaseDoc[] } | undefined)?.items ?? []) as BaseDoc[])
const bills = computed(() => ((billPage.value as { items?: BaseDoc[] } | undefined)?.items ?? []) as BaseDoc[])

/* GRNs and bills tied to the selected PO (by PO reference) */
const linkedGrns = computed(() => (po.value ? grns.value.filter((g) => (g.meta as Record<string, unknown> | undefined)?.poRef === po.value?.docNumber) : []))
const linkedBills = computed(() => (po.value ? bills.value.filter((b) => (b.meta as Record<string, unknown> | undefined)?.poRef === po.value?.docNumber) : []))

function sumBy(rows: BaseDoc[], code: string, field: string): number {
  return rows.reduce((s, r) => {
    const lines = (r.lines ?? []) as Record<string, unknown>[]
    return s + lines.filter((l) => l.itemCode === code).reduce((a, l) => a + Number(l[field] ?? 0), 0)
  }, 0)
}

const matchLines = computed<MatchLine[]>(() => {
  const p = po.value
  if (!p) return []
  const out: MatchLine[] = []
  for (const l of (p.lines ?? []) as Record<string, unknown>[]) {
    const code = String(l.itemCode ?? '')
    const ordered = Number(l.qty ?? 0)
    const received = sumBy(linkedGrns.value, code, 'qty')
    const billedQty = sumBy(linkedBills.value, code, 'qty')
    const poPrice = Number(l.price ?? 0)
    const billPrice = linkedBills.value.length
      ? Number(((linkedBills.value[0].lines ?? []) as Record<string, unknown>[]).find((bl) => bl.itemCode === code)?.price ?? poPrice)
      : poPrice
    const qtyOk = received === 0 ? false : Math.abs(billedQty - received) <= Math.max(1, received * TOL_PCT)
    const priceOk = Math.abs(billPrice - poPrice) * Math.max(billedQty, 1) <= Math.max(TOL_IDR, poPrice * billedQty * TOL_PCT)
    out.push({
      itemCode: code,
      itemName: String(l.itemName ?? code),
      uom: String(l.uom ?? ''),
      ordered,
      received,
      billedQty,
      poPrice,
      billPrice,
      qtyOk,
      priceOk,
      variance: (billPrice - poPrice) * billedQty,
    })
  }
  return out
})

const overall = computed(() => {
  if (matchLines.value.length === 0) return { state: 'NO_DATA', cls: 'warning' as const }
  const allOk = matchLines.value.every((l) => l.qtyOk && l.priceOk)
  const anyBilled = matchLines.value.some((l) => l.billedQty > 0)
  if (allOk && anyBilled) return { state: 'MATCHED', cls: 'success' as const }
  if (!anyBilled) return { state: 'AWAITING_BILL', cls: 'warning' as const }
  return { state: 'EXCEPTION', cls: 'danger' as const }
})

const lineColumns: ColumnDef[] = [
  { key: 'itemCode', label: { id: 'Item', en: 'Item' }, type: 'text' },
  { key: 'itemName', label: { id: 'Nama', en: 'Name' }, type: 'text' },
  { key: 'ordered', label: { id: 'Dipesan', en: 'Ordered' }, type: 'qty' },
  { key: 'received', label: { id: 'Diterima', en: 'Received' }, type: 'qty' },
  { key: 'billedQty', label: { id: 'Ditagih', en: 'Billed' }, type: 'qty' },
  { key: 'poPrice', label: { id: 'Harga PO', en: 'PO Price' }, type: 'money' },
  { key: 'billPrice', label: { id: 'Harga Tagihan', en: 'Bill Price' }, type: 'money' },
  { key: 'variance', label: { id: 'Selisih', en: 'Variance' }, type: 'money' },
]

const stateLabels: Record<string, string> = {
  NO_DATA: 'Belum ada data — pilih PO',
  MATCHED: 'MATCHED — PO, penerimaan, dan tagihan sesuai toleransi',
  AWAITING_BILL: 'MENUNGGU TAGIHAN — tagihan pemasok belum diterima',
  EXCEPTION: 'EXCEPTION — selisih melewati toleransi 2% / Rp 500.000',
}

const selectedFirstBill = computed(() => linkedBills.value[0])

const matchableBills = computed(() => linkedBills.value.filter((b) => (b.meta as Record<string, unknown> | undefined)?.matchStatus !== 'MATCHED'))
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">Matching 3-Arah</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">PO ↔ Penerimaan ↔ Tagihan — toleransi 2% / Rp 500.000 per baris [ASUMSI]</p>
      </div>
      <div class="flex items-center gap-2">
        <Badge :tone="overall.cls">{{ overall.state }}</Badge>
        <RouterLink to="/finance/vendor-bills"><Button variant="outline" size="sm">Buka Tagihan (AP)</Button></RouterLink>
      </div>
    </div>

    <Card>
      <div class="grid gap-3 md:grid-cols-2">
        <div>
          <label class="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">Purchase Order</label>
          <Select v-model="selectedPoNumber">
            <option value="">— Pilih PO —</option>
            <option v-for="o in poOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
          </Select>
        </div>
        <div v-if="po" class="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
          <p><span class="text-slate-500">Pemasok:</span> <span class="font-medium">{{ po.counterparty?.name }}</span></p>
          <p><span class="text-slate-500">Nilai:</span> <span class="font-medium tnum">{{ formatIDR(po.amount) }}</span> · <span class="text-slate-500">Status:</span> {{ po.status }}</p>
          <p><span class="text-slate-500">GRN terkait:</span> {{ linkedGrns.length }} · <span class="text-slate-500">Tagihan:</span> {{ linkedBills.length }}</p>
        </div>
      </div>
      <p class="mt-3 text-sm text-slate-600 dark:text-slate-300">{{ stateLabels[overall.state] }}</p>
    </Card>

    <Card v-if="po" title="Perbandingan per Item">
      <DataTable
        :columns="lineColumns"
        :rows="matchLines as unknown as Record<string, unknown>[]"
        row-key="itemCode"
        :page="1"
        :per-page="matchLines.length"
        :total="matchLines.length"
        dense
      >
        <template #actions="{ row }">
          <span v-if="row.qtyOk && row.priceOk" class="text-xs font-medium text-emerald-600 dark:text-emerald-400">OK</span>
          <span v-else class="text-xs font-medium text-rose-600 dark:text-rose-400">VARIAN</span>
        </template>
      </DataTable>
      <div class="mt-4 grid gap-3 text-sm text-slate-500 dark:text-slate-400 md:grid-cols-3">
        <p>• Qty diterima dihitung agregat dari seluruh GRN yang merujuk PO ini.</p>
        <p>• Selisih harga dinilai terhadap toleransi sebelum tagihan dapat dicairkan.</p>
        <p>• Status tagihan saat ini: <span class="font-medium">{{ selectedFirstBill?.docNumber ?? '—' }}</span></p>
      </div>
      <div class="mt-4 flex flex-wrap gap-2">
        <RouterLink v-for="b in matchableBills" :key="b.id" :to="`/finance/vendor-bills/${b.id}`">
          <Button variant="primary" size="sm">Jalankan Matching pada {{ b.docNumber }}</Button>
        </RouterLink>
        <RouterLink v-if="linkedBills.length === 0 && po" to="/finance/vendor-bills/new">
          <Button variant="outline" size="sm">Catat Tagihan Pemasok</Button>
        </RouterLink>
      </div>
    </Card>

    <EmptyState
      v-else
      icon="scale"
      title="Pilih Purchase Order"
      body="Pilih PO untuk melihat rekonsiliasi tiga arah antara pesanan, penerimaan barang, dan tagihan pemasok."
    />

    <Card title="Kebijakan Matching">
      <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
        <li>• Tagihan hanya dapat dicatat bila PO dan GRN tersedia (BR-FIN-001 three-way matching).</li>
        <li>• Toleransi baris: 2% kuantitas atau Rp 500.000 nilai [ASUMSI — menunggu keputusan klien].</li>
        <li>• Melewati toleransi menghasilkan ekscepsi untuk ditindaklanjuti pembeli — bukan blokir keras.</li>
        <li>• Matching dicatat pada tagihan (AP Bill) melalui aksi "Matching 3-Arah".</li>
      </ul>
    </Card>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>
  </div>
</template>
