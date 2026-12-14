<script setup lang="ts">
/** Financial closing checklist — 6 gates with progress (FIN §3, closing checklist ber-gerbang). */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import ProgressBar from '@/components/ui/ProgressBar.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { currentPeriod, formatMonth } from '@/utils/format'
import type { FiscalPeriod } from '@/types'

const { t, locale } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()
const period = ref(currentPeriod())

const { data: periods } = useQuery({
  queryKey: ['finance', 'periods'],
  queryFn: () => api.get<FiscalPeriod[]>('finance/periods'),
})

const checklist = ref([
  { key: 'subledger', label: { id: 'Rekonsiliasi sub-ledger ke GL (AR/AP/Persediaan/Payroll) — selisih nol', en: 'Reconcile sub-ledgers to GL (AR/AP/Inventory/Payroll) — zero difference' }, done: true },
  { key: 'bank', label: { id: 'Rekonsiliasi bank disetujui', en: 'Bank reconciliation approved' }, done: true },
  { key: 'rev-rec', label: { id: 'Pengakuan pendapatan & akrual dijalankan', en: 'Revenue recognition & accruals executed' }, done: true },
  { key: 'depreciation', label: { id: 'Depresiasi & penilaian ulang kurs diposting', en: 'Depreciation & FX revaluation posted' }, done: false },
  { key: 'tax', label: { id: 'Rekap SPT vs GL selisih nol (Soft Close gate)', en: 'Tax recap vs GL zero difference (Soft Close gate)' }, done: false },
  { key: 'tb', label: { id: 'Neraca saldo seimbang disetujui Manajer Keuangan', en: 'Trial balance balanced & approved by Finance Manager' }, done: false },
])

const progress = computed(() => Math.round((checklist.value.filter((c) => c.done).length / checklist.value.length) * 100))
const canClose = computed(() => auth.can('finance.closing.execute'))

function toggle(item: { done: boolean }) {
  if (!auth.can('finance.closing.execute')) {
    toast.error(t('app.notAuthorizedTitle'), 'finance.closing.execute')
    return
  }
  item.done = !item.done
}

function softClose() {
  if (!canClose.value) return
  if (progress.value < 100) {
    toast.warning('Checklist belum lengkap', `${checklist.value.filter((c) => !c.done).length} item masih terbuka.`)
    return
  }
  toast.success(`Soft Close ${formatMonth(period.value, locale.value as 'id' | 'en')}`, 'Demo: periode ditutup lunak (mock).')
}

const currentStatus = computed(() => (periods.value ?? []).find((p) => p.period === period.value)?.status ?? 'OPEN')
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="clipboardCheck" title="Tutup Buku — Checklist" :subtitle="`${formatMonth(period, locale as 'id' | 'en')} · status: ${currentStatus}`">
      <template #actions>
        <Button variant="primary" size="sm" :disabled="!canClose || progress < 100" @click="softClose">Soft Close Periode</Button>
      </template>
    </PageHeader>

    <Card title="Progres Checklist">
      <div class="mb-4"><ProgressBar :value="progress" /></div>
      <ul class="space-y-2.5">
        <li v-for="item in checklist" :key="item.key"
          class="flex items-start gap-3 rounded-xl border p-3"
          :class="item.done ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/30' : 'border-slate-200 dark:border-slate-800'">
          <button type="button" class="mt-0.5 shrink-0" :aria-pressed="item.done" @click="toggle(item)">
            <span :class="['flex size-5 items-center justify-center rounded-md border-2 transition', item.done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 dark:border-slate-600']">
              <svg v-if="item.done" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" class="size-3.5" aria-hidden="true"><path d="M5 13l4 4L19 7" /></svg>
            </span>
          </button>
          <span :class="['text-sm', item.done ? 'text-slate-600 line-through decoration-emerald-400 dark:text-slate-400' : 'text-slate-700 dark:text-slate-300']">
            {{ locale === 'id' ? item.label.id : item.label.en }}
          </span>
          <Badge v-if="item.done" tone="success" class="ml-auto">Selesai</Badge>
        </li>
      </ul>
    </Card>

    <div class="grid gap-4 md:grid-cols-3">
      <Card title="Gerbang Soft Close">
        <p class="text-sm text-slate-500 dark:text-slate-400">Rekap SPT PPN vs GL selisih nol — pajak dihasilkan dari data yang sama dengan laporan keuangan.</p>
      </Card>
      <Card title="Tahun Buku">
        <p class="text-sm text-slate-500 dark:text-slate-400">Year-end dry-run + approval MFA + snapshot immutable sebelum Year Closed.</p>
      </Card>
      <Card title="Urutan">
        <p class="text-sm text-slate-500 dark:text-slate-400">Tutup subsidiari dulu, lalu konsolidasi (BR-PER aturan #6).</p>
      </Card>
    </div>
  </div>
</template>
