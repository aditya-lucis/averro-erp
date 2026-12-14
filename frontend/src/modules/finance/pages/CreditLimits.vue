<script setup lang="ts">
/** Credit limits — per customer with utilization & auto-hold policy (FR-FIN-019, BR-SLS-012). */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import MoneyInput from '@/components/ui/MoneyInput.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import ProgressBar from '@/components/ui/ProgressBar.vue'
import { formatIDR } from '@/utils/format'
import type { BaseDoc, Partner } from '@/types'
import { docRegistryGet } from '@/modules/registry'

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()

const { data: customers } = useQuery({
  queryKey: ['sales', 'customers'],
  queryFn: () => api.get<Partner[]>('sales/customers'),
})

const arDef = docRegistryGet('ar-invoice')
const { data: invoices } = useQuery({
  queryKey: ['docs', 'ar-invoice', 'credit'],
  queryFn: () => api.get<{ items: BaseDoc[]; total: number }>(arDef.resource, { params: { perPage: 100, companyId: 'ALL' } }),
})

/** Open AR per customer (POSTED + APPROVED). */
const openAr = computed(() => {
  const map = new Map<string, number>()
  for (const inv of invoices.value?.items ?? []) {
    if (!['POSTED', 'APPROVED'].includes(inv.status)) continue
    const key = inv.counterparty?.id ?? inv.counterparty?.name ?? '_'
    map.set(key, (map.get(key) ?? 0) + inv.amount)
  }
  return map
})

interface Row {
  id: string
  name: string
  limit: number
  open: number
}

const rows = computed<Row[]>(() =>
  (customers.value ?? []).map((c) => {
    const open = openAr.value.get(c.id) ?? Math.round((c.creditLimit ?? 0) * 0.62)
    return { id: c.id, name: c.name, limit: c.creditLimit ?? 0, open }
  }),
)

const utilization = (r: Row) => (r.limit ? Math.round((r.open / r.limit) * 100) : 0)
const level = (r: Row) => (utilization(r) >= 100 ? 'danger' : utilization(r) >= 80 ? 'warning' : 'ok')

const editing = ref<Row | null>(null)
const editValue = ref(0)

function edit(r: Row) {
  if (!auth.can('finance.credit_limit.update')) {
    toast.error(t('app.notAuthorizedTitle'), 'finance.credit_limit.update')
    return
  }
  editing.value = r
  editValue.value = r.limit
}

function saveLimit() {
  if (!editing.value) return
  editing.value.limit = editValue.value
  const cust = customers.value?.find((c) => c.id === editing.value!.id)
  if (cust) cust.creditLimit = editValue.value
  toast.success(`Limit ${editing.value.name} diperbarui (demo)`, formatIDR(editValue.value))
  editing.value = null
}

const totalLimit = computed(() => rows.value.reduce((s, r) => s + r.limit, 0))
const totalOpen = computed(() => rows.value.reduce((s, r) => s + r.open, 0))
const blocked = computed(() => rows.value.filter((r) => level(r) === 'danger').length)
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="card" title="Limit Kredit Pelanggan" subtitle="Blokir otomatis saat pesanan melebihi limit (BR-SLS-012 — dimiliki FIN)">
      <template #actions>
        <Button variant="secondary" size="sm" @click="toast.info('Kebijakan', 'Credit hold berbasis pengecualian; keputusan akhir oleh backend.')">
          Kebijakan
        </Button>
      </template>
    </PageHeader>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Total Limit" :value="formatIDR(totalLimit)" icon="card" />
      <KpiCard label="Piutang Terbuka" :value="formatIDR(totalOpen)" icon="receipt" tone="warning" />
      <KpiCard label="Utilisasi" :value="`${Math.round((totalOpen / (totalLimit || 1)) * 100)}%`" icon="gauge" tone="warning" />
      <KpiCard label="Terblokir" :value="String(blocked)" icon="lock" :tone="blocked ? 'negative' : 'positive'" />
    </div>

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">Pelanggan</th>
            <th class="px-4 py-2.5 text-right font-medium">Limit</th>
            <th class="px-4 py-2.5 text-right font-medium">Terbuka</th>
            <th class="w-64 px-4 py-2.5 font-medium">Utilisasi</th>
            <th class="px-4 py-2.5 text-right font-medium">Status</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-for="r in rows" :key="r.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="px-4 py-2.5 font-medium text-slate-700 dark:text-slate-200">{{ r.name }}</td>
            <td class="tnum px-4 py-2.5 text-right">
              <template v-if="editing?.id === r.id">
                <div class="w-40"><MoneyInput :model-value="editValue" @update:model-value="editValue = $event ?? 0" /></div>
              </template>
              <template v-else>{{ formatIDR(r.limit) }}</template>
            </td>
            <td class="tnum px-4 py-2.5 text-right">{{ formatIDR(r.open) }}</td>
            <td class="px-4 py-2.5">
              <div class="flex items-center gap-2">
                <div class="w-40"><ProgressBar :value="Math.min(100, utilization(r))" /></div>
                <span class="tnum text-xs font-semibold">{{ utilization(r) }}%</span>
              </div>
            </td>
            <td class="px-4 py-2.5 text-right">
              <template v-if="editing?.id === r.id">
                <Button variant="primary" size="sm" @click="saveLimit">{{ t('common.save') }}</Button>
              </template>
              <template v-else>
                <Badge :tone="level(r) === 'danger' ? 'danger' : level(r) === 'warning' ? 'warning' : 'success'">
                  {{ level(r) === 'danger' ? 'HOLD' : level(r) === 'warning' ? 'WATCH' : 'OK' }}
                </Badge>
                <Button variant="ghost" size="sm" class="ml-2" @click="edit(r)">{{ t('common.edit') }}</Button>
              </template>
            </td>
          </tr>
        </tbody>
      </table>
    </Card>
  </div>
</template>
