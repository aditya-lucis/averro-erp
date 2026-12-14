<script setup lang="ts">
/**
 * Breadcrumb — accessible trail (nav > ol) with links, current page and
 * chevron separators. Replaces the inline breadcrumb markup in Topbar.
 */
import { useI18n } from 'vue-i18n'
import { ChevronRight, Home } from 'lucide-vue-next'

export interface Crumb {
  label: string
  to?: string
}

defineProps<{ items: Crumb[]; home?: boolean }>()
const { t } = useI18n()
</script>

<template>
  <nav class="flex min-w-0 items-center gap-1 text-sm" aria-label="Breadcrumb">
    <RouterLink v-if="home" to="/" class="flex items-center rounded p-1 text-slate-400 hover:text-primary-700 dark:hover:text-primary-300" :aria-label="t('nav.home')">
      <Home :size="14" />
    </RouterLink>
    <template v-for="(crumb, i) in items" :key="`${crumb.label}-${i}`">
      <ChevronRight :size="12" class="shrink-0 text-slate-300 dark:text-slate-600" aria-hidden="true" />
      <RouterLink v-if="crumb.to && i < items.length - 1" :to="crumb.to"
        class="min-w-0 max-w-40 truncate text-slate-500 hover:text-primary-700 dark:text-slate-400 dark:hover:text-primary-300">
        {{ crumb.label }}
      </RouterLink>
      <span v-else-if="crumb.to" :aria-current="i === items.length - 1 ? 'page' : undefined" class="min-w-0 max-w-44 truncate font-medium text-slate-800 dark:text-slate-200">
        {{ crumb.label }}
      </span>
      <span v-else class="min-w-0 max-w-44 truncate font-medium text-slate-800 dark:text-slate-200" :aria-current="i === items.length - 1 ? 'page' : undefined">
        {{ crumb.label }}
      </span>
    </template>
  </nav>
</template>
