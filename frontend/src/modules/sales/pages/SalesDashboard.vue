<script setup lang="ts">
/** Sales dashboard — O2C KPIs, order trend, top customers. */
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

interface SalesDash {
  kpis: { openOrders: number; orderValue: number; pipelineValue: number; customerCount: number }
  orderSeries: { period: string; value: number }[]
  topCustomers: { name: string; value: number }[]
}

const { data, isLoading, refetch } = useQuery({
  queryKey: ['dashboard', 'sales'],
  queryFn: () => api.get<SalesDash>('sales/dashboard'),
})

const months = computed(() => (data.value?.orderSeries ?? []).map((r) => formatMonthShort(r.period, locale.value as 'id' | 'en')))
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">{{ t('nav.sales') }}</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Order-to-Cash: penawaran → SO → kirim → faktur · {{ auth.company?.name }}</p>
      </div>
      <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="SO Terbuka" :value="String(data?.kpis.openOrders ?? 0)" icon="package" tone="warning" />
      <KpiCard label="Nilai Order Berjalan" :value="formatIDR(data?.kpis.orderValue ?? 0)" icon="wallet" />
      <KpiCard label="Nilai Pipeline" :value="formatIDR(data?.kpis.pipelineValue ?? 0)" icon="bulb" hint="Penawaran aktif" />
      <KpiCard label="Pelanggan Aktif" :value="String(data?.kpis.customerCount ?? 0)" icon="users" tone="positive" />
    </div>

    <div class="grid gap-5 xl:grid-cols-3">
      <Card title="Nilai Sales Order — 6 Bulan" class="xl:col-span-2">
        <BarChart v-if="data" :labels="months" :datasets="[{ label: 'Nilai SO', data: data.orderSeries.map((s) => s.value) }]" :height="250" />
        <div v-else class="h-60 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
      </Card>
      <Card title="Top Pelanggan (nilai SO)">
        <DoughnutChart v-if="data" :items="data.topCustomers" :height="250" />
      </Card>
    </div>

    <div class="grid gap-4 md:grid-cols-3">
      <Card title="Kontrol O2C">
        <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
          <li>• Cek limit kredit sebelum SO disetujui (BR-SLS-002)</li>
          <li>• Blokir penjualan ke pelanggan ter-blacklist vendor</li>
          <li>• Faktur penjualan hanya dari SO/DO yang sah</li>
          <li>• Komisi dihitung dari pembayaran diterima (bukan order)</li>
        </ul>
      </Card>
      <Card title="Poin Integrasi">
        <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
          <li>• sls.sales_order.approved → INV (reservasi stok)</li>
          <li>• sls.delivery_order.posted → FIN (HPP 511) + INV</li>
          <li>• fin.ar_invoice.posted → FIN (Dr Piutang / Cr Pendapatan + PPN)</li>
          <li>• sls.customer.credit_blocked → SLS (tahan SO baru)</li>
        </ul>
      </Card>
      <Card title="Aksi Cepat">
        <div class="flex flex-col gap-2">
          <RouterLink to="/sales/quotations/new"><Button variant="outline" size="sm" block>Buat Penawaran</Button></RouterLink>
          <RouterLink to="/sales/sales-orders/new"><Button variant="outline" size="sm" block>Buat Sales Order</Button></RouterLink>
          <RouterLink to="/sales/pipeline"><Button variant="outline" size="sm" block>Pipeline CRM</Button></RouterLink>
        </div>
      </Card>
    </div>
    <p v-if="isLoading" class="text-xs text-slate-400">{{ t('common.loading') }}</p>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>
  </div>
</template>
