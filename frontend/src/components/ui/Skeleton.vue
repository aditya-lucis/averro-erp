<script setup lang="ts">
/**
 * Skeleton — placeholder loaders for page / card / table / form layouts.
 * `count` repeats the block (rows of a table skeleton etc.).
 */
withDefaults(defineProps<{ variant?: 'line' | 'card' | 'table' | 'form'; count?: number }>(), { variant: 'line', count: 3 })
</script>

<template>
  <div aria-hidden="true" class="animate-pulse space-y-3">
    <template v-if="variant === 'line'">
      <div v-for="i in count" :key="i" class="h-4 rounded bg-slate-100 dark:bg-slate-800" :style="{ width: `${50 + ((i * 17) % 45)}%` }" />
    </template>
    <template v-else-if="variant === 'card'">
      <div v-for="i in count" :key="i" class="rounded-2xl bg-slate-100 p-4 dark:bg-slate-800">
        <div class="mb-3 h-3 w-24 rounded bg-slate-200 dark:bg-slate-700" />
        <div class="h-7 w-32 rounded bg-slate-200 dark:bg-slate-700" />
      </div>
    </template>
    <template v-else-if="variant === 'table'">
      <div class="overflow-hidden rounded-2xl ring-1 ring-slate-100 dark:ring-slate-800">
        <div class="flex gap-3 border-b border-slate-100 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900/60">
          <div v-for="c in 5" :key="c" class="h-3 flex-1 rounded bg-slate-200 dark:bg-slate-700" />
        </div>
        <div v-for="i in count" :key="i" class="flex gap-3 px-4 py-2.5">
          <div v-for="c in 5" :key="c" class="h-3.5 flex-1 rounded bg-slate-100 dark:bg-slate-800" :style="{ width: `${40 + ((i * c * 13) % 40)}%` }" />
        </div>
      </div>
    </template>
    <template v-else>
      <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div v-for="i in count" :key="i" class="space-y-1.5">
          <div class="h-3 w-20 rounded bg-slate-200 dark:bg-slate-700" />
          <div class="h-9 w-full rounded-lg bg-slate-100 dark:bg-slate-800" />
        </div>
      </div>
    </template>
  </div>
</template>
