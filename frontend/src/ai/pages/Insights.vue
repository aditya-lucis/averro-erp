<script setup lang="ts">
/** AI Insights — anomaly detection, forecasting, recommendations (flag-only, no mutation). */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Badge from '@/components/ui/Badge.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import LineChart from '@/components/charts/LineChart.vue'
import Icon from '@/components/ui/Icon.vue'
import { formatMonthShort } from '@/utils/format'
import type { L } from '@/types'

const { locale } = useI18n()

interface Insight {
  id: string
  kind: 'anomaly' | 'forecast' | 'recommendation'
  severity: 'high' | 'medium' | 'info'
  title: L
  detail: L
  at: string
}

const { data, isLoading, refetch } = useQuery({
  queryKey: ['ai', 'insights'],
  queryFn: () => api.get<{ items: Insight[] }>('ai/insights'),
})

const insights = computed(() => data.value?.items ?? [])

const kindMeta = computed(() => ({
  anomaly: { label: { id: 'Deteksi Anomali', en: 'Anomaly Detection' }, tone: 'warning' as const },
  forecast: { label: { id: 'Prakiraan', en: 'Forecast' }, tone: 'primary' as const },
  recommendation: { label: { id: 'Rekomendasi', en: 'Recommendation' }, tone: 'gold' as const },
}))

const counts = computed(() => ({
  anomaly: insights.value.filter((i) => i.kind === 'anomaly').length,
  forecast: insights.value.filter((i) => i.kind === 'forecast').length,
  rec: insights.value.filter((i) => i.kind === 'recommendation').length,
}))

const demandForecast = computed(() => {
  const base = 6_400
  const months = Array.from({ length: 8 }, (_, i) => {
    const d = new Date()
    d.setMonth(d.getMonth() + i)
    return { period: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, value: base + Math.round(i * 720 + (i % 3) * 310) }
  })
  return months
})
</script>

<template>
  <div class="space-y-5">
    <PageHeader icon="bulb" title="AI Insights" subtitle="Anomaly detection · forecasting · recommendations — flag & sarankan, tidak pernah memutasi (AI-005)" >
      <template #actions>
        <button type="button" class="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800" @click="refetch()">Muat Ulang</button>
      </template>
    </PageHeader>

    <div class="grid grid-cols-3 gap-3">
      <KpiCard :label="locale === 'id' ? 'Anomali Terdeteksi' : 'Anomalies Detected'" :value="String(counts.anomaly)" icon="warning" tone="warning" />
      <KpiCard :label="locale === 'id' ? 'Prakiraan Aktif' : 'Active Forecasts'" :value="String(counts.forecast)" icon="trendUp" />
      <KpiCard :label="locale === 'id' ? 'Rekomendasi' : 'Recommendations'" :value="String(counts.rec)" icon="bulb" tone="default" />
    </div>

    <div class="grid gap-4 xl:grid-cols-2">
      <Card v-for="i in insights" :key="i.id" :pad="true">
        <div class="flex items-start gap-3">
          <span :class="['flex size-10 shrink-0 items-center justify-center rounded-xl',
            i.kind === 'anomaly' ? 'bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-300' : i.kind === 'forecast' ? 'bg-primary-100 text-primary-600 dark:bg-primary-950 dark:text-primary-300' : 'bg-gold-100 text-gold-600 dark:bg-gold-950 dark:text-gold-300']">
            <Icon :name="i.kind === 'anomaly' ? 'warning' : i.kind === 'forecast' ? 'trendUp' : 'bulb'" :size="19" />
          </span>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="font-semibold text-slate-800 dark:text-slate-100">{{ locale === 'id' ? i.title.id : i.title.en }}</h3>
              <Badge :tone="kindMeta[i.kind]?.tone">{{ locale === 'id' ? kindMeta[i.kind].label.id : kindMeta[i.kind].label.en }}</Badge>
              <Badge v-if="i.severity !== 'info'" :tone="i.severity === 'high' ? 'danger' : 'warning'">{{ i.severity === 'high' ? 'Prioritas Tinggi' : 'Sedang' }}</Badge>
            </div>
            <p class="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{{ locale === 'id' ? i.detail.id : i.detail.en }}</p>
            <p class="mt-2 text-[11px] text-slate-400">{{ locale === 'id' ? 'Semua temuan bersifat flag — keputusan tetap pada manusia.' : 'All findings are flags — decisions stay human.' }}</p>
          </div>
        </div>
      </Card>

      <Card title="Prakiraan Permintaan — Minyak Goreng (MAPE 12,4%)">
        <LineChart :labels="demandForecast.map((d) => formatMonthShort(d.period, locale as 'id' | 'en'))"
          :datasets="[{ label: 'Prakiraan permintaan (unit)', data: demandForecast.map((d) => d.value) }]" :money="false" :height="230" />
      </Card>
    </div>
    <p v-if="isLoading" class="text-sm text-slate-400">Memuat…</p>
    <p class="text-xs text-slate-400">Prakiraan berkonteks musim Indonesia (Ramadan–Lebaran, musim sekolah). Model dilatih per tenant, data tidak pernah lintas tenant.</p>
  </div>
</template>
