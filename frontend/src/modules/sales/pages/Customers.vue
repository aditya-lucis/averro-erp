<script setup lang="ts">
/** Customer master — credit limits, terms, AR snapshot per customer. */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import { useResource } from '@/composables/useResource'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import Select from '@/components/ui/Select.vue'
import Modal from '@/components/ui/Modal.vue'
import Badge from '@/components/ui/Badge.vue'
import DataTable from '@/components/data/DataTable.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import { formatIDR } from '@/utils/format'
import type { ColumnDef, Partner } from '@/types'

const { t } = useI18n()

const { data: customers, isLoading, refetch } = useQuery({
  queryKey: ['master', 'customers'],
  queryFn: () => api.get<Partner[]>('sales/customers'),
})
const { data: arPage } = useResource<Record<string, unknown>>(['ar-invoice', 'customers-page'], 'finance/customer-invoices', { perPage: 100, companyId: 'ALL' })

const q = ref('')
const city = ref('')

const cities = computed(() => [...new Set((customers.value ?? []).map((c) => c.city))].sort())

const filtered = computed(() => {
  let out = customers.value ?? []
  const needle = q.value.trim().toLowerCase()
  if (needle) out = out.filter((c) => `${c.name} ${c.code} ${c.contact} ${c.city}`.toLowerCase().includes(needle))
  if (city.value) out = out.filter((c) => c.city === city.value)
  return out
})

const columns: ColumnDef[] = [
  { key: 'code', label: { id: 'Kode', en: 'Code' }, type: 'text', width: '90px' },
  { key: 'name', label: { id: 'Nama Pelanggan', en: 'Customer' }, type: 'text' },
  { key: 'city', label: { id: 'Kota', en: 'City' }, type: 'text' },
  { key: 'contact', label: { id: 'Kontak', en: 'Contact' }, type: 'text' },
  { key: 'terms', label: { id: 'Termin', en: 'Terms' }, type: 'text' },
  { key: 'creditLimit', label: { id: 'Limit Kredit', en: 'Credit Limit' }, type: 'money' },
  { key: 'rating', label: { id: 'Rating', en: 'Rating' }, type: 'number', align: 'center' },
  { key: 'npwp', label: { id: 'NPWP', en: 'NPWP' }, type: 'text', hidden: true },
]

const arItems = computed(() => (((arPage.value as { items?: Record<string, unknown>[] } | undefined)?.items ?? []) as Record<string, unknown>[]))

const selected = ref<Partner | null>(null)
function openDetail(row: Record<string, unknown>) {
  selected.value = row as unknown as Partner
}

const selectedAr = computed(() => arItems.value.filter((r) => (r.counterparty as { name?: string } | undefined)?.name === selected.value?.name))
const selectedArTotal = computed(() => selectedAr.value.reduce((s, r) => s + Number(r.amount ?? 0), 0))

const totalLimit = computed(() => (customers.value ?? []).reduce((s, c) => s + (c.creditLimit ?? 0), 0))
const avgRating = computed(() => {
  const list = customers.value ?? []
  return list.length ? (list.reduce((s, c) => s + (c.rating ?? 0), 0) / list.length).toFixed(1) : '—'
})
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">Pelanggan (Master)</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Direktori pelanggan dengan limit kredit dan termin pembayaran</p>
      </div>
      <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Pelanggan Terdaftar" :value="String(customers?.length ?? 0)" icon="users" />
      <KpiCard label="Total Limit Kredit" :value="formatIDR(totalLimit)" icon="card" />
      <KpiCard label="Rating Rata-rata" :value="String(avgRating)" icon="star" tone="positive" />
      <KpiCard label="Faktur AR Demo" :value="String(arItems.length)" icon="receipt" hint="Semua pelanggan" />
    </div>

    <Card>
      <div class="mb-4 grid gap-3 md:grid-cols-2">
        <Input v-model="q" placeholder="Cari nama / kode / kontak…" />
        <Select v-model="city">
          <option value="">Semua kota</option>
          <option v-for="c in cities" :key="c" :value="c">{{ c }}</option>
        </Select>
      </div>
      <DataTable
        :columns="columns"
        :rows="filtered as unknown as Record<string, unknown>[]"
        :loading="isLoading"
        row-key="id"
        :page="1"
        :per-page="filtered.length"
        :total="filtered.length"
        @row-click="openDetail"
      >
        <template #actions="{ row }">
          <Button variant="ghost" size="sm" @click.stop="openDetail(row)">Detail</Button>
        </template>
      </DataTable>
    </Card>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>

    <Modal :open="Boolean(selected)" @close="selected = null" :title="selected?.name ?? ''" size="lg">
      <div v-if="selected" class="space-y-4">
        <div class="grid gap-3 sm:grid-cols-2">
          <div><p class="text-xs text-slate-400">Kode</p><p class="font-medium">{{ selected.code }}</p></div>
          <div><p class="text-xs text-slate-400">NPWP</p><p class="font-medium">{{ selected.npwp ?? '—' }}</p></div>
          <div><p class="text-xs text-slate-400">Kota</p><p class="font-medium">{{ selected.city }}</p></div>
          <div><p class="text-xs text-slate-400">Kontak</p><p class="font-medium">{{ selected.contact }}</p></div>
          <div><p class="text-xs text-slate-400">Limit Kredit</p><p class="font-medium tnum">{{ formatIDR(selected.creditLimit ?? 0) }}</p></div>
          <div><p class="text-xs text-slate-400">Termin</p><p class="font-medium">{{ selected.terms }}</p></div>
        </div>
        <div class="flex items-center gap-2">
          <Badge tone="primary">Rating ★ {{ selected.rating ?? '—' }}</Badge>
          <Badge :tone="selected.isBlacklisted ? 'danger' : 'success'">{{ selected.isBlacklisted ? 'Blacklist' : 'Aktif' }}</Badge>
        </div>
        <div>
          <p class="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Faktur AR berjalan ({{ selectedAr.length }}) — total {{ formatIDR(selectedArTotal) }}</p>
          <ul class="space-y-1 text-sm text-slate-500 dark:text-slate-400">
            <li v-for="a in selectedAr.slice(0, 5)" :key="String(a.id)">• {{ a.docNumber }} — {{ formatIDR(Number(a.amount)) }} · {{ a.status }}</li>
            <li v-if="selectedAr.length === 0">• Belum ada faktur AR pada data demo</li>
          </ul>
        </div>
        <div class="flex flex-wrap gap-2">
          <RouterLink to="/sales/sales-orders/new"><Button variant="primary" size="sm">Buat SO untuk Pelanggan Ini</Button></RouterLink>
          <RouterLink to="/finance/credit-limits"><Button variant="outline" size="sm">Kelola Limit Kredit</Button></RouterLink>
        </div>
      </div>
    </Modal>
  </div>
</template>
