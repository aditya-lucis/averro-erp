<script setup lang="ts">
/** Approval tasks widget — pending approvals from the real inbox endpoint. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import { formatIDR } from '@/utils/format'

interface ApprovalItem {
  id: string
  docNumber: string
  amount: number
  counterparty?: { name?: string }
}

const { t } = useI18n()
const { data, isLoading } = useQuery({
  queryKey: ['approvals', 'inbox'],
  queryFn: () => api.get<{ items: ApprovalItem[]; total: number }>('approvals/inbox'),
})
const items = computed(() => (data.value?.items ?? []).slice(0, 6))
</script>

<template>
  <div>
    <div v-if="isLoading" class="space-y-2">
      <div v-for="i in 4" :key="i" class="h-12 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
    </div>
    <div v-else-if="items.length > 0" class="space-y-2">
      <RouterLink
        v-for="item in items" :key="item.id" to="/approvals"
        class="block rounded-xl border border-slate-100 p-3 transition hover:border-primary-300 hover:bg-primary-50/40 dark:border-slate-800 dark:hover:border-primary-700 dark:hover:bg-primary-950/30">
        <div class="flex items-center justify-between gap-2">
          <p class="tnum text-sm font-semibold text-slate-800 dark:text-slate-200">{{ item.docNumber }}</p>
          <span class="tnum text-sm font-bold text-primary-700 dark:text-primary-300">{{ formatIDR(item.amount) }}</span>
        </div>
        <p class="mt-0.5 truncate text-xs text-slate-400">{{ item.counterparty?.name ?? '—' }}</p>
      </RouterLink>
    </div>
    <p v-else class="py-8 text-center text-sm text-slate-400">{{ t('approval.inboxEmpty') }}</p>
  </div>
</template>
