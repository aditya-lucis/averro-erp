<script setup lang="ts">
/** Panel widget: pending approval tasks (real data from approvals/inbox). */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import { formatIDR } from '@/utils/format'

const { t } = useI18n()
const { data } = useQuery({
  queryKey: ['approvals', 'inbox'],
  queryFn: () => api.get<{ items: { id: string; docNumber: string; amount: number }[]; total: number }>('approvals/inbox'),
})
const items = computed(() => (data.value?.items ?? []).slice(0, 5))
</script>

<template>
  <div class="space-y-1">
    <RouterLink
      v-for="item in items" :key="item.id" to="/approvals"
      class="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800">
      <span class="tnum truncate text-xs font-medium text-slate-700 dark:text-slate-300">{{ item.docNumber }}</span>
      <span class="tnum shrink-0 text-xs font-semibold text-primary-700 dark:text-primary-300">{{ formatIDR(item.amount) }}</span>
    </RouterLink>
    <p v-if="items.length === 0" class="px-2 py-4 text-center text-xs text-slate-400">{{ t('p11n.panelNoData') }}</p>
  </div>
</template>
