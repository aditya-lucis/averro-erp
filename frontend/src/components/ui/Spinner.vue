<script setup lang="ts">
/** Spinner — sizeable loading indicator with an sr-only label. */
withDefaults(defineProps<{ size?: 'sm' | 'md' | 'lg'; label?: string }>(), { size: 'md' })
const px = { sm: 'size-3.5', md: 'size-5', lg: 'size-8' }
</script>

<template>
  <span role="status" :aria-label="label ?? 'loading'" class="inline-flex items-center gap-2">
    <span :class="['animate-spin rounded-full border-2 border-slate-300 border-t-primary-600 dark:border-slate-700 dark:border-t-primary-400', px[size]]" aria-hidden="true" />
    <span v-if="label" class="text-sm text-slate-500 dark:text-slate-400">{{ label }}</span>
  </span>
</template>
