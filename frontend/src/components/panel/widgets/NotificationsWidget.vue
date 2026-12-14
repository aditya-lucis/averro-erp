<script setup lang="ts">
/** Panel widget: latest notifications (real data via notifications API). */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import { timeAgo } from '@/utils/format'
import type { L, NotificationItem } from '@/types'

const { t, locale } = useI18n()
const { data } = useQuery({ queryKey: ['notifications'], queryFn: () => api.get<{ items: NotificationItem[]; unread: number }>('notifications'), refetchInterval: 120_000 })
const items = computed(() => (data.value?.items ?? []).slice(0, 5))
const l = (x: L) => (locale.value === 'id' ? x.id : x.en)
</script>

<template>
  <div class="space-y-1">
    <RouterLink
      v-for="n in items" :key="n.id" to="/notifications"
      class="block rounded-lg px-2 py-1.5 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800">
      <p class="line-clamp-2 text-xs" :class="n.read ? 'text-slate-500 dark:text-slate-400' : 'font-medium text-slate-800 dark:text-slate-200'">
        {{ l(n.title) }}
      </p>
      <p class="mt-0.5 text-[10px] text-slate-400">{{ timeAgo(n.at, locale as 'id' | 'en') }}</p>
    </RouterLink>
    <p v-if="items.length === 0" class="px-2 py-4 text-center text-xs text-slate-400">{{ t('p11n.panelNoData') }}</p>
  </div>
</template>
