<script setup lang="ts">
import { computed } from 'vue'
import { Doughnut } from 'vue-chartjs'
import { Chart, ArcElement, Tooltip, Legend } from 'chart.js'
import { formatIDR } from '@/utils/format'

Chart.register(ArcElement, Tooltip, Legend)

const props = withDefaults(
  defineProps<{
    items: { name: string; value: number }[]
    money?: boolean
    height?: number
  }>(),
  { money: true, height: 240 },
)

const palette = ['#3a61a6', '#cfa84b', '#10b981', '#0ea5e9', '#f43f5e', '#8b5cf6', '#64748b', '#f59e0b']

const chartData = computed(() => ({
  labels: props.items.map((i) => i.name),
  datasets: [
    {
      data: props.items.map((i) => i.value),
      backgroundColor: props.items.map((_, i) => palette[i % palette.length]),
      borderWidth: 2,
      borderColor: 'rgba(255,255,255,0)',
      hoverOffset: 6,
    },
  ],
}))

const total = computed(() => props.items.reduce((s, i) => s + i.value, 0))

const options = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  cutout: '62%',
  plugins: {
    legend: { position: 'bottom' as const, labels: { color: '#64748b', usePointStyle: true, boxHeight: 6, padding: 12 } },
    tooltip: {
      callbacks: {
        label: (ctx: { label: string; parsed: number }) => {
          const pct = total.value ? Math.round((ctx.parsed / total.value) * 1000) / 10 : 0
          return `${ctx.label}: ${props.money ? formatIDR(ctx.parsed) : ctx.parsed} (${pct}%)`
        },
      },
    },
  },
}))
</script>

<template>
  <div :style="{ height: `${height}px` }">
    <Doughnut :data="chartData" :options="options" />
  </div>
</template>
