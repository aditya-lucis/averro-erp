<script setup lang="ts">
/** Panel widget: current month calendar with today highlighted (honest, no fake events). */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const { locale } = useI18n()
const now = new Date()

const cells = computed(() => {
  const year = now.getFullYear()
  const month = now.getMonth()
  const firstDay = new Date(year, month, 1).getDay() // 0=Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const today = now.getDate()
  const out: { day: number | null; today: boolean }[] = []
  for (let i = 0; i < (firstDay + 6) % 7; i++) out.push({ day: null, today: false })
  for (let d = 1; d <= daysInMonth; d++) out.push({ day: d, today: d === today })
  return out
})

const monthLabel = computed(() => now.toLocaleDateString(locale.value === 'id' ? 'id-ID' : 'en-US', { month: 'long', year: 'numeric' }))
const weekdays = computed(() =>
  Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, i + 1).toLocaleDateString(locale.value === 'id' ? 'id-ID' : 'en-US', { weekday: 'narrow' }),
  ),
)
</script>

<template>
  <div>
    <p class="mb-2 px-1 text-xs font-semibold text-slate-600 dark:text-slate-300">{{ monthLabel }}</p>
    <div class="grid grid-cols-7 gap-y-0.5 text-center">
      <span v-for="(w, i) in weekdays" :key="i" class="py-0.5 text-[9px] font-semibold uppercase text-slate-400">{{ w }}</span>
      <span v-for="(c, i) in cells" :key="i" class="flex items-center justify-center py-0.5">
        <span
          v-if="c.day"
          class="flex size-6 items-center justify-center rounded-full text-[11px]"
          :class="c.today ? 'bg-primary-700 font-bold text-onbrand' : 'text-slate-500 dark:text-slate-400'">
          {{ c.day }}
        </span>
      </span>
    </div>
  </div>
</template>
