<script setup lang="ts">
/** Komisi Sales — dihitung dari penerimaan kas (bukan order). */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Select from '@/components/ui/Select.vue'
import Badge from '@/components/ui/Badge.vue'
import DataTable from '@/components/data/DataTable.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import { formatIDR } from '@/utils/format'
import type { ColumnDef } from '@/types'

interface Commission { id: string; period: string; salesRep: string; basis: number; rate: number; amount: number; status: 'DRAFT' | 'APPROVED' | 'PAID' }

const { t } = useI18n()

const { data, isLoading, refetch } = useQuery({
  queryKey: ['sales', 'commissions'],
  queryFn: () => api.get<Commission[]>('sales/commissions'),
})

const period = ref('')
const periods = computed(() => [...new Set((data.value ?? []).map((c) => c.period))].sort().reverse())
const filtered = computed(() => (data.value ?? []).filter((c) => !period.value || c.period === period.value))

const columns: ColumnDef[] = [
  { key: 'period', label: { id: 'Periode', en: 'Period' }, type: 'period' },
  { key: 'salesRep', label: { id: 'Sales', en: 'Rep' }, type: 'text' },
  { key: 'basis', label: { id: 'Dasar (Kas Diterima)', en: 'Basis (Cash Received)' }, type: 'money' },
  { key: 'rate', label: { id: 'Tarif', en: 'Rate' }, type: 'percent' },
  { key: 'amount', label: { id: 'Komisi', en: 'Commission' }, type: 'money' },
]

const total = computed(() => filtered.value.reduce((s, c) => s + c.amount, 0))
const totalBasis = computed(() => filtered.value.reduce((s, c) => s + c.basis, 0))
const pending = computed(() => filtered.value.filter((c) => c.status === 'DRAFT').length)
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">Komisi Sales</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Basis penerimaan kas — komisi belum terutang sebelum pelanggan membayar</p>
      </div>
      <div class="flex items-center gap-2">
        <Select v-model="period">
          <option value="">Semua periode</option>
          <option v-for="p in periods" :key="p" :value="p">{{ p }}</option>
        </Select>
        <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Total Komisi" :value="formatIDR(total)" icon="coins" />
      <KpiCard label="Basis Penerimaan" :value="formatIDR(totalBasis)" icon="banknote" tone="positive" />
      <KpiCard label="Rata-rata Tarif" :value="`${(filtered.length ? (totalBasis ? (total / totalBasis) * 100 : 0) : 0).toFixed(2)}%`" icon="percent" />
      <KpiCard label="Menunggu Persetujuan" :value="String(pending)" icon="clipboard" tone="warning" />
    </div>

    <Card>
      <DataTable :columns="columns" :rows="filtered as unknown as Record<string, unknown>[]" :loading="isLoading" row-key="id" :page="1" :per-page="filtered.length" :total="filtered.length" dense>
        <template #actions="{ row }">
          <Badge :tone="row.status === 'PAID' ? 'success' : row.status === 'APPROVED' ? 'info' : 'warning'">{{ row.status }}</Badge>
        </template>
      </DataTable>
      <p class="mt-3 text-sm text-slate-500 dark:text-slate-400">
        Perhitungan dan jurnal komisi (akrual 521 / utang komisi) dilakukan backend; halaman ini menampilkan hasil perhitungan per perwakilan.
      </p>
    </Card>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>
  </div>
</template>
