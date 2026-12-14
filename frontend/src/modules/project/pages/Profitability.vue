<script setup lang="ts">
/** Project profitability — earned value snapshot per project. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import { useResource } from '@/composables/useResource'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import DataTable from '@/components/data/DataTable.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import Badge from '@/components/ui/Badge.vue'
import { formatIDR } from '@/utils/format'
import type { ColumnDef } from '@/types'

const { t } = useI18n()

interface ProjRow { id: string; code: string; name: string; contractValue: number; progress: number; margin: number }

const projQ = useQuery({ queryKey: ['project', 'register'], queryFn: () => api.get<ProjRow[]>('project/projects') })
const { data: expPage } = useResource<Record<string, unknown>>(['project-expense', 'profit'], 'project/expenses', { perPage: 100, companyId: 'ALL' })
const { data: billPage } = useResource<Record<string, unknown>>(['project-billing', 'profit'], 'project/billings', { perPage: 100, companyId: 'ALL' })

const projects = computed(() => projQ.data.value ?? [])

const expenses = computed(() => (((expPage.value as { items?: Record<string, unknown>[] } | undefined)?.items ?? []) as Record<string, unknown>[]).filter((e) => ['APPROVED', 'POSTED'].includes(String(e.status))))
const billings = computed(() => (((billPage.value as { items?: Record<string, unknown>[] } | undefined)?.items ?? []) as Record<string, unknown>[]).filter((b) => ['POSTED'].includes(String(b.status))))

const projectName = (meta: unknown) => String((meta as Record<string, unknown> | undefined)?.project ?? '')

const rows = computed(() =>
  projects.value.map((p) => {
    const spent = expenses.value.filter((e) => projectName(e.meta) === p.name).reduce((s, e) => s + Number(e.amount ?? 0), 0)
    const billed = billings.value.filter((b) => projectName(b.meta) === p.name).reduce((s, b) => s + Number(b.amount ?? 0), 0)
    const earned = Math.round((p.contractValue * p.progress) / 100)
    return {
      code: p.code,
      name: p.name,
      contractValue: p.contractValue,
      progress: p.progress,
      earned,
      spent,
      billed,
      marginPct: earned ? Math.round(((earned - spent) / earned) * 1000) / 10 : 0,
      cpi: spent ? (earned / spent).toFixed(2) : '—',
    }
  }),
)

const columns: ColumnDef[] = [
  { key: 'code', label: { id: 'Kode', en: 'Code' }, type: 'text', width: '140px' },
  { key: 'name', label: { id: 'Proyek', en: 'Project' }, type: 'text' },
  { key: 'contractValue', label: { id: 'Kontrak', en: 'Contract' }, type: 'money' },
  { key: 'progress', label: { id: 'Progres', en: 'Progress' }, type: 'percent' },
  { key: 'earned', label: { id: 'Pendapatan (POC)', en: 'Earned (POC)' }, type: 'money' },
  { key: 'spent', label: { id: 'Biaya Real', en: 'Cost Incurred' }, type: 'money' },
  { key: 'billed', label: { id: 'Ditagih', en: 'Billed' }, type: 'money' },
  { key: 'marginPct', label: { id: 'Margin', en: 'Margin' }, type: 'percent' },
  { key: 'cpi', label: { id: 'CPI', en: 'CPI' }, type: 'text' },
]

const totalEarned = computed(() => rows.value.reduce((s, r) => s + r.earned, 0))
const totalSpent = computed(() => rows.value.reduce((s, r) => s + r.spent, 0))
const totalBilled = computed(() => rows.value.reduce((s, r) => s + r.billed, 0))
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">Profitabilitas Proyek</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Pendapatan berbasis persentase penyelesaian (POC) vs biaya terjadi</p>
      </div>
      <Button variant="secondary" size="sm" @click="projQ.refetch()">{{ t('common.refresh') }}</Button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Pendapatan POC" :value="formatIDR(totalEarned)" icon="wallet" tone="positive" />
      <KpiCard label="Biaya Terjadi" :value="formatIDR(totalSpent)" icon="receipt" tone="warning" />
      <KpiCard label="Sudah Ditagih" :value="formatIDR(totalBilled)" icon="banknote" />
      <KpiCard label="Margin Gabungan" :value="`${totalEarned ? (((totalEarned - totalSpent) / totalEarned) * 100).toFixed(1) : 0}%`" icon="percent" />
    </div>

    <Card>
      <DataTable :columns="columns" :rows="rows as unknown as Record<string, unknown>[]" :loading="projQ.isLoading.value" row-key="code" :page="1" :per-page="rows.length" :total="rows.length" dense>
        <template #actions="{ row }">
          <Badge :tone="Number(row.marginPct) >= 10 ? 'success' : Number(row.marginPct) >= 0 ? 'warning' : 'danger'">{{ row.marginPct }}%</Badge>
        </template>
      </DataTable>
    </Card>

    <Card title="Cara Membaca">
      <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
        <li>• Pendapatan POC = nilai kontrak × progres fisik.</li>
        <li>• CPI (Cost Performance Index) = pendapatan ÷ biaya; di bawah 1,0 berarti biaya melampaui nilai.</li>
        <li>• Ditagih di bawah pendapatan berarti termin tertinggal — kandidat penagihan berikutnya.</li>
        <li>• Biaya diambil dari dokumen biaya proyek yang disetujui/diposting.</li>
      </ul>
    </Card>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>
  </div>
</template>
