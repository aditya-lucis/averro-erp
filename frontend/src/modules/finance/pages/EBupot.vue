<script setup lang="ts">
/** e-Bupot Unifikasi — PPh 21/23/22 withholding slips (setor 15, lapor 20). */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import { useToastStore } from '@/stores/toast'
import { useAuthStore } from '@/stores/auth'
import { formatDate, formatIDR } from '@/utils/format'

const { t } = useI18n()
const toast = useToastStore()
const auth = useAuthStore()
const period = ref(new Date().toISOString().slice(0, 7))

interface BupotRow {
  id: string
  code: string
  article: string
  recipient: string
  npwp: string
  dpp: number
  pph: number
  status: 'DRAFT' | 'ISSUED' | 'SUBMITTED' | 'APPROVED_DJP'
  dueDeposit: string
  dueReport: string
}

const rows = ref<BupotRow[]>([
  { id: 'BP-001', code: '21-00026-220612', article: 'PPh 21', recipient: 'Budi Santoso (Karyawan)', npwp: '3271019001', dpp: 5_200_000, pph: 130_000, status: 'SUBMITTED', dueDeposit: '15/12/2026', dueReport: '20/12/2026' },
  { id: 'BP-002', code: '21-00026-220612', article: 'PPh 21', recipient: 'Siti Rahmawati (Karyawan)', npwp: '3271019012', dpp: 12_500_000, pph: 655_000, status: 'SUBMITTED', dueDeposit: '15/12/2026', dueReport: '20/12/2026' },
  { id: 'BP-003', code: '23-00026-220613', article: 'PPh 23', recipient: 'PT Logistik Cepat Indonesia', npwp: '24.555.666.7-809.000', dpp: 8_500_000, pph: 170_000, status: 'ISSUED', dueDeposit: '15/12/2026', dueReport: '20/12/2026' },
  { id: 'BP-004', code: '23-00026-220614', article: 'PPh 23', recipient: 'PT Sinar Elektro Plating', npwp: '21.222.333.4-506.000', dpp: 46_500_000, pph: 930_000, status: 'ISSUED', dueDeposit: '15/12/2026', dueReport: '20/12/2026' },
  { id: 'BP-005', code: '22-00026-220615', article: 'PPh 22', recipient: 'PT Elektronik Importir Jaya (Impor)', npwp: '27.888.999.0-112.000', dpp: 320_000_000, pph: 8_000_000, status: 'DRAFT', dueDeposit: '15/12/2026', dueReport: '20/12/2026' },
  { id: 'BP-006', code: '4(2)-00026-220616', article: 'PPh 4(2)', recipient: 'PT Bangun Cipta Persada (Subkon)', npwp: '03.456.789.0-613.000', dpp: 89_000_000, pph: 2_358_500, status: 'APPROVED_DJP', dueDeposit: '15/12/2026', dueReport: '20/12/2026' },
])

const statusMeta: Record<string, { label: string; tone: 'default' | 'info' | 'success' | 'warning' }> = {
  DRAFT: { label: 'Draft', tone: 'default' },
  ISSUED: { label: 'Diterbitkan', tone: 'info' },
  SUBMITTED: { label: 'Terkirim', tone: 'info' },
  APPROVED_DJP: { label: 'Disetujui DJP', tone: 'success' },
}

const totalPph = computed(() => rows.value.reduce((s, r) => s + r.pph, 0))

async function generate() {
  if (!auth.can('tax.ebupot.create')) {
    toast.error(t('app.notAuthorizedTitle'), 'tax.ebupot.create')
    return
  }
  toast.success('Bukti potong dibuat (demo)', 'Pembuatan massal dijalankan payment run via backend.')
}

function submitAll() {
  const issued = rows.value.filter((r) => r.status === 'ISSUED')
  if (issued.length === 0) {
    toast.info('Tidak ada bukti potong diterbitkan', 'Semua sudah terkirim atau masih draft.')
    return
  }
  issued.forEach((r) => (r.status = 'SUBMITTED'))
  toast.success(`${issued.length} bukti potong terkirim (demo)`, 'e-Bupot Unifikasi PMK 81/2024 — setor 15, lapor 20.')
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="receipt" title="e-Bupot Unifikasi" subtitle="PPh 21 · 23 · 22 · 4(2) — setor tanggal 15, lapor tanggal 20 (PMK 81/2024)">
      <template #actions>
        <Button variant="secondary" size="sm" @click="generate">Generate dari Pembayaran</Button>
        <Button variant="primary" size="sm" @click="submitAll">Kirim e-Bupot</Button>
      </template>
    </PageHeader>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Total PPh Dipotong" :value="formatIDR(totalPph)" icon="percent" tone="negative" />
      <KpiCard label="Bukti Potong" :value="String(rows.length)" icon="receipt" />
      <KpiCard label="Tenggat Setor" value="15" icon="calendar" tone="warning" />
      <KpiCard label="Tenggat Lapor" value="20" icon="calendar" tone="warning" />
    </div>

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">Kode Bukti</th>
            <th class="px-4 py-2.5 font-medium">Pasal</th>
            <th class="px-4 py-2.5 font-medium">Penerima</th>
            <th class="px-4 py-2.5 text-right font-medium">DPP</th>
            <th class="px-4 py-2.5 text-right font-medium">PPh</th>
            <th class="px-4 py-2.5 font-medium">Status</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-for="r in rows" :key="r.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="tnum px-4 py-2.5 font-medium text-slate-700 dark:text-slate-200">{{ r.code }}</td>
            <td class="px-4 py-2.5"><Badge :tone="r.article === 'PPh 21' ? 'primary' : 'gold'">{{ r.article }}</Badge></td>
            <td class="px-4 py-2.5 text-slate-600 dark:text-slate-300">
              {{ r.recipient }}
              <span class="block text-xs text-slate-400">NPWP {{ r.npwp }}</span>
            </td>
            <td class="tnum px-4 py-2.5 text-right">{{ formatIDR(r.dpp) }}</td>
            <td class="tnum px-4 py-2.5 text-right font-semibold text-rose-700 dark:text-rose-400">{{ formatIDR(r.pph) }}</td>
            <td class="px-4 py-2.5"><Badge :tone="statusMeta[r.status]?.tone">{{ statusMeta[r.status]?.label ?? r.status }}</Badge></td>
          </tr>
        </tbody>
      </table>
    </Card>
    <p class="text-xs text-slate-400">Bukti potong dihasilkan otomatis dari payment run + payroll (backend) — frontend hanya menampilkan & mengirim (demo).</p>
    <p class="hidden">{{ period }} {{ formatDate('2026-12-13') }}</p>
  </div>
</template>
