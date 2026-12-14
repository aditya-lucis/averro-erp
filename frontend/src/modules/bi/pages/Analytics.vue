<script setup lang="ts">
/** Advanced analytics — AR aging buckets + top items by order value. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import { useResource } from '@/composables/useResource'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import DataTable from '@/components/data/DataTable.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import BarChart from '@/components/charts/BarChart.vue'
import { formatIDR } from '@/utils/format'
import type { ColumnDef } from '@/types'

const { t, locale } = useI18n()

interface BiDash { kpis: { revenueYtd: number; grossMargin: number; dso: number; fillRate: number; headcount: number; activeProjects: number } }

const biQ = useQuery({ queryKey: ['dashboard', 'bi'], queryFn: () => api.get<BiDash>('bi/dashboard') })
const { data: arPage } = useResource<Record<string, unknown>>(['ar-invoice', 'analytics'], 'finance/customer-invoices', { perPage: 100, companyId: 'ALL' })
const { data: soPage } = useResource<Record<string, unknown>>(['sales-order', 'analytics'], 'sales/sales-orders', { perPage: 100, companyId: 'ALL' })

interface ItemAgg { itemCode: string; itemName: string; qty: number; value: number }

const topItems = computed<ItemAgg[]>(() => {
  const orders = (((soPage.value as { items?: Record<string, unknown>[] } | undefined)?.items ?? []) as Record<string, unknown>[]).filter((o) => ['APPROVED', 'IN_PROGRESS', 'COMPLETED'].includes(String(o.status)))
  const map = new Map<string, ItemAgg>()
  for (const o of orders) {
    for (const l of (o.lines ?? []) as Record<string, unknown>[]) {
      const code = String(l.itemCode ?? '')
      const cur = map.get(code) ?? { itemCode: code, itemName: String(l.itemName ?? code), qty: 0, value: 0 }
      cur.qty += Number(l.qty ?? 0)
      cur.value += Number(l.total ?? l.dpp ?? 0)
      map.set(code, cur)
    }
  }
  return [...map.values()].sort((a, b) => b.value - a.value).slice(0, 10)
})

const aging = computed(() => {
  const inv = (((arPage.value as { items?: Record<string, unknown>[] } | undefined)?.items ?? []) as Record<string, unknown>[]).filter((i) => ['POSTED', 'APPROVED'].includes(String(i.status)))
  const buckets: { label: string; value: number; count: number }[] = [
    { label: '0–30', value: 0, count: 0 }, { label: '31–60', value: 0, count: 0 },
    { label: '61–90', value: 0, count: 0 }, { label: '90+', value: 0, count: 0 },
  ]
  const now = new Date()
  for (const i of inv) {
    const days = Math.max(0, Math.round((now.getTime() - new Date(String(i.docDate)).getTime()) / 86_400_000))
    const idx = days <= 30 ? 0 : days <= 60 ? 1 : days <= 90 ? 2 : 3
    buckets[idx].value += Number(i.amount ?? 0)
    buckets[idx].count += 1
  }
  return buckets
})

const agingTotal = computed(() => aging.value.reduce((s, b) => s + b.value, 0))
const overdue = computed(() => aging.value.slice(1).reduce((s, b) => s + b.value, 0))
void locale
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">Analitik Lanjutan</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Umur piutang & item terlaris — dihitung dari dokumen operasional</p>
      </div>
      <Button variant="secondary" size="sm" @click="biQ.refetch()">{{ t('common.refresh') }}</Button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Piutang Berjalan" :value="formatIDR(agingTotal)" icon="receipt" />
      <KpiCard label="Melewati 30 Hari" :value="formatIDR(overdue)" icon="timer" tone="warning" />
      <KpiCard label="DSO" :value="`${biQ.data.value?.kpis.dso ?? 0} hari`" icon="gauge" />
      <KpiCard label="Margin Kotor" :value="`${biQ.data.value?.kpis.grossMargin ?? 0}%`" icon="percent" tone="positive" />
    </div>

    <div class="grid gap-5 xl:grid-cols-2">
      <Card title="Umur Piutang (Aging AR)">
        <BarChart v-if="agingTotal" :labels="aging.map((b) => b.label)" :datasets="[{ label: 'Nilai Piutang', data: aging.map((b) => b.value) }]" :height="240" />
        <div v-else class="h-52 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
        <div class="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
          <div v-for="b in aging" :key="b.label" class="rounded-lg bg-slate-50 p-2 dark:bg-slate-800/60">
            <p class="font-semibold text-slate-700 dark:text-slate-200">{{ b.label }} hari</p>
            <p class="tnum text-slate-500 dark:text-slate-400">{{ b.count }} faktur</p>
          </div>
        </div>
      </Card>
      <Card title="Item Terlaris (nilai SO)">
        <BarChart v-if="topItems.length" :labels="topItems.map((i) => i.itemCode)" :datasets="[{ label: 'Nilai Order', data: topItems.map((i) => i.value) }]" :height="240" />
        <div v-else class="h-52 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
      </Card>
    </div>

    <Card title="Detail Item Terlaris">
      <DataTable
        :columns="[
          { key: 'itemCode', label: { id: 'Kode', en: 'Code' }, type: 'text' },
          { key: 'itemName', label: { id: 'Nama Item', en: 'Item' }, type: 'text' },
          { key: 'qty', label: { id: 'Qty Terjual', en: 'Qty Sold' }, type: 'qty' },
          { key: 'value', label: { id: 'Nilai', en: 'Value' }, type: 'money' },
        ] as ColumnDef[]"
        :rows="topItems as unknown as Record<string, unknown>[]"
        row-key="itemCode"
        :page="1"
        :per-page="topItems.length"
        :total="topItems.length"
        dense
      />
    </Card>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>
  </div>
</template>
