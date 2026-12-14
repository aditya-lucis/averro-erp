<script setup lang="ts">
/** BOM master — versioned bills of materials with components & operations. */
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
import { formatIDR } from '@/utils/format'
import type { ColumnDef } from '@/types'

interface BomLine { itemCode: string; itemName: string; qty: number; uom: string; scrapPct: number; cost: number }
interface Bom { id: string; code: string; product: string; version: number; status: 'DRAFT' | 'APPROVED' | 'RETIRED'; effectiveFrom: string; lines: BomLine[]; routing: { seq: number; workCenter: string; setupMin: number; runMinPerUnit: number }[] }

const { t } = useI18n()

const { data, isLoading, refetch } = useQuery({
  queryKey: ['production', 'boms'],
  queryFn: () => api.get<Bom[]>('production/boms'),
})

const selected = ref<Bom | null>(null)
function open(row: Record<string, unknown>) {
  selected.value = row as unknown as Bom
}

const columns: ColumnDef[] = [
  { key: 'code', label: { id: 'Kode BOM', en: 'BOM Code' }, type: 'text' },
  { key: 'product', label: { id: 'Produk', en: 'Product' }, type: 'text' },
  { key: 'version', label: { id: 'Versi', en: 'Version' }, type: 'number', align: 'center' },
  { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'text' },
  { key: 'effectiveFrom', label: { id: 'Efektif', en: 'Effective' }, type: 'date' },
  { key: 'componentCount', label: { id: 'Komponen', en: 'Components' }, type: 'number' },
  { key: 'rollupCost', label: { id: 'Biaya Bahan', en: 'Material Cost' }, type: 'money' },
]

const rows = computed(() =>
  (data.value ?? []).map((b) => ({
    ...b,
    componentCount: b.lines.length,
    rollupCost: b.lines.reduce((s, l) => s + l.qty * l.cost, 0),
  })),
)

const approvedCount = computed(() => (data.value ?? []).filter((b) => b.status === 'APPROVED').length)
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">BOM (Bill of Materials)</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">BOM berdasarkan versi — versi aktif dikunci saat MO dirilis</p>
      </div>
      <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="BOM Terdaftar" :value="String(data?.length ?? 0)" icon="listChecks" />
      <KpiCard label="Versi Disetujui" :value="String(approvedCount)" icon="clipboardCheck" tone="positive" />
      <KpiCard label="Produk Unik" :value="String(new Set((data ?? []).map((b) => b.product)).size)" icon="package" />
      <KpiCard label="Pensiun (Retired)" :value="String((data ?? []).filter((b) => b.status === 'RETIRED').length)" icon="history" tone="warning" />
    </div>

    <Card>
      <DataTable :columns="columns" :rows="rows as unknown as Record<string, unknown>[]" :loading="isLoading" row-key="id" :page="1" :per-page="rows.length" :total="rows.length" @row-click="open">
        <template #actions="{ row }">
          <Badge :tone="row.status === 'APPROVED' ? 'success' : row.status === 'DRAFT' ? 'warning' : 'default'">{{ row.status }}</Badge>
          <Button variant="ghost" size="sm" @click.stop="open(row)">Detail</Button>
        </template>
      </DataTable>
    </Card>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>

    <Modal :open="Boolean(selected)" @close="selected = null" :title="`${selected?.code} v${selected?.version}`" size="xl">
      <div v-if="selected" class="space-y-4">
        <div class="grid gap-3 sm:grid-cols-3">
          <div><p class="text-xs text-slate-400">Produk</p><p class="font-medium">{{ selected.product }}</p></div>
          <div><p class="text-xs text-slate-400">Efektif</p><p class="font-medium">{{ selected.effectiveFrom }}</p></div>
          <div><p class="text-xs text-slate-400">Status</p><p class="font-medium">{{ selected.status }}</p></div>
        </div>
        <div>
          <p class="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Komponen bahan</p>
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-slate-200 text-left text-xs text-slate-400 dark:border-slate-700">
                <th class="py-1.5">Kode</th><th class="py-1.5">Komponen</th><th class="py-1.5 text-right">Qty</th><th class="py-1.5 text-right">Scrap</th><th class="py-1.5 text-right">Biaya</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="l in selected.lines" :key="l.itemCode" class="border-b border-slate-100 dark:border-slate-800">
                <td class="py-1.5 font-medium">{{ l.itemCode }}</td>
                <td class="py-1.5">{{ l.itemName }}</td>
                <td class="py-1.5 text-right tnum">{{ l.qty }} {{ l.uom }}</td>
                <td class="py-1.5 text-right tnum">{{ (l.scrapPct * 100).toFixed(0) }}%</td>
                <td class="py-1.5 text-right tnum">{{ formatIDR(l.qty * l.cost) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div>
          <p class="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Routing (urutan operasi)</p>
          <ol class="space-y-1 text-sm text-slate-500 dark:text-slate-400">
            <li v-for="r in selected.routing" :key="r.seq">
              {{ r.seq }}. {{ r.workCenter }} — setup {{ r.setupMin }} mnt · {{ r.runMinPerUnit }} mnt/unit
            </li>
          </ol>
        </div>
        <div class="flex flex-wrap gap-2">
          <RouterLink to="/production/work-orders/new"><Button variant="primary" size="sm">Buat MO dari BOM Ini</Button></RouterLink>
        </div>
      </div>
    </Modal>

  </div>
</template>
