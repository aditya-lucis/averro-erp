<script setup lang="ts">
/** Project register with WBS breakdown per project. */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import Modal from '@/components/ui/Modal.vue'
import DataTable from '@/components/data/DataTable.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import ProgressBar from '@/components/ui/ProgressBar.vue'
import { formatIDR } from '@/utils/format'
import type { ColumnDef } from '@/types'

interface WbsRow { code: string; name: string; budget: number; spent: number; progress: number }
interface ProjRow { id: string; code: string; name: string; pm: string; customerId: string; contractValue: number; start: string; end: string; progress: number; margin: number; status: string; wbs: WbsRow[] }

const { t } = useI18n()

const { data, isLoading, refetch } = useQuery({
  queryKey: ['project', 'register'],
  queryFn: () => api.get<ProjRow[]>('project/projects'),
})

const selected = ref<ProjRow | null>(null)
function open(row: Record<string, unknown>) {
  selected.value = row as unknown as ProjRow
}

const columns: ColumnDef[] = [
  { key: 'code', label: { id: 'Kode', en: 'Code' }, type: 'text', width: '140px' },
  { key: 'name', label: { id: 'Nama Proyek', en: 'Project' }, type: 'text' },
  { key: 'pm', label: { id: 'Manajer Proyek', en: 'PM' }, type: 'text' },
  { key: 'contractValue', label: { id: 'Nilai Kontrak', en: 'Contract' }, type: 'money' },
  { key: 'progress', label: { id: 'Progres', en: 'Progress' }, type: 'percent' },
  { key: 'margin', label: { id: 'Margin', en: 'Margin' }, type: 'percent' },
  { key: 'end', label: { id: 'Selesai', en: 'End' }, type: 'date' },
]

const wbsCols: ColumnDef[] = [
  { key: 'code', label: { id: 'WBS', en: 'WBS' }, type: 'text', width: '80px' },
  { key: 'name', label: { id: 'Paket Pekerjaan', en: 'Work Package' }, type: 'text' },
  { key: 'budget', label: { id: 'Anggaran', en: 'Budget' }, type: 'money' },
  { key: 'spent', label: { id: 'Realisasi', en: 'Spent' }, type: 'money' },
  { key: 'progress', label: { id: 'Progres', en: 'Progress' }, type: 'percent' },
]

const totalContract = computed(() => (data.value ?? []).reduce((s, p) => s + p.contractValue, 0))
const avgMargin = computed(() => {
  const list = data.value ?? []
  return list.length ? (list.reduce((s, p) => s + p.margin, 0) / list.length).toFixed(1) : '—'
})
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">Registrasi Proyek & WBS</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Struktur rincian kerja — dasar anggaran, timesheet, dan penagihan termin</p>
      </div>
      <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Proyek" :value="String(data?.length ?? 0)" icon="building" />
      <KpiCard label="Total Kontrak" :value="formatIDR(totalContract)" icon="wallet" />
      <KpiCard label="Margin Rata-rata" :value="`${avgMargin}%`" icon="percent" tone="positive" />
      <KpiCard label="Paket WBS" :value="String((data ?? []).reduce((s, p) => s + p.wbs.length, 0))" icon="listChecks" />
    </div>

    <Card>
      <DataTable :columns="columns" :rows="(data ?? []) as unknown as Record<string, unknown>[]" :loading="isLoading" row-key="id" :page="1" :per-page="data?.length ?? 0" :total="data?.length ?? 0" @row-click="open">
        <template #actions="{ row }">
          <Badge :tone="row.status === 'IN_PROGRESS' ? 'info' : 'success'">{{ row.status }}</Badge>
          <Button variant="ghost" size="sm" @click.stop="open(row)">WBS</Button>
        </template>
      </DataTable>
    </Card>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>

    <Modal :open="Boolean(selected)" @close="selected = null" :title="selected?.name ?? ''" size="xl">
      <div v-if="selected" class="space-y-4">
        <div class="grid gap-3 sm:grid-cols-3">
          <div><p class="text-xs text-slate-400">Kode</p><p class="font-medium">{{ selected.code }}</p></div>
          <div><p class="text-xs text-slate-400">PM</p><p class="font-medium">{{ selected.pm }}</p></div>
          <div><p class="text-xs text-slate-400">Kontrak</p><p class="font-medium tnum">{{ formatIDR(selected.contractValue) }}</p></div>
        </div>
        <div class="flex items-center gap-3">
          <ProgressBar :value="selected.progress" />
          <span class="tnum text-sm font-semibold text-slate-600 dark:text-slate-300">{{ selected.progress }}%</span>
        </div>
        <div>
          <p class="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Struktur rincian kerja (WBS)</p>
          <DataTable :columns="wbsCols" :rows="selected.wbs as unknown as Record<string, unknown>[]" row-key="code" :page="1" :per-page="selected.wbs.length" :total="selected.wbs.length" dense />
        </div>
        <div class="flex flex-wrap gap-2">
          <RouterLink to="/project/timesheets/new"><Button variant="primary" size="sm">Timesheet Proyek Ini</Button></RouterLink>
          <RouterLink to="/project/billings/new"><Button variant="outline" size="sm">Penagihan Termin</Button></RouterLink>
        </div>
      </div>
    </Modal>
  </div>
</template>
