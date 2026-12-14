<script setup lang="ts">
/** Fiscal period management — 5 statuses (ADR-005) with close/reopen workflows. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { api } from '@/api'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import { PERIOD_STATUS } from '@/constants/statuses'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { useConfirm } from '@/composables/useConfirm'
import { formatMonth } from '@/utils/format'
import type { FiscalPeriod } from '@/types'

const { t, locale } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()
const qc = useQueryClient()
const { ask } = useConfirm()

const { data, refetch } = useQuery({
  queryKey: ['finance', 'periods'],
  queryFn: () => api.get<FiscalPeriod[]>('finance/periods'),
})

const periods = computed(() => (data.value ?? []).slice().reverse())

function label(p: FiscalPeriod): string {
  return formatMonth(p.period, locale.value as 'id' | 'en')
}

function statusMeta(p: FiscalPeriod) {
  return PERIOD_STATUS[p.status]
}

/* Period transition actions — permission gated, confirmation flows.
 * The backend enforces the real window/rules (48h reopen, dual approval). */
const actions = computed(() => [
  {
    key: 'soft_close',
    label: { id: 'Tutup Lunak', en: 'Soft Close' },
    from: ['OPEN'],
    to: 'SOFT_CLOSED' as FiscalPeriod['status'],
    permission: 'finance.period.soft_close',
    body: { id: 'Menutup lunak periode: posting operasional ditolak; penyesuaian hanya dengan peran khusus + alasan.', en: 'Soft-closing the period: operational posting denied; adjustments only with a special role + reason.' },
  },
  {
    key: 'hard_close',
    label: { id: 'Tutup Keras', en: 'Hard Close' },
    from: ['SOFT_CLOSED'],
    to: 'HARD_CLOSED' as FiscalPeriod['status'],
    permission: 'finance.period.hard_close',
    body: { id: 'Tutup keras menolak semua posting termasuk reversal. Checklist tutup buku harus lengkap.', en: 'Hard close rejects all posting including reversals. The closing checklist must be complete.' },
  },
  {
    key: 'reopen_request',
    label: { id: 'Ajukan Buka Ulang', en: 'Request Reopen' },
    from: ['HARD_CLOSED', 'SOFT_CLOSED'],
    to: 'OPEN' as FiscalPeriod['status'],
    permission: 'finance.period.reopen_request',
    body: { id: 'Buka ulang memerlukan persetujuan ganda dan jendela 48 jam (BR-PER).', en: 'Reopening requires dual approval and a 48-hour window (BR-PER).' },
  },
])

async function applyAction(p: FiscalPeriod, actionKey: string) {
  const action = actions.value.find((a) => a.key === actionKey)
  if (!action) return
  if (!auth.can(action.permission)) {
    toast.error(t('app.notAuthorizedTitle'), action.permission)
    return
  }
  const res = await ask({
    title: `${locale.value === 'id' ? action.label.id : action.label.en} — ${label(p)}`,
    body: locale.value === 'id' ? action.body.id : action.body.en,
    danger: actionKey === 'hard_close',
    reason: actionKey === 'reopen_request',
    reasonRequired: actionKey === 'reopen_request',
    confirmLabel: locale.value === 'id' ? action.label.id : action.label.en,
  })
  if (!res.ok) return
  // Mock transition — the backend enforces the real state machine.
  p.status = action.to
  toast.success(`${label(p)} — ${actionKey}`, 'Demo: transisi lokal (mock). Backend menegakkan aturan nyata.')
  await qc.invalidateQueries({ queryKey: ['finance', 'periods'] })
  await refetch()
}

function availableActions(p: FiscalPeriod) {
  return actions.value.filter((a) => a.from.includes(p.status) && auth.can(a.permission))
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="calendar" title="Periode Fiskal" subtitle="Lima status: Future → Open → Soft Closed → Hard Closed → Year Closed (ADR-005 [DITETAPKAN])">
      <template #actions>
        <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
      </template>
    </PageHeader>

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">Periode</th>
            <th class="px-4 py-2.5 font-medium">Status</th>
            <th class="px-4 py-2.5 font-medium">Posting Operasional</th>
            <th class="px-4 py-2.5 font-medium">Penyesuaian</th>
            <th class="px-4 py-2.5 text-right font-medium">Tindakan</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-for="p in periods" :key="p.period" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="px-4 py-2.5 font-medium text-slate-800 dark:text-slate-200">{{ label(p) }}</td>
            <td class="px-4 py-2.5"><span :class="['inline-flex rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset', statusMeta(p).class]">{{ locale === 'id' ? statusMeta(p).label.id : statusMeta(p).label.en }}</span></td>
            <td class="px-4 py-2.5">
              <Badge :tone="p.status === 'OPEN' ? 'success' : 'danger'">{{ p.status === 'OPEN' ? 'Diizinkan' : 'Ditolak' }}</Badge>
            </td>
            <td class="px-4 py-2.5">
              <Badge :tone="p.status === 'OPEN' ? 'success' : p.status === 'SOFT_CLOSED' ? 'warning' : 'danger'">
                {{ p.status === 'OPEN' ? 'Ya' : p.status === 'SOFT_CLOSED' ? 'Peran khusus' : 'Ditolak' }}
              </Badge>
            </td>
            <td class="px-4 py-2.5 text-right">
              <span class="flex justify-end gap-1.5">
                <Button v-for="a in availableActions(p)" :key="a.key" variant="outline" size="sm"
                  :class="a.key === 'hard_close' ? 'text-rose-600 dark:text-rose-400' : ''"
                  @click="applyAction(p, a.key)">
                  {{ locale === 'id' ? a.label.id : a.label.en }}
                </Button>
                <span v-if="availableActions(p).length === 0" class="text-xs text-slate-400">—</span>
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </Card>
    <p class="text-xs text-slate-400">Urutan tutup buku: subsidiari dulu, lalu konsolidasi. Reopening berjendela 48 jam dengan persetujuan ganda — ditegakkan backend.</p>
  </div>
</template>
