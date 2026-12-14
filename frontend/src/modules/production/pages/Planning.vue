<script setup lang="ts">
/**
 * MRP Planning — demand-driven suggestions computed from stock vs reorder
 * point and open work orders; suggestions link straight to a requisition.
 * (Frontend presents the suggestion; the authoritative MRP run is backend's.)
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import { useResource } from '@/composables/useResource'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import DataTable from '@/components/data/DataTable.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import { formatIDR, formatQty } from '@/utils/format'
import type { ColumnDef, Item } from '@/types'

const { t } = useI18n()

const itemsQ = useQuery({ queryKey: ['master', 'items'], queryFn: () => api.get<Item[]>('inventory/items') })
const { data: woPage } = useResource<Record<string, unknown>>(['work-order', 'mrp'], 'production/work-orders', { perPage: 100, companyId: 'ALL' })

const stockOf = (i: Item) => Object.values(i.stock ?? {}).reduce((a, b) => a + b, 0)

const items = computed(() => itemsQ.data.value ?? [])
const wos = computed(() => (((woPage.value as { items?: Record<string, unknown>[] } | undefined)?.items ?? []) as Record<string, unknown>[]).filter((w) => ['APPROVED', 'IN_PROGRESS'].includes(String(w.status))))

/* Reserved material qty from open MO lines */
const reserved = computed(() => {
  const map = new Map<string, number>()
  for (const wo of wos.value) {
    for (const l of (wo.lines ?? []) as Record<string, unknown>[]) {
      const code = String(l.itemCode)
      map.set(code, (map.get(code) ?? 0) + Number(l.qty ?? 0))
    }
  }
  return map
})

interface Suggestion { code: string; name: string; category: string; uom: string; stock: number; reserved: number; reorderPoint: number; suggestedQty: number; cost: number; urgency: 'TINGGI' | 'SEDANG' }

const suggestions = computed<Suggestion[]>(() => {
  const out: Suggestion[] = []
  for (const it of items.value) {
    if (!Object.keys(it.stock ?? {}).length) continue // services etc.
    const stock = stockOf(it)
    const res = reserved.value.get(it.code) ?? 0
    const available = stock - res
    const gap = it.reorderPoint - available
    if (gap > 0) {
      out.push({
        code: it.code, name: it.name, category: it.category, uom: it.uom,
        stock, reserved: res, reorderPoint: it.reorderPoint,
        suggestedQty: gap + Math.round(it.reorderPoint * 0.25),
        cost: (gap + Math.round(it.reorderPoint * 0.25)) * it.cost,
        urgency: available <= 0 ? 'TINGGI' : 'SEDANG',
      })
    }
  }
  return out.sort((a, b) => b.suggestedQty - a.suggestedQty)
})

const columns: ColumnDef[] = [
  { key: 'code', label: { id: 'Kode', en: 'Code' }, type: 'text', width: '100px' },
  { key: 'name', label: { id: 'Item', en: 'Item' }, type: 'text' },
  { key: 'category', label: { id: 'Kategori', en: 'Category' }, type: 'text' },
  { key: 'stock', label: { id: 'Stok', en: 'Stock' }, type: 'qty' },
  { key: 'reserved', label: { id: 'Terdiam MO', en: 'MO Reserved' }, type: 'qty' },
  { key: 'reorderPoint', label: { id: 'Titik Pesan', en: 'Reorder' }, type: 'qty' },
  { key: 'suggestedQty', label: { id: 'Saran Beli', en: 'Suggested Buy' }, type: 'qty' },
  { key: 'cost', label: { id: 'Nilai', en: 'Value' }, type: 'money' },
]

const totalValue = computed(() => suggestions.value.reduce((s, x) => s + x.cost, 0))
const highCount = computed(() => suggestions.value.filter((s) => s.urgency === 'TINGGI').length)
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">MRP Planning</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Kebutuhan bersih: (titik pesan + terdiam MO) − stok tersedia · usulan permintaan pembelian</p>
      </div>
      <div class="flex items-center gap-2">
        <Button variant="secondary" size="sm" @click="itemsQ.refetch()">{{ t('common.refresh') }}</Button>
        <RouterLink to="/procurement/requisitions/new"><Button variant="primary" size="sm">Buat Permintaan Pembelian</Button></RouterLink>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Usulan Item" :value="String(suggestions.length)" icon="bulb" />
      <KpiCard label="Nilai Usulan" :value="formatIDR(totalValue)" icon="wallet" />
      <KpiCard label="Urgensi Tinggi" :value="String(highCount)" icon="warning" tone="negative" hint="Stok tersedia negatif" />
      <KpiCard label="MO Terbuka Dianalisis" :value="String(wos.length)" icon="factory" tone="positive" />
    </div>

    <Card title="Saran MRP (kekurangan bersih)">
      <DataTable :columns="columns" :rows="suggestions as unknown as Record<string, unknown>[]" :loading="itemsQ.isLoading.value" row-key="code" :page="1" :per-page="suggestions.length" :total="suggestions.length" dense>
        <template #actions="{ row }">
          <Badge :tone="row.urgency === 'TINGGI' ? 'danger' : 'warning'">{{ row.urgency }}</Badge>
        </template>
      </DataTable>
      <div class="mt-3 flex flex-wrap gap-6 text-sm text-slate-500 dark:text-slate-400">
        <p>Stok snapshot total: {{ formatQty(suggestions.reduce((s, x) => s + x.stock, 0)) }} unit.</p>
        <p>Eksplosion MRP berbasis BOM level-1 tampil di backend (lama-ke-lama).</p>
      </div>
    </Card>

    <Card title="Cara Kerisau Dihitung">
      <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
        <li>• Terdiam: material pada baris MO berstatus Disetujui/Berjalan.</li>
        <li>• Tersedia = stok − terdiam; bila di bawah titik pesan muncul usulan.</li>
        <li>• Kuantitas usulan = kekurangan + 25% titik pesan (kebijakan lot sederhana [ASUMSI]).</li>
        <li>• Usulan hanyalah saran — persetujuan tetap melalui alur PR → PO.</li>
      </ul>
    </Card>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>
  </div>
</template>
