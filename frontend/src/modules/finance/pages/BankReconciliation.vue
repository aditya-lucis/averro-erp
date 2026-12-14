<script setup lang="ts">
/** Bank reconciliation — statement vs book matching (FR-FIN-006 / UD-10: statement import assumption). */
import { computed, ref } from 'vue'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import { useToastStore } from '@/stores/toast'
import { useConfirm } from '@/composables/useConfirm'
import { formatDate, formatIDR } from '@/utils/format'

const toast = useToastStore()
const { ask } = useConfirm()

/* Deterministic demo statement vs book rows */
interface ReconRow {
  id: string
  date: string
  ref: string
  description: string
  book: number
  statement: number
  matched: boolean
  type: 'in' | 'out'
}

function mk(id: string, date: string, ref: string, desc: string, amount: number, type: 'in' | 'out', matched: boolean, statementDelta = 0): ReconRow {
  return { id, date, ref, description: desc, book: type === 'in' ? amount : -amount, statement: type === 'in' ? amount + statementDelta : -amount + statementDelta, matched, type }
}

const rows = ref<ReconRow[]>([
  mk('r1', '2026-12-02', 'TRF-8821', 'Penerimaan PT Gemilang Retailindo', 42_500_000, 'in', true),
  mk('r2', '2026-12-03', 'TRF-8825', 'Penerimaan CV Berkah Abadi', 12_000_000, 'in', true),
  mk('r3', '2026-12-04', 'PY-202612-0007', 'Pembayaran PT Kimia Prima', 8_700_000, 'out', true),
  mk('r4', '2026-12-05', 'VA-9071', 'QRIS Toko Ada Selalu', 3_150_000, 'in', false),
  mk('r5', '2026-12-08', 'BI-FAST 0412', 'Penerimaan PT Andalan Niaga', 28_400_000, 'in', false, 0),
  mk('r6', '2026-12-10', 'PY-202612-0009', 'Pembayaran BPJS (autodebet)', 14_680_000, 'out', false, -50_000),
  mk('r7', '2026-12-12', 'TRF-8844', 'Penerimaan PT Sejahtera Mart', 18_600_000, 'in', true),
  mk('r8', '2026-12-15', 'CHQ-2210', 'Cek jalan kosong — cek saja', 9_800_000, 'out', false, -9_800_000),
])

const unmatched = computed(() => rows.value.filter((r) => !r.matched))
const bookSum = computed(() => rows.value.reduce((s, r) => s + r.book, 0))
const stmtSum = computed(() => rows.value.reduce((s, r) => s + r.statement, 0))
const difference = computed(() => bookSum.value - stmtSum.value)

function match(row: ReconRow) {
  if (Math.abs(row.book - row.statement) > 1) {
    toast.warning('Selisih nilai', `Buku ${formatIDR(row.book)} vs rekening koran ${formatIDR(row.statement)} — perlu penyesuaian.`)
    return
  }
  row.matched = true
  toast.success(`Tercocok: ${row.ref}`)
}

function autoMatch() {
  let n = 0
  for (const r of rows.value) {
    if (!r.matched && r.book === r.statement) {
      r.matched = true
      n++
    }
  }
  toast.info(`Auto-matching: ${n} baris dicocokkan`, 'Sisa selisih ditandai untuk investigasi.')
}

async function finalize() {
  if (difference.value !== 0 || unmatched.value.length > 0) {
    toast.warning('Belum dapat difinalisasi', `${unmatched.value.length} baris belum cocok / selisih ${formatIDR(difference.value)}.`)
    return
  }
  const res = await ask({
    title: 'Setujui Rekonsiliasi',
    body: 'Rekonsiliasi disetujui akan menghasilkan jurnal penyesuaian untuk item belum tercatat.',
    confirmLabel: 'Setujui & Posting',
  })
  if (!res.ok) return
  toast.success('Rekonsiliasi disetujui (demo)', 'Jurnal penyesuaian dibuat via Accounting Engine (mock).')
}

function importStatement() {
  toast.info('Impor Mutasi Rekening', 'Fase 1: import statement file (asumsi UD-10); konektor bank API fase lanjut.')
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="scale" title="Rekonsiliasi Bank" subtitle="Bank BCA Giro Operasional · 1113 · Desember 2026">
      <template #actions>
        <Button variant="secondary" size="sm" @click="importStatement">Impor Statement</Button>
        <Button variant="outline" size="sm" @click="autoMatch">Auto-Match</Button>
        <Button variant="primary" size="sm" @click="finalize">Finalisasi</Button>
      </template>
    </PageHeader>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Saldo Buku" :value="formatIDR(bookSum)" icon="book" />
      <KpiCard label="Saldo Rekening Koran" :value="formatIDR(stmtSum)" icon="banknote" />
      <KpiCard label="Selisih" :value="formatIDR(difference)" :tone="difference === 0 ? 'positive' : 'negative'" icon="scale" />
      <KpiCard label="Belum Cocok" :value="String(unmatched.length)" :tone="unmatched.length === 0 ? 'positive' : 'warning'" icon="filter" hint="Target auto-match ≥ 95%" />
    </div>

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">Tanggal</th>
            <th class="px-4 py-2.5 font-medium">Referensi</th>
            <th class="px-4 py-2.5 font-medium">Deskripsi</th>
            <th class="px-4 py-2.5 text-right font-medium">Buku</th>
            <th class="px-4 py-2.5 text-right font-medium">Koran</th>
            <th class="px-4 py-2.5 text-right font-medium">Status</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-for="r in rows" :key="r.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="px-4 py-2.5 text-slate-500 dark:text-slate-400">{{ formatDate(r.date) }}</td>
            <td class="tnum px-4 py-2.5 font-medium text-slate-700 dark:text-slate-200">{{ r.ref }}</td>
            <td class="px-4 py-2.5 text-slate-600 dark:text-slate-300">{{ r.description }}</td>
            <td class="tnum px-4 py-2.5 text-right" :class="r.book >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'">{{ formatIDR(r.book) }}</td>
            <td class="tnum px-4 py-2.5 text-right" :class="r.statement >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'">{{ r.statement ? formatIDR(r.statement) : '—' }}</td>
            <td class="px-4 py-2.5 text-right">
              <Badge v-if="r.matched" tone="success">Cocok</Badge>
              <Button v-else variant="ghost" size="sm" @click="match(r)">Cocokkan</Button>
            </td>
          </tr>
        </tbody>
      </table>
    </Card>
  </div>
</template>
