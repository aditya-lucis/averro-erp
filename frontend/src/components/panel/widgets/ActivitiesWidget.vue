<script setup lang="ts">
/** Panel widget: recent CRM activities with due/overdue state (real data). */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'

interface Activity {
  id: string
  type: string
  subject: string
  relatedTo: string
  due: string
  done: boolean
  owner: string
}

const { t } = useI18n()
const { data } = useQuery({
  queryKey: ['sales', 'activities'],
  queryFn: () => api.get<Activity[]>('sales/activities'),
})
const items = computed(() => (data.value ?? []).slice(0, 5))
const today = new Date().toISOString().slice(0, 10)
</script>

<template>
  <div class="space-y-1">
    <div v-for="a in items" :key="a.id" class="rounded-lg px-2 py-1.5">
      <p class="truncate text-xs" :class="a.done ? 'text-slate-400 line-through' : 'font-medium text-slate-700 dark:text-slate-300'">{{ a.subject }}</p>
      <p class="mt-0.5 text-[10px]" :class="!a.done && a.due < today ? 'text-rose-500' : 'text-slate-400'">
        {{ a.relatedTo }} · {{ a.due }}
      </p>
    </div>
    <p v-if="items.length === 0" class="px-2 py-4 text-center text-xs text-slate-400">{{ t('p11n.panelNoData') }}</p>
  </div>
</template>
