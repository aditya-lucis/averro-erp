<script setup lang="ts">
/** Project progress widget — real project list with progress + margin. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import ProgressBar from '@/components/ui/ProgressBar.vue'

interface ProjectRow {
  id: string
  name: string
  status: string
  progress: number
  margin: number
  contractValue: number
}

const { t } = useI18n()
const { data, isLoading } = useQuery({
  queryKey: ['dashboard', 'project'],
  queryFn: () => api.get<{ projects: ProjectRow[]; kpis: { activeProjects: number } }>('project/dashboard'),
})
const items = computed(() => (data.value?.projects ?? []).slice(0, 5))
</script>

<template>
  <div>
    <div v-if="isLoading" class="space-y-3">
      <div v-for="i in 4" :key="i" class="h-9 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
    </div>
    <div v-else-if="items.length > 0" class="space-y-3">
      <div v-for="p in items" :key="p.id" class="flex items-center gap-3">
        <RouterLink :to="`/project/projects`" class="min-w-0 flex-1">
          <div class="flex items-baseline justify-between gap-2">
            <p class="truncate text-xs font-medium text-slate-700 dark:text-slate-300">{{ p.name }}</p>
            <p class="tnum shrink-0 text-[11px] text-slate-400">{{ p.progress }}% · {{ p.margin }}%</p>
          </div>
          <ProgressBar :value="p.progress" class="mt-1" />
        </RouterLink>
      </div>
    </div>
    <p v-else class="py-8 text-center text-sm text-slate-400">{{ t('p11n.widgetEmptyHint') }}</p>
  </div>
</template>
