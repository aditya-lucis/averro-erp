<script setup lang="ts">
/** Role-aware home dashboard — KPI overview from finance module + approvals + AI insight. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import { useAuthStore } from '@/stores/auth'
import KpiCard from '@/components/ui/KpiCard.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import LineChart from '@/components/charts/LineChart.vue'
import { formatIDR, formatMonthShort } from '@/utils/format'
import { docRegistryGet } from '@/modules/registry'

const { t, locale } = useI18n()
const auth = useAuthStore()

interface FinanceDash {
  kpis: { cash: number; receivable: number; payable: number; revenueMtd: number; draftJournals: number; pendingApprovals: number }
  revenueSeries: { period: string; value: number }[]
  receiptSeries: { period: string; value: number }[]
  paymentSeries: { period: string; value: number }[]
  recentJournals: { id: string; docNumber: string; status: string; amount: number }[]
}

const { data: finance, isLoading } = useQuery({
  queryKey: ['dashboard', 'finance'],
  queryFn: () => api.get<FinanceDash>('finance/dashboard'),
})

const journalDef = docRegistryGet('journal')
const { data: approvalsData } = useQuery({
  queryKey: ['approvals', 'inbox'],
  queryFn: () => api.get<{ items: { id: string; docNumber: string; counterparty?: { name?: string }; amount: number; status: string }[]; total: number }>('approvals/inbox'),
})

const months = computed(() => (finance.value?.revenueSeries ?? []).map((r) => formatMonthShort(r.period, locale.value as 'id' | 'en')))

const userName = computed(() => auth.user?.name?.split(' ')[0] ?? '')

const canSeeFinance = computed(() => auth.can('finance.gl.read'))
</script>

<template>
  <div class="space-y-6">
    <!-- Welcome -->
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">{{ t('app.welcome', { name: userName }) }}</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">{{ t('app.welcomeSub') }}</p>
      </div>
      <Button variant="secondary" size="sm" @click="$router.push('/ai/assistant')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="size-4" aria-hidden="true"><path d="M12 3l1.7 4.3L18 9l-4.3 1.7L12 15l-1.7-4.3L6 9l4.3-1.7L12 3Z" /></svg>
        Wisdom Engine
      </Button>
    </div>

    <!-- KPIs -->
    <div v-if="canSeeFinance" class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Saldo Kas & Bank" :value="formatIDR(finance?.kpis.cash ?? 0)" icon="banknote" tone="default" delta="4,2%" :delta-up="true" />
      <KpiCard label="Piutang Berjalan" :value="formatIDR(finance?.kpis.receivable ?? 0)" icon="receipt" tone="warning" hint="DSO 41 hari" />
      <KpiCard label="Utang Usaha" :value="formatIDR(finance?.kpis.payable ?? 0)" icon="file" tone="negative" />
      <KpiCard label="Pendapatan (MTD)" :value="formatIDR(finance?.kpis.revenueMtd ?? 0)" icon="trendUp" tone="positive" delta="12,8%" :delta-up="true" />
    </div>

    <!-- Charts + approvals -->
    <div class="grid gap-5 xl:grid-cols-3">
      <Card v-if="canSeeFinance" title="Arus Kas 6 Bulan" class="xl:col-span-2">
        <div v-if="finance">
          <LineChart :labels="months" :datasets="[
            { label: 'Pendapatan', data: finance.revenueSeries.map((r) => r.value) },
            { label: 'Penerimaan Kas', data: finance.receiptSeries.map((r) => r.value) },
            { label: 'Pembayaran', data: finance.paymentSeries.map((r) => r.value) },
          ]" :height="260" />
        </div>
        <div v-else class="h-64 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
      </Card>

      <Card :title="t('approval.inbox')" subtitle="POST /approvals/inbox">
        <div v-if="approvalsData && approvalsData.items.length > 0" class="space-y-2">
          <RouterLink v-for="item in approvalsData.items.slice(0, 5)" :key="item.id" to="/approvals"
            class="block rounded-xl border border-slate-100 p-3 transition hover:border-primary-300 hover:bg-primary-50/40 dark:border-slate-800 dark:hover:border-primary-700 dark:hover:bg-primary-950/30">
            <div class="flex items-center justify-between gap-2">
              <p class="tnum text-sm font-semibold text-slate-800 dark:text-slate-200">{{ item.docNumber }}</p>
              <span class="tnum text-sm font-bold text-primary-700 dark:text-primary-300">{{ formatIDR(item.amount) }}</span>
            </div>
            <p class="mt-0.5 truncate text-xs text-slate-400">{{ item.counterparty?.name ?? journalDef.title.id }}</p>
          </RouterLink>
          <Button variant="outline" size="sm" block @click="$router.push('/approvals')">{{ t('common.seeAll') }}</Button>
        </div>
        <p v-else class="py-8 text-center text-sm text-slate-400">{{ t('approval.inboxEmpty') }}</p>
      </Card>
    </div>

    <!-- Module shortcuts -->
    <Card title="Modul">
      <div class="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
        <RouterLink v-for="m in [
          { key: 'finance', to: '/finance' },
          { key: 'procurement', to: '/procurement' },
          { key: 'inventory', to: '/inventory' },
          { key: 'sales', to: '/sales' },
          { key: 'production', to: '/production' },
          { key: 'hcm', to: '/hcm' },
          { key: 'project', to: '/project' },
          { key: 'bi', to: '/bi' },
        ]" :key="m.key" :to="m.to"
          class="flex flex-col items-center gap-2.5 rounded-xl border border-slate-100 p-4 text-center transition hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-raised dark:border-slate-800 dark:hover:border-primary-700">
          <span class="flex size-10 items-center justify-center rounded-xl bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="size-5" aria-hidden="true"><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>
          </span>
          <span class="text-xs font-medium text-slate-600 dark:text-slate-300">{{ t(`nav.${m.key}`) }}</span>
        </RouterLink>
      </div>
    </Card>

    <p v-if="isLoading" class="text-xs text-slate-400">{{ t('common.loading') }}</p>
  </div>
</template>
