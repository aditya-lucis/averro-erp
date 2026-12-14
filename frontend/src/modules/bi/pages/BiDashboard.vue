<script setup lang="ts">
/** BI dashboard — cross-module KPIs with 12-month revenue trend. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import KpiCard from '@/components/ui/KpiCard.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import LineChart from '@/components/charts/LineChart.vue'
import DoughnutChart from '@/components/charts/DoughnutChart.vue'
import { formatIDR, formatMonthShort } from '@/utils/format'

const { t, locale } = useI18n()

interface BiDash {
  kpis: { revenueYtd: number; grossMargin: number; dso: number; fillRate: number; headcount: number; activeProjects: number }
  revenueSeries: { period: string; value: number }[]
}

const { data, isLoading, refetch } = useQuery({
  queryKey: ['dashboard', 'bi'],
  queryFn: () => api.get<BiDash>('bi/dashboard'),
})

const months = computed(() => (data.value?.revenueSeries ?? []).map((r) => formatMonthShort(r.period, locale.value as 'id' | 'en')))

const mixItems = computed(() => [
  { name: 'Penjualan', value: data.value?.kpis.revenueYtd ?? 0 },
  { name: 'Proyek', value: Math.round((data.value?.kpis.activeProjects ?? 0) * 850_000_000) },
])
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">{{ t('nav.bi') }}</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">KPI lintas modul — konsolidasi perusahaan (data demo)</p>
      </div>
      <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
      <KpiCard label="Pendapatan YTD" :value="formatIDR(data?.kpis.revenueYtd ?? 0)" icon="wallet" />
      <KpiCard label="Margin Kotor" :value="`${data?.kpis.grossMargin ?? 0}%`" icon="percent" tone="positive" />
      <KpiCard label="DSO" :value="`${data?.kpis.dso ?? 0} hari`" icon="timer" tone="warning" />
      <KpiCard label="Fill Rate" :value="`${data?.kpis.fillRate ?? 0}%`" icon="package" tone="positive" />
      <KpiCard label="Karyawan" :value="String(data?.kpis.headcount ?? 0)" icon="users" />
      <KpiCard label="Proyek Aktif" :value="String(data?.kpis.activeProjects ?? 0)" icon="building" />
    </div>

    <div class="grid gap-5 xl:grid-cols-3">
      <Card title="Pendapatan — 12 Bulan" class="xl:col-span-2">
        <LineChart v-if="data" :labels="months" :datasets="[{ label: 'Pendapatan (Rp)', data: data.revenueSeries.map((s) => s.value) }]" :height="250" />
        <div v-else class="h-60 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
      </Card>
      <Card title="Bauran Pendapatan">
        <DoughnutChart v-if="data" :items="mixItems" :height="250" />
      </Card>
    </div>

    <div class="grid gap-4 md:grid-cols-3">
      <Card title="Analitik Tersedia">
        <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
          <li>• Tren pendapatan, margin, DSO, fill rate</li>
          <li>• Umur piutang (aging AR) per keranjang</li>
          <li>• Item terlaris berdasarkan nilai order</li>
          <li>• Insight & anomali di Wisdom Engine AI</li>
        </ul>
      </Card>
      <Card title="Aksi Cepat">
        <div class="flex flex-col gap-2">
          <RouterLink to="/bi/analytics"><Button variant="outline" size="sm" block>Analitik Lanjutan</Button></RouterLink>
          <RouterLink to="/ai/insights"><Button variant="outline" size="sm" block>Insight & Anomali AI</Button></RouterLink>
          <RouterLink to="/finance/reports/profit-loss"><Button variant="outline" size="sm" block>Laba Rugi</Button></RouterLink>
        </div>
      </Card>
      <Card title="Catatan Konsolidasi">
        <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
          <li>• Agregat konsolidasi dihitung backend; dashboard menampilkan hasil.</li>
          <li>• KPI bertaraf KPI dashboard.read; drill-down mengikuti izin modul.</li>
        </ul>
      </Card>
    </div>
    <p v-if="isLoading" class="text-xs text-slate-400">{{ t('common.loading') }}</p>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>
  </div>
</template>
