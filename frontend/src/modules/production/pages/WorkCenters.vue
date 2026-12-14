<script setup lang="ts">
/** Work centers & routing — capacity, utilization, queue. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import DataTable from '@/components/data/DataTable.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import ProgressBar from '@/components/ui/ProgressBar.vue'
import { formatIDR } from '@/utils/format'
import type { ColumnDef } from '@/types'

interface WorkCenter { id: string; code: string; name: string; process: string; capacityPerDay: number; utilization: number; queue: number; ratePerHour: number; status: 'ACTIVE' | 'MAINTENANCE' | 'IDLE' }

const { t } = useI18n()

const { data, isLoading, refetch } = useQuery({
  queryKey: ['production', 'work-centers'],
  queryFn: () => api.get<WorkCenter[]>('production/work-centers'),
})

const columns: ColumnDef[] = [
  { key: 'code', label: { id: 'Kode', en: 'Code' }, type: 'text', width: '80px' },
  { key: 'name', label: { id: 'Work Center', en: 'Work Center' }, type: 'text' },
  { key: 'process', label: { id: 'Proses', en: 'Process' }, type: 'text' },
  { key: 'capacityPerDay', label: { id: 'Kapasitas/hari', en: 'Capacity/day' }, type: 'number' },
  { key: 'queue', label: { id: 'Antrean MO', en: 'MO Queue' }, type: 'number' },
  { key: 'ratePerHour', label: { id: 'Tarif/jam', en: 'Rate/hour' }, type: 'money' },
]

const avgUtil = computed(() => {
  const list = data.value ?? []
  return list.length ? Math.round(list.reduce((s, w) => s + w.utilization, 0) / list.length) : 0
})
const totalQueue = computed(() => (data.value ?? []).reduce((s, w) => s + w.queue, 0))
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">Work Center & Routing</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Kapasitas, antrean, dan tarif per jam — dasar biaya tenaga & overhead</p>
      </div>
      <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Work Center" :value="String(data?.length ?? 0)" icon="factory" />
      <KpiCard label="Utilisasi Rata-rata" :value="`${avgUtil}%`" icon="gauge" tone="warning" />
      <KpiCard label="Antrean MO" :value="String(totalQueue)" icon="clipboard" />
      <KpiCard label="Status Aktif" :value="String((data ?? []).filter((w) => w.status === 'ACTIVE').length)" icon="activity" tone="positive" />
    </div>

    <Card>
      <DataTable :columns="columns" :rows="(data ?? []) as unknown as Record<string, unknown>[]" :loading="isLoading" row-key="id" :page="1" :per-page="data?.length ?? 0" :total="data?.length ?? 0" dense>
        <template #actions="{ row }">
          <Badge :tone="row.status === 'ACTIVE' ? 'success' : row.status === 'MAINTENANCE' ? 'warning' : 'default'">{{ row.status }}</Badge>
        </template>
      </DataTable>
    </Card>

    <Card title="Utilisasi per Work Center">
      <div class="grid gap-3 md:grid-cols-2">
        <div v-for="w in data ?? []" :key="w.id" class="rounded-xl p-3 ring-1 ring-inset ring-slate-200 dark:ring-slate-700">
          <div class="mb-2 flex items-center justify-between">
            <p class="text-sm font-medium text-slate-800 dark:text-slate-200">{{ w.name }}</p>
            <p class="tnum text-xs font-semibold" :class="w.utilization > 90 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'">{{ w.utilization }}%</p>
          </div>
          <ProgressBar :value="w.utilization" />
          <p class="mt-2 text-xs text-slate-400">Tarif {{ formatIDR(w.ratePerHour) }}/jam · antrean {{ w.queue }} MO</p>
        </div>
      </div>
    </Card>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>
  </div>
</template>
