<script setup lang="ts">
/** BPJS configuration — official rates with caps, effective-dated. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import DataTable from '@/components/data/DataTable.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import { formatIDR } from '@/utils/format'
import type { ColumnDef, TaxCode } from '@/types'

const { t } = useI18n()

const { data, isLoading, refetch } = useQuery({
  queryKey: ['master', 'tax-codes'],
  queryFn: () => api.get<TaxCode[]>('finance/tax-codes'),
})

const bpjs = computed(() => (data.value ?? []).filter((tc) => tc.kind === 'BPJS'))

const columns: ColumnDef[] = [
  { key: 'code', label: { id: 'Kode', en: 'Code' }, type: 'text', width: '140px' },
  { key: 'name.id', label: { id: 'Program', en: 'Program' }, type: 'text' },
  { key: 'rate', label: { id: 'Tarif', en: 'Rate' }, type: 'percent' },
  { key: 'effectiveFrom', label: { id: 'Efektif', en: 'Effective' }, type: 'date' },
]

const employerRate = computed(() => bpjs.value.filter((b) => b.code.endsWith('-E') || b.code.endsWith('-KP')).reduce((s, b) => s + b.rate, 0))
const employeeRate = computed(() => bpjs.value.filter((b) => b.code.endsWith('-W')).reduce((s, b) => s + b.rate, 0))
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">Konfigurasi BPJS</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Tarif resmi dengan tanggal efektif — plafon mengikuti ketentuan berlaku</p>
      </div>
      <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Program BPJS" :value="String(bpjs.length)" icon="shield" />
      <KpiCard label="Beban Pemberi Kerja" :value="`${(employerRate * 100).toFixed(2)}%`" icon="building" tone="warning" />
      <KpiCard label="Potongan Pekerja" :value="`${(employeeRate * 100).toFixed(2)}%`" icon="user" />
      <KpiCard label="Plafon JP" :value="formatIDR(11_086_300)" icon="card" hint="Plafon resmi terkini" />
    </div>

    <Card title="Tarif BPJS (berlaku efektif)">
      <DataTable :columns="columns" :rows="bpjs as unknown as Record<string, unknown>[]" :loading="isLoading" row-key="code" :page="1" :per-page="bpjs.length" :total="bpjs.length" dense>
        <template #actions="{ row }">
          <Badge :tone="String(row.code).includes('-W') ? 'info' : 'primary'">{{ String(row.code).includes('-W') ? 'Pekerja' : 'Pemberi Kerja' }}</Badge>
        </template>
      </DataTable>
      <p class="mt-3 text-sm text-slate-500 dark:text-slate-400">
        Tarif dibaca dari konfigurasi efektif-dated — perubahan tarif resmi cukup diperbarui di data induk, bukan di kode. Jurnal: Beban BPJS (522) / Utang BPJS (2132).
      </p>
    </Card>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>
  </div>
</template>
