<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { api } from '@/api'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import { timeAgo } from '@/utils/format'
import type { L, NotificationItem } from '@/types'

const { t, locale } = useI18n()
const qc = useQueryClient()

const { data, refetch } = useQuery({
  queryKey: ['notifications'],
  queryFn: () => api.get<{ items: NotificationItem[]; unread: number }>('notifications'),
})

function labelOf(l: L): string {
  return locale.value === 'id' ? l.id : l.en
}

async function markAll() {
  await api.post('notifications/read-all', {})
  await qc.invalidateQueries({ queryKey: ['notifications'] })
  await refetch()
}

const kindIcon: Record<string, string> = { approval: '🔵', info: '⚪', warning: '🔴', ai: '🟡' }
</script>

<template>
  <div>
    <PageHeader icon="bell" :title="t('app.notifications')" :count="data?.unread ?? 0">
      <template #actions>
        <Button variant="secondary" size="sm" @click="markAll">{{ t('app.markAllRead') }}</Button>
      </template>
    </PageHeader>
    <Card :pad="false">
      <ul class="divide-y divide-slate-100 dark:divide-slate-800">
        <li v-for="n in data?.items ?? []" :key="n.id"
          :class="['flex items-start gap-3 px-5 py-4', n.read ? '' : 'bg-primary-50/40 dark:bg-primary-950/20']">
          <span class="mt-1 shrink-0" aria-hidden="true">{{ kindIcon[n.kind] ?? '⚪' }}</span>
          <div class="min-w-0 flex-1">
            <p :class="['text-sm', n.read ? 'text-slate-600 dark:text-slate-400' : 'font-semibold text-slate-800 dark:text-slate-200']">
              {{ labelOf(n.title) }}
            </p>
            <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{{ labelOf(n.body) }}</p>
            <p class="mt-1 text-[11px] text-slate-400">{{ timeAgo(n.at, locale as 'id' | 'en') }}</p>
          </div>
        </li>
      </ul>
    </Card>
  </div>
</template>
