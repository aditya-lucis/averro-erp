<script setup lang="ts">
/** Tiny progress bar (no deps). */
defineProps<{ value: number }>()
</script>

<template>
  <div role="progressbar" :aria-valuenow="value" aria-valuemin="0" aria-valuemax="100"
    class="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
    <div class="flex h-full flex-col justify-center overflow-hidden rounded-full bg-primary-600 text-center text-[10px] font-semibold leading-none text-white transition-[width] duration-300 dark:bg-primary-500"
      :style="{ width: `${value}%` }" />
  </div>
</template>
