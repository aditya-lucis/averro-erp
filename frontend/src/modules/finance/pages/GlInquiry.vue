<script setup lang="ts">
/** GL Inquiry — journal lines explorer with running balance per account (drill-down, FR-FIN-006). */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Input from '@/components/ui/Input.vue'
import Button from '@/components/ui/Button.vue'
import Select from '@/components/ui/Select.vue'
import Badge from '@/components/ui/Badge.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import { formatIDR, formatDate } from '@/utils/format'
import type { Account, BaseDoc } from '@/types'

const { t, locale } = useI18n()

const { data: accounts } = useQuery({
  queryKey: ['finance', 'accounts'],
  queryFn: () => api.get<Account[]>('finance/accounts'),
})
const postableAccounts = computed(() => (accounts.value ?? []).filter((a) => a.isPostable))

const account = ref('')
const dateFrom = ref('')
const dateTo = ref('')

const { data: journalsData, refetch } = useQuery({
  queryKey: ['finance', 'gl', 'all'],
  queryFn: () => api.get<{ items: BaseDoc[]; total: number }>('finance/journals', { params: { perPage: 100, companyId: 'ALL' } }),
})

interface GlRow {
  id: string
  journalId: string
  journalNo: string
  date: string
  accountCode: string
  accountName: string
  description: string
  debit: number
  credit: number
  running: number
}

const rows = computed<GlRow[]>(() => {
  const out: GlRow[] = []
  let running = 0
  const docs = (journalsData.value?.items ?? [])
    .filter((d) => d.status === 'POSTED' || d.status === 'REVERSED')
    .sort((a, b) => a.docDate.localeCompare(b.docDate))
  for (const doc of docs) {
    for (const line of (doc.lines ?? []) as Record<string, unknown>[]) {
      if (account.value && String(line.accountCode) !== account.value) continue
      const ldate = doc.docDate
      if (dateFrom.value && ldate < dateFrom.value) continue
      if (dateTo.value && ldate > dateTo.value) continue
      const debit = Number(line.debit ?? 0)
      const credit = Number(line.credit ?? 0)
      running += debit - credit
      out.push({
        id: `${doc.id}-${String(line.accountCode)}`,
        journalId: doc.id,
        journalNo: doc.docNumber,
        date: ldate,
        accountCode: String(line.accountCode),
        accountName: String(line.accountName ?? ''),
        description: String(line.description ?? doc.description ?? ''),
        debit,
        credit,
        running,
      })
    }
  }
  return out
})

const filtered = computed(() => rows.value)
const totalDebit = computed(() => rows.value.reduce((s, r) => s + r.debit, 0))
const totalCredit = computed(() => rows.value.reduce((s, r) => s + r.credit, 0))
const balanced = computed(() => totalDebit.value === totalCredit.value)

function reset() {
  account.value = ''
  dateFrom.value = ''
  dateTo.value = ''
}

const accountOptions = computed(() => [
  { value: '', label: t('common.all') + ' akun' },
  ...postableAccounts.value.map((a) => ({ value: a.code, label: `${a.code} — ${a.name.id}` })),
])
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="journal" title="Buku Besar — Inquiry" subtitle="Drill-down ke jurnal sumber (FR-FIN-006)">
      <template #actions>
        <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
      </template>
    </PageHeader>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Total Debit" :value="formatIDR(totalDebit)" icon="arrowDownRight" />
      <KpiCard label="Total Kredit" :value="formatIDR(totalCredit)" icon="arrowUpRight" />
      <KpiCard label="Selisih" :value="formatIDR(totalDebit - totalCredit)" :tone="balanced ? 'positive' : 'negative'" icon="scale" :hint="balanced ? 'Balance — toleransi Rp 0' : 'TIDAK balance'" />
      <KpiCard label="Baris GL" :value="String(filtered.length)" icon="table" />
    </div>

    <div class="flex flex-wrap items-end gap-2.5 rounded-2xl bg-white p-3 shadow-card dark:bg-slate-900 dark:ring-1 dark:ring-slate-800">
      <div class="w-64">
        <Select v-model="account" :options="accountOptions" label="Akun" />
      </div>
      <div class="w-40"><Input v-model="dateFrom" type="date" label="Dari" /></div>
      <div class="w-40"><Input v-model="dateTo" type="date" label="Sampai" /></div>
      <Button variant="ghost" size="sm" @click="reset">{{ t('common.clear') }}</Button>
    </div>

    <Card :pad="false">
      <div class="max-h-[640px] overflow-auto">
        <table class="min-w-full text-sm">
          <thead class="sticky top-0 z-10 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950 dark:text-slate-400">
            <tr>
              <th class="px-4 py-2.5 font-medium">Tanggal</th>
              <th class="px-4 py-2.5 font-medium">Jurnal</th>
              <th class="px-4 py-2.5 font-medium">Akun</th>
              <th class="px-4 py-2.5 font-medium">Keterangan</th>
              <th class="px-4 py-2.5 text-right font-medium">Debit</th>
              <th class="px-4 py-2.5 text-right font-medium">Kredit</th>
              <th class="px-4 py-2.5 text-right font-medium">Saldo Berjalan</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
            <tr v-for="r in filtered" :key="r.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
              <td class="px-4 py-2 text-slate-500 dark:text-slate-400">{{ formatDate(r.date) }}</td>
              <td class="px-4 py-2">
                <RouterLink :to="`/finance/journal-entries/${r.journalId}`" class="tnum font-medium text-primary-700 hover:underline dark:text-primary-300">
                  {{ r.journalNo }}
                </RouterLink>
              </td>
              <td class="px-4 py-2"><span class="tnum text-slate-700 dark:text-slate-300">{{ r.accountCode }}</span> <span class="text-slate-400">{{ r.accountName }}</span></td>
              <td class="max-w-xs truncate px-4 py-2 text-slate-600 dark:text-slate-300" :title="r.description">{{ r.description }}</td>
              <td class="tnum px-4 py-2 text-right font-medium text-emerald-700 dark:text-emerald-400">{{ r.debit ? formatIDR(r.debit) : '—' }}</td>
              <td class="tnum px-4 py-2 text-right font-medium text-rose-700 dark:text-rose-400">{{ r.credit ? formatIDR(r.credit) : '—' }}</td>
              <td class="tnum px-4 py-2 text-right text-slate-700 dark:text-slate-300">{{ formatIDR(r.running) }}</td>
            </tr>
          </tbody>
          <tfoot class="sticky bottom-0 bg-slate-50 text-sm font-semibold dark:bg-slate-950">
            <tr>
              <td class="px-4 py-2.5 text-xs uppercase text-slate-400" colspan="4">Total {{ filtered.length }} baris</td>
              <td class="tnum px-4 py-2.5 text-right text-emerald-700 dark:text-emerald-400">{{ formatIDR(totalDebit) }}</td>
              <td class="tnum px-4 py-2.5 text-right text-rose-700 dark:text-rose-400">{{ formatIDR(totalCredit) }}</td>
              <td class="px-4 py-2.5 text-right"><Badge :tone="balanced ? 'success' : 'danger'">{{ balanced ? 'BALANCE' : 'SELISIH ' + formatIDR(totalDebit - totalCredit) }}</Badge></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
    <p class="text-xs text-slate-400">{{ locale === 'id' ? 'Konsolidasi seluruh badan usaha (demo). Di produksi, inquiry difilter per badan usaha + periode via backend.' : 'All-company consolidation (demo). In production, inquiry is scoped by company + period via the backend.' }}</p>
  </div>
</template>
