<script setup lang="ts">
import { computed } from 'vue'
import { Bar } from 'vue-chartjs'
import { Chart, CategoryScale, LinearScale, BarElement, Tooltip, Legend, type ChartOptions, type TooltipItem } from 'chart.js'
import { formatIDR } from '@/utils/format'

Chart.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend)

const props = withDefaults(
  defineProps<{
    labels: string[]
    datasets: { label: string; data: number[]; color?: string }[]
    money?: boolean
    height?: number
    stacked?: boolean
  }>(),
  { money: true, height: 240 },
)

const colors = ['#3a61a6', '#cfa84b', '#10b981', '#0ea5e9', '#f43f5e', '#8b5cf6']

const chartData = computed(() => ({
  labels: props.labels,
  datasets: props.datasets.map((d, i) => ({
    label: d.label,
    data: d.data,
    backgroundColor: d.color ?? colors[i % colors.length],
    borderRadius: 5,
    maxBarThickness: 34,
  })),
}))

const options = computed<ChartOptions<'bar'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: props.datasets.length > 1, labels: { color: '#64748b', usePointStyle: true, boxHeight: 6 } },
    tooltip: {
      callbacks: {
        label: (ctx: TooltipItem<'bar'>) =>
          `${ctx.dataset.label}: ${props.money ? formatIDR(ctx.parsed.y ?? 0) : ctx.parsed.y}`,
      },
    },
  },
  scales: {
    x: { stacked: props.stacked, grid: { display: false }, ticks: { color: '#64748b', font: { size: 10 } } },
    y: {
      stacked: props.stacked,
      grid: { color: 'rgba(100,116,139,0.12)' },
      ticks: { color: '#64748b', font: { size: 10 }, callback: (v) => (props.money ? formatIDR(Number(v)).replace('Rp ', '') : String(v)) },
    },
  },
}))
</script>

<template>
  <div :style="{ height: `${height}px` }">
    <Bar :data="chartData" :options="options" />
  </div>
</template>
