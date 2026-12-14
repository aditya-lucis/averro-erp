<script setup lang="ts">
defineProps<{ title?: string; subtitle?: string; pad?: boolean }>()
</script>

<template>
  <section class="rounded-2xl bg-white shadow-card dark:bg-slate-900 dark:ring-1 dark:ring-slate-800">
    <header v-if="title || $slots.actions" class="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
      <div>
        <h2 v-if="title" class="font-display text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{{ title }}</h2>
        <p v-if="subtitle" class="mt-0.5 text-xs text-slate-400 dark:text-slate-500">{{ subtitle }}</p>
      </div>
      <slot name="actions" />
    </header>
    <div :class="pad === false ? '' : 'p-5'">
      <slot />
    </div>
  </section>
</template>
