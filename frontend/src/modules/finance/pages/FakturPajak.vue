<script setup lang="ts">
/** Faktur Pajak keluaran — Coretax submission lifecycle (EXC-FIN-005/006). */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { api } from '@/api'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { useConfirm } from '@/composables/useConfirm'
import { formatDate, formatIDR } from '@/utils/format'
import { docRegistryGet } from '@/modules/registry'
import type { BaseDoc } from '@/types'

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()
const qc = useQueryClient()
const { ask } = useConfirm()

const arDef = docRegistryGet('ar-invoice')
const { data, isLoading, refetch } = useQuery({
  queryKey: ['finance', 'faktur', 'invoices'],
  queryFn: () => api.get<{ items: BaseDoc[]; total: number }>(arDef.resource, { params: { perPage: 100 } }),
})

const invoices = computed(() => (data.value?.items ?? []).filter((i) => i.status === 'POSTED'))

const statuses: Record<string, { label: string; tone: 'default' | 'info' | 'success' | 'danger' | 'warning' }> = {
  ISSUED: { label: 'Draft Internal', tone: 'default' },
  SUBMITTED_DJP: { label: 'Terkirim Coretax', tone: 'info' },
  APPROVED_DJP: { label: 'Disetujui DJP', tone: 'success' },
  REJECTED_DJP: { label: 'Ditolak DJP', tone: 'danger' },
}

function meta(i: BaseDoc): { fakturStatus?: string; fakturPajakNo?: string } {
  return (i.meta ?? {}) as { fakturStatus?: string; fakturPajakNo?: string }
}

const counts = computed(() => {
  const out: Record<string, number> = { ISSUED: 0, SUBMITTED_DJP: 0, APPROVED_DJP: 0 }
  for (const i of invoices.value) {
    const st = meta(i).fakturStatus ?? 'ISSUED'
    out[st] = (out[st] ?? 0) + 1
  }
  return out
})

async function submit(i: BaseDoc) {
  if (!auth.can('tax.faktur.submit')) {
    toast.error(t('app.notAuthorizedTitle'), 'tax.faktur.submit')
    return
  }
  const res = await ask({
    title: `Kirim Faktur ke Coretax — ${i.docNumber}`,
    body: 'Nomor faktur pajak: ' + (meta(i).fakturPajakNo ?? '—') + '. Setelah terkirim, status tersinkron dua arah dari Coretax (batas unggah tgl 20).',
    confirmLabel: 'Kirim',
  })
  if (!res.ok) return
  ;(i.meta as Record<string, unknown>).fakturStatus = 'SUBMITTED_DJP'
  toast.success(`${i.docNumber} terkirim (demo)`, 'Jalur Coretax masih [NEEDS VALIDATION] — adapter anti-corruption di backend.')
  await qc.invalidateQueries({ queryKey: ['finance', 'faktur'] })
  await refetch()
}

const canSubmit = computed(() => auth.can('tax.faktur.submit'))
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="file" title="Faktur Pajak Keluaran" subtitle="Status faktur independen dari AR Invoice (EXC-FIN-005) · batas unggah 20 bulan berikutnya">
      <template #actions>
        <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
      </template>
    </PageHeader>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Faktur Disetujui DJP" :value="String(counts.APPROVED_DJP ?? 0)" icon="checkCircle" tone="positive" />
      <KpiCard label="Terkirim Coretax" :value="String(counts.SUBMITTED_DJP ?? 0)" icon="send" tone="default" />
      <KpiCard label="Draft Internal" :value="String(counts.ISSUED ?? 0)" icon="file" tone="warning" />
      <KpiCard label="Total Nilai" :value="formatIDR(invoices.reduce((s, i) => s + i.amount, 0))" icon="receipt" />
    </div>

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">No. Faktur Pajak</th>
            <th class="px-4 py-2.5 font-medium">AR Invoice</th>
            <th class="px-4 py-2.5 font-medium">Pelanggan</th>
            <th class="px-4 py-2.5 text-right font-medium">DPP</th>
            <th class="px-4 py-2.5 text-right font-medium">PPN 11%</th>
            <th class="px-4 py-2.5 font-medium">Status</th>
            <th class="px-4 py-2.5 text-right font-medium">Tindakan</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-if="isLoading"><td colspan="7" class="px-4 py-8 text-center text-slate-400">{{ t('common.loading') }}</td></tr>
          <tr v-for="i in invoices" :key="i.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="tnum px-4 py-2.5 font-medium text-slate-700 dark:text-slate-200">{{ meta(i).fakturPajakNo ?? '—' }}</td>
            <td class="px-4 py-2.5">
              <RouterLink :to="`/finance/customer-invoices/${i.id}`" class="text-primary-700 hover:underline dark:text-primary-300">{{ i.docNumber }}</RouterLink>
            </td>
            <td class="px-4 py-2.5 text-slate-600 dark:text-slate-300">{{ i.counterparty?.name }}</td>
            <td class="tnum px-4 py-2.5 text-right">{{ formatIDR(Math.round(i.amount / 1.11)) }}</td>
            <td class="tnum px-4 py-2.5 text-right font-medium">{{ formatIDR(i.amount - Math.round(i.amount / 1.11)) }}</td>
            <td class="px-4 py-2.5">
              <Badge :tone="statuses[meta(i).fakturStatus ?? 'ISSUED']?.tone ?? 'default'">
                {{ statuses[meta(i).fakturStatus ?? 'ISSUED']?.label ?? meta(i).fakturStatus }}
              </Badge>
            </td>
            <td class="px-4 py-2.5 text-right">
              <Button v-if="(meta(i).fakturStatus ?? 'ISSUED') === 'ISSUED' && canSubmit" variant="outline" size="sm" @click="submit(i)">
                Kirim Coretax
              </Button>
              <span v-else-if="(meta(i).fakturStatus ?? 'ISSUED') !== 'ISSUED'" class="text-xs text-slate-400">{{ formatDate(i.docDate) }}</span>
              <span v-else class="text-xs text-slate-400">—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </Card>
    <p class="text-xs text-slate-400">e-Faktur hanya untuk pelanggan ber-NPWP (BR-SLS-010) · validasi NPWP 15/16 digit pra-kirim · jalur resmi Coretax/PJAP berstatus [NEEDS VALIDATION] (D-01).</p>
  </div>
</template>
