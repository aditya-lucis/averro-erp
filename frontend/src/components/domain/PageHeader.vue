<script setup lang="ts">
import Icon from '@/components/ui/Icon.vue'
import Button from '@/components/ui/Button.vue'

defineProps<{
  icon?: string
  title: string
  subtitle?: string
  count?: number
  loading?: boolean
}>()
</script>

<template>
  <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
    <div class="flex items-center gap-3">
      <span v-if="icon" class="flex size-11 items-center justify-center rounded-xl bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
        <Icon :name="icon" :size="21" />
      </span>
      <div>
        <h1 class="font-display text-xl font-bold text-slate-900 dark:text-slate-50">{{ title }}</h1>
        <p v-if="subtitle || count !== undefined" class="text-sm text-slate-500 dark:text-slate-400">
          {{ subtitle }}
          <span v-if="count !== undefined" class="tnum font-medium"> · {{ count.toLocaleString('id-ID') }} {{ $t('common.results') }}</span>
        </p>
      </div>
    </div>
    <div class="flex items-center gap-2">
      <slot name="actions" />
      <Button v-if="loading" variant="ghost" size="sm" loading />
    </div>
  </div>
</template>
