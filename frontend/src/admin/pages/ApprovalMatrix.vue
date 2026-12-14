<script setup lang="ts">
/** Approval matrix configuration — doc type × company × threshold × risk flags (ADR-046). */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import MoneyInput from '@/components/ui/MoneyInput.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { formatIDR } from '@/utils/format'

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()

interface MatrixRow {
  docType: string
  label: string
  company: string
  threshold: number
  levels: string
  riskFlags: string[]
  enabled: boolean
}

const rows = ref<MatrixRow[]>([
  { docType: 'journal', label: 'Jurnal Manual', company: 'ALL', threshold: 50_000_000, levels: 'Kepala Akuntansi → Manajer Keuangan', riskFlags: ['manual', 'amount'], enabled: true },
  { docType: 'po', label: 'Purchase Order', company: 'ALL', threshold: 100_000_000, levels: 'Manajer Pengadaan → CFO', riskFlags: ['commitment'], enabled: true },
  { docType: 'requisition', label: 'Permintaan Pembelian', company: 'ALL', threshold: 25_000_000, levels: 'Manajer Departemen', riskFlags: [], enabled: true },
  { docType: 'payment', label: 'Pembayaran Pemasok', company: 'ALL', threshold: 50_000_000, levels: 'Manajer Keuangan → CFO', riskFlags: ['cash-out', 'SoD:GRN'], enabled: true },
  { docType: 'ar-invoice', label: 'Faktur Penjualan', company: 'ALL', threshold: 200_000_000, levels: 'Manajer Keuangan', riskFlags: ['credit'], enabled: true },
  { docType: 'work-order', label: 'Work Order', company: 'KBN', threshold: 250_000_000, levels: 'Manajer Produksi', riskFlags: [], enabled: true },
  { docType: 'timesheet', label: 'Timesheet Proyek', company: 'BCP', threshold: 0, levels: 'Manajer Proyek', riskFlags: [], enabled: true },
  { docType: 'payroll', label: 'Payroll Run', company: 'ALL', threshold: 0, levels: 'Manajer SDM → Manajer Keuangan', riskFlags: ['sensitive', 'SoD:run≠approve'], enabled: true },
])

const editing = ref<MatrixRow | null>(null)
const editThreshold = ref(0)

function edit(r: MatrixRow) {
  if (!auth.can('admin.approval_matrix.update')) {
    toast.error(t('app.notAuthorizedTitle'), 'admin.approval_matrix.update')
    return
  }
  editing.value = r
  editThreshold.value = r.threshold
}

function save() {
  if (!editing.value) return
  editing.value.threshold = editThreshold.value
  editing.value = null
  toast.success('Matriks disimpan (demo)', 'Perubahan berversi — snapshot matriks memberi determinisme historis.')
}

const canUpdate = computed(() => auth.can('admin.approval_matrix.update'))
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="clipboardCheck" title="Matriks Persetujuan" subtitle="Dimensi: tipe dokumen × badan usaha × threshold × flag risiko (ADR-046)">
      <template #actions>
        <Button variant="secondary" size="sm" :disabled="!canUpdate" @click="toast.info('Versi matriks', 'Semua perubahan matriks ter-audit & berversi.')">Riwayat</Button>
      </template>
    </PageHeader>

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">Dokumen</th>
            <th class="px-4 py-2.5 font-medium">Badan Usaha</th>
            <th class="px-4 py-2.5 text-right font-medium">Threshold</th>
            <th class="px-4 py-2.5 font-medium">Level Persetujuan</th>
            <th class="px-4 py-2.5 font-medium">Flag Risiko</th>
            <th class="px-4 py-2.5 text-right font-medium">Tindakan</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-for="r in rows" :key="r.docType + r.company" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="px-4 py-2.5 font-medium text-slate-700 dark:text-slate-200">{{ r.label }}</td>
            <td class="px-4 py-2.5"><Badge tone="default">{{ r.company }}</Badge></td>
            <td class="tnum px-4 py-2.5 text-right">
              <template v-if="editing === r">
                <div class="w-44"><MoneyInput :model-value="editThreshold" @update:model-value="editThreshold = $event ?? 0" /></div>
              </template>
              <template v-else>{{ r.threshold === 0 ? 'semua nilai' : '≥ ' + formatIDR(r.threshold) }}</template>
            </td>
            <td class="px-4 py-2.5 text-slate-600 dark:text-slate-300">{{ r.levels }}</td>
            <td class="px-4 py-2.5">
              <div class="flex flex-wrap gap-1">
                <Badge v-for="f in r.riskFlags" :key="f" tone="warning">{{ f }}</Badge>
                <span v-if="r.riskFlags.length === 0" class="text-xs text-slate-400">—</span>
              </div>
            </td>
            <td class="px-4 py-2.5 text-right">
              <template v-if="editing === r">
                <Button variant="primary" size="sm" @click="save">{{ t('common.save') }}</Button>
              </template>
              <Button v-else variant="ghost" size="sm" :disabled="!canUpdate" @click="edit(r)">{{ t('common.edit') }}</Button>
            </td>
          </tr>
        </tbody>
      </table>
    </Card>
    <p class="text-xs text-slate-400">Mendukung multi-level serial/parallel, delegasi berbatas waktu, eskalasi SLA, persetujuan mobile (FR-PLT-006). Threshold bersifat [ASUMSI] dan dikonfigurasi per tenant.</p>
  </div>
</template>
