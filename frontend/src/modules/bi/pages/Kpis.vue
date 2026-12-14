<script setup lang="ts">
/** Company KPI register — target vs actual with owner and cadence. */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import Select from '@/components/ui/Select.vue'
import DataTable from '@/components/data/DataTable.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import ProgressBar from '@/components/ui/ProgressBar.vue'
import { formatIDR } from '@/utils/format'
import type { ColumnDef } from '@/types'

interface Kpi { id: string; name: string; dimension: 'KEUANGAN' | 'PENJUALAN' | 'OPERASIONAL' | 'SDM'; unit: string; target: number; actual: number; cadence: 'BULANAN' | 'TRIMESTRAL' | 'TAHUNAN'; owner: string }

const { t } = useI18n()

const { data, isLoading, refetch } = useQuery({
  queryKey: ['bi', 'kpis'],
  queryFn: () => api.get<Kpi[]>('bi/kpis'),
})

const dim = ref('')
const dimensions = computed(() => [...new Set((data.value ?? []).map((k) => k.dimension))])
const filtered = computed(() => (data.value ?? []).filter((k) => !dim.value || k.dimension === dim.value))

const pct = (k: Kpi) => (k.target ? Math.min(999, Math.round((k.actual / k.target) * 100)) : 0)

const columns: ColumnDef[] = [
  { key: 'name', label: { id: 'Indikator', en: 'Indicator' }, type: 'text' },
  { key: 'dimension', label: { id: 'Dimensi', en: 'Dimension' }, type: 'text' },
  { key: 'unit', label: { id: 'Satuan', en: 'Unit' }, type: 'text' },
  { key: 'target', label: { id: 'Target', en: 'Target' }, type: 'number' },
  { key: 'actual', label: { id: 'Aktual', en: 'Actual' }, type: 'number' },
  { key: 'cadence', label: { id: 'Kadensi', en: 'Cadence' }, type: 'text' },
  { key: 'owner', label: { id: 'Pemilik', en: 'Owner' }, type: 'text' },
]


const onTrack = computed(() => filtered.value.filter((k) => pct(k) >= 90).length)
const atRisk = computed(() => filtered.value.filter((k) => pct(k) >= 60 && pct(k) < 90).length)
const offTrack = computed(() => filtered.value.filter((k) => pct(k) < 60).length)
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">KPI Perusahaan</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Target vs aktual — kadensi bulanan/trimestral/tahunan</p>
      </div>
      <div class="flex items-center gap-2">
        <Select v-model="dim">
          <option value="">Semua dimensi</option>
          <option v-for="d in dimensions" :key="d" :value="d">{{ d }}</option>
        </Select>
        <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="KPI Terpantau" :value="String(filtered.length)" icon="gauge" />
      <KpiCard label="On Track (≥90%)" :value="String(onTrack)" icon="activity" tone="positive" />
      <KpiCard label="Berisiko" :value="String(atRisk)" icon="warning" tone="warning" />
      <KpiCard label="Off Track" :value="String(offTrack)" icon="alert" tone="negative" />
    </div>

    <Card>
      <DataTable :columns="columns" :rows="filtered as unknown as Record<string, unknown>[]" :loading="isLoading" row-key="id" :page="1" :per-page="filtered.length" :total="filtered.length" dense>
        <template #actions="{ row }">
          <div class="flex w-40 items-center gap-2">
            <ProgressBar :value="pct(row as unknown as Kpi)" />
            <Badge :tone="pct(row as unknown as Kpi) >= 90 ? 'success' : pct(row as unknown as Kpi) >= 60 ? 'warning' : 'danger'">{{ pct(row as unknown as Kpi) }}%</Badge>
          </div>
        </template>
      </DataTable>
      <div class="mt-3 grid gap-2 text-sm text-slate-500 dark:text-slate-400">
        <p>• Nilai target/aktual ditampilkan dalam satuan masing-masing KPI (IDR, %, hari, dll.).</p>
        <p>• Contoh penyajian: Pendapatan YTD target {{ formatIDR(20_000_000_000) }}.</p>
      </div>
    </Card>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>
  </div>
</template>
