<script setup lang="ts">
/**
 * KpiRowWidget — generic renderer for KPI-row dashboard widgets. Reads the
 * configured endpoint, renders one compact KPI card per field with the
 * requested format. Loading → skeletons; no data → honest empty state.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import { formatIDR } from '@/utils/format'
import type { KpiRowConfig } from './registry'
import type { L } from '@/types'

const props = defineProps<{ config: KpiRowConfig }>()
const { t, locale } = useI18n()

const { data, isLoading } = useQuery({
  queryKey: ['widget', ...props.config.queryKey],
  queryFn: () => api.get<Record<string, unknown>>(props.config.endpoint),
})

const kpis = computed(() =>
  props.config.kpis.map((f) => ({
    ...f,
    label: locale.value === 'id' ? f.label.id : f.label.en,
    value: formatValue(f.key, f.format),
  })),
)

function formatValue(key: string, format: 'idr' | 'number' | 'percent'): string {
  const raw = (data.value as Record<string, unknown> | undefined)?.kpis
  const v = raw ? (raw as Record<string, unknown>)[key] : undefined
  if (v === undefined || v === null) return '—'
  if (format === 'idr') return formatIDR(Number(v))
  if (format === 'percent') return `${Number(v).toLocaleString(locale.value === 'id' ? 'id-ID' : 'en-US')}%`
  return Number(v).toLocaleString(locale.value === 'id' ? 'id-ID' : 'en-US')
}

const toneClass: Record<string, string> = {
  default: 'text-slate-800 dark:text-slate-100',
  positive: 'text-emerald-700 dark:text-emerald-400',
  negative: 'text-rose-700 dark:text-rose-400',
  warning: 'text-amber-700 dark:text-amber-400',
}
</script>

<template>
  <div>
    <div v-if="isLoading" class="grid grid-cols-2 gap-3" :class="kpis.length > 2 ? 'lg:grid-cols-4' : 'lg:grid-cols-2'">
      <div v-for="i in kpis.length" :key="i" class="h-20 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
    </div>
    <template v-else-if="data">
      <div class="grid grid-cols-2 gap-3" :class="kpis.length > 2 ? 'lg:grid-cols-4' : 'lg:grid-cols-2'">
        <div v-for="k in kpis" :key="k.key" class="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40">
          <p class="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">{{ k.label }}</p>
          <p class="tnum mt-1 text-lg font-semibold" :class="toneClass[k.tone ?? 'default']">{{ k.value }}</p>
        </div>
      </div>
    </template>
    <p v-else class="py-10 text-center text-sm text-slate-400">{{ t('p11n.widgetEmptyHint') }}</p>
  </div>
</template>
