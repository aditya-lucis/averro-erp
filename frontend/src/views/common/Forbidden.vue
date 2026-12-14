<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import Button from '@/components/ui/Button.vue'

const { t } = useI18n()
const route = useRoute()
</script>

<template>
  <div class="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
    <span class="flex size-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-300">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="size-7" aria-hidden="true">
        <rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 018 0v4" />
      </svg>
    </span>
    <h1 class="font-display text-xl font-bold text-slate-900 dark:text-slate-50">{{ t('app.notAuthorizedTitle') }}</h1>
    <p class="max-w-md text-sm text-slate-500 dark:text-slate-400">{{ t('app.notAuthorizedBody') }}</p>
    <p v-if="route.query.from" class="rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
      {{ route.query.from }}
    </p>
    <Button variant="primary" @click="$router.push('/')">{{ t('app.goHome') }}</Button>
  </div>
</template>
