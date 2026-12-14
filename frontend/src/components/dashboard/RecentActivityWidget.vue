<script setup lang="ts">
/** Recent activity widget — latest posted/submitted financial documents. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import { formatIDR } from '@/utils/format'
import StatusBadge from '@/components/ui/StatusBadge.vue'

interface JournalRow {
  id: string
  docNumber: string
  status: string
  amount: number
}

const { t } = useI18n()
const { data, isLoading } = useQuery({
  queryKey: ['dashboard', 'finance'],
  queryFn: () => api.get<{ recentJournals: JournalRow[] }>('finance/dashboard'),
})
const items = computed(() => (data.value?.recentJournals ?? []).slice(0, 6))
</script>

<template>
  <div>
    <div v-if="isLoading" class="space-y-2">
      <div v-for="i in 4" :key="i" class="h-10 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
    </div>
    <div v-else-if="items.length > 0" class="space-y-1.5">
      <RouterLink
        v-for="d in items" :key="d.id" :to="`/finance/journal-entries/${d.id}`"
        class="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800">
        <span class="flex min-w-0 flex-1 items-center gap-2">
          <span class="tnum truncate text-xs font-medium text-slate-700 dark:text-slate-300">{{ d.docNumber }}</span>
          <StatusBadge :status="d.status" class="shrink-0" />
        </span>
        <span class="tnum shrink-0 text-xs text-slate-500 dark:text-slate-400">{{ formatIDR(d.amount) }}</span>
      </RouterLink>
    </div>
    <p v-else class="py-8 text-center text-sm text-slate-400">{{ t('p11n.widgetEmptyHint') }}</p>
  </div>
</template>
