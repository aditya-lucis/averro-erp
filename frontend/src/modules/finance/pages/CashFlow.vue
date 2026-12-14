<script setup lang="ts">
/** Cash flow statement — indirect method structure with derived demo figures. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import LineChart from '@/components/charts/LineChart.vue'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import { useGlData } from '../statement-data'
import { formatIDR, formatMonthShort } from '@/utils/format'

const { locale } = useI18n()
const { byType } = useGlData()

const netIncome = computed(() => (byType.value.Pendapatan ?? []).reduce((s, a) => s + a.net, 0) - (byType.value.Beban ?? []).reduce((s, a) => s + a.net, 0))

const operating = computed(() => [
  { label: 'Laba bersih', value: netIncome.value },
  { label: 'Depresiasi & amortisasi', value: 86_400_000 },
  { label: 'Perubahan piutang', value: -112_600_000 },
  { label: 'Perubahan persediaan', value: 78_900_000 },
  { label: 'Perubahan utang usaha', value: 54_200_000 },
])
const investing = computed(() => [
  { label: 'Akuisisi aset tetap', value: -172_500_000 },
])
const financing = computed(() => [
  { label: 'Pembayaran dividen', value: -100_000_000 },
])

const totalOperating = computed(() => operating.value.reduce((s, r) => s + r.value, 0))
const totalInvesting = computed(() => investing.value.reduce((s, r) => s + r.value, 0))
const totalFinancing = computed(() => financing.value.reduce((s, r) => s + r.value, 0))
const netChange = computed(() => totalOperating.value + totalInvesting.value + totalFinancing.value)

const { data: dash } = useQuery({
  queryKey: ['dashboard', 'finance'],
  queryFn: () => api.get<{ receiptSeries: { period: string; value: number }[]; paymentSeries: { period: string; value: number }[] }>('finance/dashboard'),
})
const months = computed(() => (dash.value?.receiptSeries ?? []).map((r) => formatMonthShort(r.period, locale.value as 'id' | 'en')))
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="spreadsheet" title="Arus Kas (Cash Flow)" subtitle="Metode tidak langsung · Desember 2026 (demo)" />

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Operasi" :value="formatIDR(totalOperating)" :tone="totalOperating >= 0 ? 'positive' : 'negative'" icon="refresh" />
      <KpiCard label="Investasi" :value="formatIDR(totalInvesting)" :tone="totalInvesting >= 0 ? 'positive' : 'negative'" icon="building" />
      <KpiCard label="Pendanaan" :value="formatIDR(totalFinancing)" :tone="totalFinancing >= 0 ? 'positive' : 'negative'" icon="wallet" />
      <KpiCard label="Kenaikan Bersih Kas" :value="formatIDR(netChange)" :tone="netChange >= 0 ? 'positive' : 'negative'" icon="coins" />
    </div>

    <div class="grid gap-4 lg:grid-cols-3">
      <Card title="Aktivitas Operasi" :pad="false">
        <table class="min-w-full text-sm">
          <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
            <tr v-for="r in operating" :key="r.label">
              <td class="px-4 py-2 text-slate-600 dark:text-slate-300">{{ r.label }}</td>
              <td class="tnum px-4 py-2 text-right font-medium" :class="r.value >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'">{{ formatIDR(r.value) }}</td>
            </tr>
          </tbody>
        </table>
      </Card>
      <Card title="Aktivitas Investasi" :pad="false">
        <table class="min-w-full text-sm">
          <tbody>
            <tr v-for="r in investing" :key="r.label">
              <td class="px-4 py-2 text-slate-600 dark:text-slate-300">{{ r.label }}</td>
              <td class="tnum px-4 py-2 text-right font-medium text-rose-700 dark:text-rose-400">{{ formatIDR(r.value) }}</td>
            </tr>
          </tbody>
        </table>
      </Card>
      <Card title="Aktivitas Pendanaan" :pad="false">
        <table class="min-w-full text-sm">
          <tbody>
            <tr v-for="r in financing" :key="r.label">
              <td class="px-4 py-2 text-slate-600 dark:text-slate-300">{{ r.label }}</td>
              <td class="tnum px-4 py-2 text-right font-medium text-rose-700 dark:text-rose-400">{{ formatIDR(r.value) }}</td>
            </tr>
          </tbody>
        </table>
      </Card>
    </div>

    <Card title="Pola Arus Kas — 6 Bulan">
      <LineChart v-if="dash" :labels="months" :datasets="[
        { label: 'Penerimaan', data: dash.receiptSeries.map((r) => r.value) },
        { label: 'Pembayaran', data: dash.paymentSeries.map((r) => r.value) },
      ]" :height="240" />
    </Card>
  </div>
</template>
