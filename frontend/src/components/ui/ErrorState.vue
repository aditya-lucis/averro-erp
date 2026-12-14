<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import Button from './Button.vue'

defineProps<{ title?: string; detail?: string }>()
const { t } = useI18n()
const emit = defineEmits<{ (e: 'retry'): void }>()
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-3 rounded-2xl border border-rose-100 bg-rose-50/60 px-6 py-10 text-center dark:border-rose-900 dark:bg-rose-950/30">
    <span class="flex size-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-900 dark:text-rose-300">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="size-6" aria-hidden="true">
        <path d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
      </svg>
    </span>
    <p class="font-medium text-slate-700 dark:text-slate-200">{{ title ?? t('common.error') }}</p>
    <p v-if="detail" class="max-w-md text-sm text-slate-500 dark:text-slate-400">{{ detail }}</p>
    <Button variant="outline" size="sm" @click="emit('retry')">{{ t('common.retry') }}</Button>
  </div>
</template>
