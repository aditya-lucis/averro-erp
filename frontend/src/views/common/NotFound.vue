<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import Button from '@/components/ui/Button.vue'

const { t } = useI18n()
</script>

<template>
  <div class="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-100 text-center dark:bg-slate-950">
    <p class="font-display text-7xl font-bold text-primary-200 dark:text-primary-800">404</p>
    <h1 class="font-display text-xl font-bold text-slate-900 dark:text-slate-50">{{ t('app.notFoundTitle') }}</h1>
    <p class="text-sm text-slate-500 dark:text-slate-400">{{ t('app.notFoundBody') }}</p>
    <Button variant="primary" @click="$router.push('/')">{{ t('app.goHome') }}</Button>
  </div>
</template>
