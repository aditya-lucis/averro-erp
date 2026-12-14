<script setup lang="ts">
/** Panel widget: recent financial documents (real data, permission-gated by host). */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import { formatIDR } from '@/utils/format'
import StatusBadge from '@/components/ui/StatusBadge.vue'

const { t } = useI18n()
const { data } = useQuery({
  queryKey: ['dashboard', 'finance'],
  queryFn: () => api.get<{ recentJournals: { id: string; docNumber: string; status: string; amount: number }[] }>('finance/dashboard'),
})
const items = computed(() => (data.value?.recentJournals ?? []).slice(0, 5))
</script>

<template>
  <div class="space-y-1">
    <RouterLink
      v-for="d in items" :key="d.id" :to="`/finance/journal-entries/${d.id}`"
      class="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800">
      <span class="flex min-w-0 flex-1 flex-col">
        <span class="tnum truncate text-xs font-medium text-slate-700 dark:text-slate-300">{{ d.docNumber }}</span>
        <StatusBadge :status="d.status" class="mt-0.5 self-start" />
      </span>
      <span class="tnum shrink-0 text-xs text-slate-500 dark:text-slate-400">{{ formatIDR(d.amount) }}</span>
    </RouterLink>
    <p v-if="items.length === 0" class="px-2 py-4 text-center text-xs text-slate-400">{{ t('p11n.panelNoData') }}</p>
  </div>
</template>
