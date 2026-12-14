<script setup lang="ts">
/** Procurement dashboard — P2P KPIs, PO trends, top vendors. */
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

interface ProcDash {
  kpis: { openPos: number; poValue: number; pendingReqs: number; vendorCount: number }
  poSeries: { period: string; value: number }[]
  topVendors: { name: string; value: number }[]
}

const { data, isLoading, refetch } = useQuery({
  queryKey: ['dashboard', 'procurement'],
  queryFn: () => api.get<ProcDash>('procurement/dashboard'),
})

const months = computed(() => (data.value?.poSeries ?? []).map((r) => formatMonthShort(r.period, locale.value as 'id' | 'en')))
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">{{ t('nav.procurement') }}</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Procure-to-Pay — dari permintaan hingga pembayaran · {{ auth.company?.name }}</p>
      </div>
      <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="PO Terbuka" :value="String(data?.kpis.openPos ?? 0)" icon="package" tone="warning" />
      <KpiCard label="Nilai PO Berjalan" :value="formatIDR(data?.kpis.poValue ?? 0)" icon="wallet" />
      <KpiCard label="Permintaan Menunggu" :value="String(data?.kpis.pendingReqs ?? 0)" icon="clipboard" tone="warning" hint="Menunggu persetujuan" />
      <KpiCard label="Pemasok Aktif" :value="String(data?.kpis.vendorCount ?? 0)" icon="building" tone="positive" />
    </div>

    <div class="grid gap-5 xl:grid-cols-3">
      <Card title="Nilai PO — 6 Bulan" class="xl:col-span-2">
        <BarChart v-if="data" :labels="months" :datasets="[{ label: 'Nilai PO', data: data.poSeries.map((s) => s.value) }]" :height="250" />
        <div v-else class="h-60 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
      </Card>
      <Card title="Top Pemasok (nilai PO)">
        <DoughnutChart v-if="data" :items="data.topVendors" :height="250" />
      </Card>
    </div>

    <div class="grid gap-4 md:grid-cols-3">
      <Card title="Kontrol P2P">
        <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
          <li>• Three-way matching sebelum hutang dicatat (BR-FIN-001)</li>
          <li>• Toleransi 2% / Rp 500.000 per baris [ASUMSI]</li>
          <li>• SoD: pemesan ≠ penerima ≠ pembayar tunggal</li>
          <li>• Cek anggaran otomatis pada PR (BR-PRC-001)</li>
        </ul>
      </Card>
      <Card title="Poin Integrasi">
        <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
          <li>• prc.purchase_order.approved → INV (reservasi stok)</li>
          <li>• inv.goods_receipt.completed → FIN (peristiwa #5 GR/IR)</li>
          <li>• fin.ap_invoice.matched → FIN (clearing dua tahap)</li>
          <li>• prc.vendor.blacklisted → SLS (blokir)</li>
        </ul>
      </Card>
      <Card title="Aksi Cepat">
        <div class="flex flex-col gap-2">
          <RouterLink to="/procurement/requisitions/new"><Button variant="outline" size="sm" block>Buat Permintaan Pembelian</Button></RouterLink>
          <RouterLink to="/procurement/purchase-orders/new"><Button variant="outline" size="sm" block>Buat PO</Button></RouterLink>
          <RouterLink to="/procurement/matching"><Button variant="outline" size="sm" block>Matching 3-Arah</Button></RouterLink>
        </div>
      </Card>
    </div>
    <p v-if="isLoading" class="text-xs text-slate-400">{{ t('common.loading') }}</p>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>
  </div>
</template>
