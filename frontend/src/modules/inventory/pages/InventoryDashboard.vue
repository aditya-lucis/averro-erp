<script setup lang="ts">
/** Inventory dashboard — stock value, movements, category mix. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import KpiCard from '@/components/ui/KpiCard.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import BarChart from '@/components/charts/BarChart.vue'
import DoughnutChart from '@/components/charts/DoughnutChart.vue'
import { formatIDR, formatMonthShort } from '@/utils/format'
import { useAuthStore } from '@/stores/auth'

const { t, locale } = useI18n()
const auth = useAuthStore()

interface InvDash {
  kpis: { stockValue: number; itemCount: number; warehouseCount: number; lowStock: number }
  categoryValues: { name: string; value: number }[]
  movementSeries: { period: string; value: number }[]
}

const { data, isLoading, refetch } = useQuery({
  queryKey: ['dashboard', 'inventory'],
  queryFn: () => api.get<InvDash>('inventory/dashboard'),
})

const months = computed(() => (data.value?.movementSeries ?? []).map((r) => formatMonthShort(r.period, locale.value as 'id' | 'en')))
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">{{ t('nav.inventory') }}</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Valuasi FIFO & rata-rata tertimbang · lot/serial · {{ auth.company?.name }}</p>
      </div>
      <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Nilai Persediaan" :value="formatIDR(data?.kpis.stockValue ?? 0)" icon="inventory" />
      <KpiCard label="Item Aktif" :value="String(data?.kpis.itemCount ?? 0)" icon="package" tone="positive" />
      <KpiCard label="Gudang" :value="String(data?.kpis.warehouseCount ?? 0)" icon="building" />
      <KpiCard label="Di Bawah Titik Pesan" :value="String(data?.kpis.lowStock ?? 0)" icon="warning" tone="warning" hint="Perlu reorder" />
    </div>

    <div class="grid gap-5 xl:grid-cols-3">
      <Card title="Pergerakan Stok — 6 Bulan (Qty Transaksi)" class="xl:col-span-2">
        <BarChart v-if="data" :labels="months" :datasets="[{ label: 'Pergerakan', data: data.movementSeries.map((s) => s.value) }]" :height="250" />
        <div v-else class="h-60 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
      </Card>
      <Card title="Nilai per Kategori">
        <DoughnutChart v-if="data" :items="data.categoryValues" :height="250" />
      </Card>
    </div>

    <div class="grid gap-4 md:grid-cols-3">
      <Card title="Kontrol Persediaan">
        <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
          <li>• Valuasi per item: FIFO atau rata-rata tertimbang (WAC)</li>
          <li>• Lot & nomor seri dilacak per gerbong (bin)</li>
          <li>• Titik pesan (reorder point) memicu permintaan pembelian</li>
          <li>• Stock opname berkala dengan rekonsiliasi otomatis</li>
        </ul>
      </Card>
      <Card title="Poin Integrasi">
        <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
          <li>• prc.goods_receipt.approved → INV (stok masuk + GR/IR)</li>
          <li>• inv.goods_issue.posted → FIN (WIP produksi)</li>
          <li>• sls.delivery_order.posted → INV (stok keluar + HPP)</li>
          <li>• inv.stock_below_reorder → PRC (usulan permintaan)</li>
        </ul>
      </Card>
      <Card title="Aksi Cepat">
        <div class="flex flex-col gap-2">
          <RouterLink to="/inventory/transfers/new"><Button variant="outline" size="sm" block>Transfer Gudang</Button></RouterLink>
          <RouterLink to="/inventory/stock-opnames/new"><Button variant="outline" size="sm" block>Stock Opname</Button></RouterLink>
          <RouterLink to="/inventory/stock-ledger"><Button variant="outline" size="sm" block>Kartu Stok</Button></RouterLink>
        </div>
      </Card>
    </div>
    <p v-if="isLoading" class="text-xs text-slate-400">{{ t('common.loading') }}</p>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>
  </div>
</template>
