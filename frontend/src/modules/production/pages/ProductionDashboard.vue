<script setup lang="ts">
/** Production dashboard — open MOs, WIP value, scrap, output trend. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import KpiCard from '@/components/ui/KpiCard.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import BarChart from '@/components/charts/BarChart.vue'
import { formatIDR, formatMonthShort } from '@/utils/format'
import { useAuthStore } from '@/stores/auth'

const { t, locale } = useI18n()
const auth = useAuthStore()

interface ProdDash {
  kpis: { openWos: number; completedMtd: number; scrapRate: number; wipValue: number }
  outputSeries: { period: string; value: number }[]
}

const { data, isLoading, refetch } = useQuery({
  queryKey: ['dashboard', 'production'],
  queryFn: () => api.get<ProdDash>('production/dashboard'),
})

const months = computed(() => (data.value?.outputSeries ?? []).map((r) => formatMonthShort(r.period, locale.value as 'id' | 'en')))
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">{{ t('nav.production') }}</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">BOM berdasarkan versi · routing · MRP · QC · biaya produksi · {{ auth.company?.name }}</p>
      </div>
      <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="MO Terbuka" :value="String(data?.kpis.openWos ?? 0)" icon="factory" tone="warning" />
      <KpiCard label="MO Selesai (demo)" :value="String(data?.kpis.completedMtd ?? 0)" icon="clipboardCheck" tone="positive" />
      <KpiCard label="Nilai WIP" :value="formatIDR(data?.kpis.wipValue ?? 0)" icon="inventory" />
      <KpiCard label="Scrap Rate" :value="`${(data?.kpis.scrapRate ?? 0).toFixed(1)}%`" icon="warning" tone="negative" />
    </div>

    <div class="grid gap-5 xl:grid-cols-3">
      <Card title="Output Produksi — 6 Bulan (unit)" class="xl:col-span-2">
        <BarChart v-if="data" :labels="months" :datasets="[{ label: 'Unit Selesai', data: data.outputSeries.map((s) => s.value) }]" :height="250" />
        <div v-else class="h-60 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
      </Card>
      <Card title="Kontrol Produksi">
        <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
          <li>• MO hanya dapat dirilis bila BOM versi aktif ada (BR-PRD-002)</li>
          <li>• Bahan & WIP dibukukan ke 1132/1133 saat rilis/selesai</li>
          <li>• Scrap di atas 2% wajib persetujuan atasan (production.scrap.approve)</li>
          <li>• QC menahan barang jadi masuk stok bila hasil REJECT</li>
        </ul>
      </Card>
    </div>

    <div class="grid gap-4 md:grid-cols-3">
      <Card title="Poin Integrasi">
        <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
          <li>• prd.work_order.released → INV (reservasi bahan)</li>
          <li>• prd.work_order.completed → INV (stok barang jadi) + FIN (WIP)</li>
          <li>• prd.mrp.suggestion → PRC (permintaan pembelian)</li>
          <li>• prd.qc.rejected → INV (tahan rilis ke gudang)</li>
        </ul>
      </Card>
      <Card title="Aksi Cepat">
        <div class="flex flex-col gap-2">
          <RouterLink to="/production/work-orders/new"><Button variant="outline" size="sm" block>Buat Work Order</Button></RouterLink>
          <RouterLink to="/production/planning"><Button variant="outline" size="sm" block>MRP Planning</Button></RouterLink>
          <RouterLink to="/production/qc-inspections/new"><Button variant="outline" size="sm" block>Catat Inspeksi QC</Button></RouterLink>
        </div>
      </Card>
      <Card title="Biaya Produksi">
        <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
          <li>• Standar biaya: bahan (BOM) + tenaga (routing) + overhead (tarif work center)</li>
          <li>• Selisih (variance) dihitung saat MO selesai — ditampilkan di Laporan Produksi</li>
          <li>• Perhitungan biaya aktual dilakukan backend; frontend menampilkan hasil</li>
        </ul>
      </Card>
    </div>
    <p v-if="isLoading" class="text-xs text-slate-400">{{ t('common.loading') }}</p>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>
  </div>
</template>
