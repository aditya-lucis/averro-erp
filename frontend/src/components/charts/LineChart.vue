<script setup lang="ts">
import { computed } from 'vue'
import { Line } from 'vue-chartjs'
import {
  Chart, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler, type ChartOptions, type TooltipItem,
} from 'chart.js'
import { formatIDR } from '@/utils/format'

Chart.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler)

const props = withDefaults(
  defineProps<{
    labels: string[]
    datasets: { label: string; data: number[]; color?: string }[]
    money?: boolean
    height?: number
  }>(),
  { money: true, height: 240 },
)

const colors = ['#3a61a6', '#cfa84b', '#10b981', '#0ea5e9', '#f43f5e', '#8b5cf6', '#64748b', '#f59e0b', '#14b8a6', '#a855f7']

const chartData = computed(() => ({
  labels: props.labels,
  datasets: props.datasets.map((d, i) => ({
    label: d.label,
    data: d.data,
    borderColor: d.color ?? colors[i % colors.length],
    backgroundColor: (d.color ?? colors[i % colors.length]) + '1f',
    fill: true,
    tension: 0.35,
    pointRadius: 2,
    pointHoverRadius: 5,
    borderWidth: 2,
  })),
}))

const options = computed<ChartOptions<'line'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { display: props.datasets.length > 1, labels: { color: '#64748b', usePointStyle: true, boxHeight: 6 } },
    tooltip: {
      callbacks: {
        label: (ctx: TooltipItem<'line'>) =>
          `${ctx.dataset.label}: ${props.money ? formatIDR(ctx.parsed.y ?? 0) : ctx.parsed.y}`,
      },
    },
  },
  scales: {
    x: { grid: { color: 'rgba(100,116,139,0.12)' }, ticks: { color: '#64748b', font: { size: 10 } } },
    y: {
      grid: { color: 'rgba(100,116,139,0.12)' },
      ticks: { color: '#64748b', font: { size: 10 }, callback: (v) => (props.money ? formatIDR(Number(v)).replace('Rp ', '') : String(v)) },
    },
  },
}))
</script>

<template>
  <div :style="{ height: `${height}px` }">
    <Line :data="chartData" :options="options" />
  </div>
</template>
