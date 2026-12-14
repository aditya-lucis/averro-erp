<script setup lang="ts">
/**
 * ChartWidget — generic line-chart renderer for dashboard widgets. Pulls the
 * configured series ({ period, value }[]) from the endpoint and renders them
 * with the shared LineChart component (theme-aware Chart.js defaults).
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import LineChart from '@/components/charts/LineChart.vue'
import { formatMonthShort } from '@/utils/format'
import type { ChartConfig } from './registry'
import type { L } from '@/types'

const props = defineProps<{ config: ChartConfig; height?: 'sm' | 'md' | 'lg' }>()
const { t, locale } = useI18n()

const { data, isLoading } = useQuery({
  queryKey: ['widget-chart', ...props.config.queryKey],
  queryFn: () => api.get<Record<string, unknown>>(props.config.endpoint),
})

interface SeriesPoint {
  period: string
  value: number
}

const labels = computed(() => {
  const first = datasets.value[0]
  if (!first) return []
  return first.map((p) => formatMonthShort(p.period, locale.value as 'id' | 'en'))
})

const datasets = computed<SeriesPoint[][]>(() =>
  props.config.datasets.map((d) => ((data.value as Record<string, unknown> | undefined)?.[d.path] as SeriesPoint[]) ?? []),
)

const chartData = computed(() =>
  props.config.datasets.map((d, i) => ({
    label: locale.value === 'id' ? d.label.id : d.label.en,
    data: datasets.value[i]?.map((p) => p.value) ?? [],
  })),
)

const chartHeight = computed(() => ({ sm: 140, md: 220, lg: 300 })[props.height ?? 'md'])
</script>

<template>
  <div>
    <div v-if="isLoading" class="h-44 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
    <LineChart v-else-if="labels.length > 0" :labels="labels" :datasets="chartData" :height="chartHeight" />
    <p v-else class="py-10 text-center text-sm text-slate-400">{{ t('p11n.widgetEmptyHint') }}</p>
  </div>
</template>
