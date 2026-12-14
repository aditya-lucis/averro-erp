<script setup lang="ts">
/**
 * Choice — a selectable option card used across the personalization settings
 * (navigation layouts, density, card style…). Renders as a real button with
 * aria-pressed so the choice is keyboard accessible.
 */
defineProps<{
  selected: boolean
  title: string
  desc?: string
  disabled?: boolean
}>()

const emit = defineEmits<{ (e: 'select'): void }>()
</script>

<template>
  <button
    type="button"
    :disabled="disabled"
    :aria-pressed="selected"
    class="flex w-full flex-col gap-0.5 rounded-xl border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50"
    :class="selected
      ? 'border-primary-500 bg-primary-50/60 ring-1 ring-primary-400 dark:border-primary-500 dark:bg-primary-950/30'
      : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'"
    @click="emit('select')">
    <span
      class="flex items-center gap-1.5 text-sm font-medium"
      :class="selected ? 'text-primary-800 dark:text-primary-200' : 'text-slate-700 dark:text-slate-200'">
      {{ title }}
      <svg v-if="selected" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" class="size-3.5 shrink-0" aria-hidden="true">
        <path d="M20 6 9 17l-5-5" />
      </svg>
    </span>
    <span v-if="desc" class="text-xs text-slate-500 dark:text-slate-400">{{ desc }}</span>
    <slot />
  </button>
</template>
