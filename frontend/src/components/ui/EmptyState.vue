<script setup lang="ts">
import { useI18n } from 'vue-i18n'

defineProps<{ hint?: string; icon?: string }>()
const { t } = useI18n()
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 bg-white/50 px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900/40">
    <span class="flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="size-6" aria-hidden="true">
        <path d="M20 7l-8-4-8 4v10l8 4 8-4V7Z" />
        <path d="M4 7l8 4 8-4" />
        <path d="M12 21V11" />
      </svg>
    </span>
    <p class="font-medium text-slate-600 dark:text-slate-300">{{ t('common.noData') }}</p>
    <p class="max-w-sm text-sm text-slate-400 dark:text-slate-500">{{ hint ?? t('common.noDataHint') }}</p>
    <slot />
  </div>
</template>
