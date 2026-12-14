<script setup lang="ts">
import Icon from './Icon.vue'
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    label: string
    value: string
    hint?: string
    tone?: 'default' | 'positive' | 'negative' | 'warning'
    icon?: string
    delta?: string
    deltaUp?: boolean
  }>(),
  { tone: 'default' },
)

const toneClass = computed(
  () =>
    ({
      default: 'bg-white dark:bg-slate-900 ring-slate-200 dark:ring-slate-800',
      positive: 'bg-emerald-50 dark:bg-emerald-950/40 ring-emerald-200 dark:ring-emerald-900',
      negative: 'bg-rose-50 dark:bg-rose-950/40 ring-rose-200 dark:ring-rose-900',
      warning: 'bg-amber-50 dark:bg-amber-950/40 ring-amber-200 dark:ring-amber-900',
    })[props.tone],
)

const iconTone = computed(
  () =>
    ({
      default: 'bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300',
      positive: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
      negative: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
      warning: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
    })[props.tone],
)
</script>

<template>
  <div :class="['flex items-center gap-4 rounded-2xl p-4 shadow-card ring-1 ring-inset', toneClass]">
    <span v-if="icon" :class="['flex size-11 shrink-0 items-center justify-center rounded-xl', iconTone]">
      <Icon :name="icon" :size="22" />
    </span>
    <div class="min-w-0">
      <p class="truncate text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{{ label }}</p>
      <div class="mt-0.5 flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0">
        <p class="tnum min-w-0 truncate font-display text-lg font-bold text-slate-900 dark:text-slate-50 sm:text-xl" :title="value">{{ value }}</p>
        <span v-if="delta" :class="['flex shrink-0 items-center gap-0.5 text-xs font-semibold', deltaUp ? 'text-emerald-600' : 'text-rose-600']" :title="delta">
          {{ deltaUp ? '▲' : '▼' }} {{ delta }}
        </span>
      </div>
      <p v-if="hint" class="mt-0.5 truncate text-xs text-slate-400 dark:text-slate-500" :title="hint">{{ hint }}</p>
    </div>
  </div>
</template>
