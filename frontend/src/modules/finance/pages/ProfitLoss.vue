<script setup lang="ts">
/** Profit & Loss — revenue vs expenses from GL aggregates + trend. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import BarChart from '@/components/charts/BarChart.vue'
import { useGlData } from '../statement-data'
import { formatIDR, formatMonthShort } from '@/utils/format'

const { locale } = useI18n()
const { byType } = useGlData()

const revenue = computed(() => (byType.value.Pendapatan ?? []).filter((a) => a.net !== 0))
const expenses = computed(() => (byType.value.Beban ?? []).filter((a) => a.net !== 0))
const totalRevenue = computed(() => revenue.value.reduce((s, a) => s + a.net, 0))
const totalExpense = computed(() => expenses.value.reduce((s, a) => s + a.net, 0))
const grossProfit = computed(() => totalRevenue.value - (expenses.value.find((e) => e.code.startsWith('51'))?.net ?? 0))
const netIncome = computed(() => totalRevenue.value - totalExpense.value)
const marginPct = computed(() => (totalRevenue.value ? Math.round((netIncome.value / totalRevenue.value) * 1000) / 10 : 0))

const { data: dash } = useQuery({
  queryKey: ['dashboard', 'finance'],
  queryFn: () => api.get<{ revenueSeries: { period: string; value: number }[]; paymentSeries: { period: string; value: number }[] }>('finance/dashboard'),
})
const months = computed(() => (dash.value?.revenueSeries ?? []).map((r) => formatMonthShort(r.period, locale.value as 'id' | 'en')))
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="spreadsheet" title="Laba Rugi (Profit & Loss)" subtitle="Desember 2026 · SAK EP (demo)" />

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Pendapatan" :value="formatIDR(totalRevenue)" icon="trendUp" tone="positive" />
      <KpiCard label="Beban Pokok" :value="formatIDR(expenses.find((e) => e.code.startsWith('51'))?.net ?? 0)" icon="trendDown" tone="negative" />
      <KpiCard label="Laba Kotor" :value="formatIDR(grossProfit)" icon="coins" />
      <KpiCard label="Laba Bersih" :value="formatIDR(netIncome)" icon="star" tone="positive" :hint="`Margin: ${marginPct}%`" />
    </div>

    <div class="grid gap-4 xl:grid-cols-2">
      <Card title="Pendapatan" :pad="false">
        <table class="min-w-full text-sm">
          <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
            <tr v-for="a in revenue" :key="a.code">
              <td class="tnum px-4 py-2 text-slate-400">{{ a.code }}</td>
              <td class="px-4 py-2 text-slate-600 dark:text-slate-300">{{ a.name }}</td>
              <td class="tnum px-4 py-2 text-right font-medium text-emerald-700 dark:text-emerald-400">{{ formatIDR(a.net) }}</td>
            </tr>
          </tbody>
        </table>
      </Card>
      <Card title="Beban" :pad="false">
        <table class="min-w-full text-sm">
          <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
            <tr v-for="a in expenses" :key="a.code">
              <td class="tnum px-4 py-2 text-slate-400">{{ a.code }}</td>
              <td class="px-4 py-2 text-slate-600 dark:text-slate-300">{{ a.name }}</td>
              <td class="tnum px-4 py-2 text-right font-medium text-rose-700 dark:text-rose-400">{{ formatIDR(a.net) }}</td>
            </tr>
          </tbody>
          <tfoot class="bg-slate-50 font-bold dark:bg-slate-950">
            <tr>
              <td class="px-4 py-2.5" colspan="2">TOTAL BEBAN</td>
              <td class="tnum px-4 py-2.5 text-right">{{ formatIDR(totalExpense) }}</td>
            </tr>
          </tfoot>
        </table>
      </Card>
    </div>

    <Card title="Pendapatan vs Pembayaran — 6 Bulan">
      <BarChart v-if="dash" :labels="months" :datasets="[
        { label: 'Pendapatan', data: dash.revenueSeries.map((r) => r.value) },
        { label: 'Penerimaan Kas', data: dash.paymentSeries.map((r) => r.value) },
      ]" :height="240" />
    </Card>
  </div>
</template>
