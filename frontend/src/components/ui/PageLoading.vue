<script setup lang="ts">
/** PageLoading — centered full-region loading state. */
import { useI18n } from 'vue-i18n'
import Spinner from './Spinner.vue'

withDefaults(defineProps<{ label?: string }>(), {})
const { t } = useI18n()
</script>

<template>
  <div class="flex min-h-[320px] flex-col items-center justify-center gap-3 text-center" role="status">
    <Spinner size="lg" :label="label ?? t('common.loading')" />
    <p class="text-xs text-slate-400 dark:text-slate-500">{{ t('app.tagline') }}</p>
  </div>
</template>
