<script setup lang="ts">
defineProps<{ pill?: boolean; tone?: 'default' | 'primary' | 'gold' | 'success' | 'warning' | 'danger' | 'info' }>()
const toneClass: Record<string, string> = {
  default: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
  primary: 'bg-primary-50 text-primary-800 ring-1 ring-inset ring-primary-200 dark:bg-primary-950 dark:text-primary-300 dark:ring-primary-800',
  gold: 'bg-gold-50 text-gold-700 ring-1 ring-inset ring-gold-300 dark:bg-gold-950 dark:text-gold-300 dark:ring-gold-800',
  success: 'bg-emerald-100 text-emerald-800 ring-1 ring-inset ring-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-800',
  warning: 'bg-amber-100 text-amber-900 ring-1 ring-inset ring-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-800',
  danger: 'bg-rose-100 text-rose-800 ring-1 ring-inset ring-rose-300 dark:bg-rose-950 dark:text-rose-300 dark:ring-rose-800',
  info: 'bg-sky-100 text-sky-800 ring-1 ring-inset ring-sky-300 dark:bg-sky-950 dark:text-sky-300 dark:ring-sky-800',
}
</script>

<template>
  <span :class="['inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap', toneClass[tone ?? 'default']]">
    <slot />
  </span>
</template>
