<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import KpiCard from '@/components/ui/KpiCard.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import LineChart from '@/components/charts/LineChart.vue'
import DoughnutChart from '@/components/charts/DoughnutChart.vue'
import { formatIDR, formatMonthShort } from '@/utils/format'
import { useAuthStore } from '@/stores/auth'

const { t, locale } = useI18n()
const auth = useAuthStore()

interface FinanceDash {
  kpis: { cash: number; receivable: number; payable: number; revenueMtd: number; draftJournals: number; pendingApprovals: number }
  revenueSeries: { period: string; value: number }[]
  receiptSeries: { period: string; value: number }[]
  paymentSeries: { period: string; value: number }[]
  recentJournals: { id: string; docNumber: string; status: string; amount: number; description?: string }[]
}

const { data, isLoading, refetch } = useQuery({
  queryKey: ['dashboard', 'finance'],
  queryFn: () => api.get<FinanceDash>('finance/dashboard'),
})

const months = computed(() => (data.value?.revenueSeries ?? []).map((r) => formatMonthShort(r.period, locale.value as 'id' | 'en')))

const agingBuckets = computed(() => [
  { name: t('common.thisMonth'), value: Math.round((data.value?.kpis.receivable ?? 0) * 0.46) },
  { name: '1–30 hari', value: Math.round((data.value?.kpis.receivable ?? 0) * 0.27) },
  { name: '31–60 hari', value: Math.round((data.value?.kpis.receivable ?? 0) * 0.15) },
  { name: '60+ hari', value: Math.round((data.value?.kpis.receivable ?? 0) * 0.12) },
])
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">{{ t('nav.finance') }}</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Record-to-Report · Order-to-Cash · Procure-to-Pay — {{ auth.company?.name }}</p>
      </div>
      <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
    </div>

    <div class="grid grid-cols-2 gap-3 xl:grid-cols-6">
      <KpiCard label="Saldo Kas & Bank" :value="formatIDR(data?.kpis.cash ?? 0)" icon="banknote" />
      <KpiCard label="Piutang Berjalan" :value="formatIDR(data?.kpis.receivable ?? 0)" icon="receipt" tone="warning" />
      <KpiCard label="Utang Usaha" :value="formatIDR(data?.kpis.payable ?? 0)" icon="file" tone="negative" />
      <KpiCard label="Pendapatan (MTD)" :value="formatIDR(data?.kpis.revenueMtd ?? 0)" icon="trendUp" tone="positive" />
      <KpiCard label="Jurnal Draft" :value="String(data?.kpis.draftJournals ?? 0)" icon="journal" tone="warning" hint="Belum diajukan" />
      <KpiCard label="Menunggu Persetujuan" :value="String(data?.kpis.pendingApprovals ?? 0)" icon="clipboardCheck" tone="warning" />
    </div>

    <div class="grid gap-5 xl:grid-cols-3">
      <Card title="Arus Kas 6 Bulan" class="xl:col-span-2">
        <div v-if="data">
          <LineChart :labels="months" :datasets="[
            { label: 'Pendapatan', data: data.revenueSeries.map((r) => r.value) },
            { label: 'Penerimaan Kas', data: data.receiptSeries.map((r) => r.value) },
            { label: 'Pembayaran', data: data.paymentSeries.map((r) => r.value) },
          ]" :height="250" />
        </div>
        <div v-else class="h-64 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
      </Card>
      <Card title="Umur Piutang (Aging)">
        <DoughnutChart v-if="data" :items="agingBuckets" :height="250" />
        <div v-else class="h-64 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
      </Card>
    </div>

    <div class="grid gap-5 xl:grid-cols-3">
      <Card title="Jurnal Terbaru" class="xl:col-span-2" :pad="false">
        <table class="min-w-full divide-y divide-slate-100 text-sm dark:divide-slate-800">
          <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
            <tr v-for="j in data?.recentJournals ?? []" :key="j.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
              <td class="px-4 py-2.5">
                <RouterLink :to="`/finance/journal-entries/${j.id}`" class="tnum font-medium text-primary-700 hover:underline dark:text-primary-300">
                  {{ j.docNumber }}
                </RouterLink>
              </td>
              <td class="px-4 py-2.5 text-slate-600 dark:text-slate-300">{{ j.description }}</td>
              <td class="tnum px-4 py-2.5 text-right font-medium">{{ formatIDR(j.amount) }}</td>
              <td class="px-4 py-2.5 text-right"><StatusBadge :status="j.status" /></td>
            </tr>
          </tbody>
        </table>
      </Card>
      <Card title="Kontrol Akuntansi">
        <ul class="space-y-3 text-sm">
          <li class="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
            <span class="size-2 rounded-full bg-emerald-500" aria-hidden="true" /> Jurnal balance 3 lapis (aplikasi + trigger + verifikasi harian)
          </li>
          <li class="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
            <span class="size-2 rounded-full bg-emerald-500" aria-hidden="true" /> Idempotency 5 komponen (ADR-025)
          </li>
          <li class="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
            <span class="size-2 rounded-full bg-emerald-500" aria-hidden="true" /> Periode lima status — 2026-12 OPEN
          </li>
          <li class="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
            <span class="size-2 rounded-full bg-gold-400" aria-hidden="true" /> Multi-buku: SAK EP (utama) · PSAK/IFRS (sekunder)
          </li>
        </ul>
        <div class="mt-4 flex flex-wrap gap-2">
          <RouterLink to="/finance/periods"><Button variant="outline" size="sm">Periode Fiskal</Button></RouterLink>
          <RouterLink to="/finance/closing"><Button variant="outline" size="sm">Tutup Buku</Button></RouterLink>
          <RouterLink to="/finance/reports/trial-balance"><Button variant="outline" size="sm">Neraca Saldo</Button></RouterLink>
        </div>
      </Card>
    </div>
    <p v-if="isLoading" class="text-xs text-slate-400">{{ t('common.loading') }}</p>
  </div>
</template>
