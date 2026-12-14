<script setup lang="ts">
/** Trial balance from posted journals — must balance to Rp 0 (BR-FIN-004). */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import { useGlData } from '../statement-data'
import { formatIDR } from '@/utils/format'

const { t, locale } = useI18n()
const { aggregates, totals, journalsQ } = useGlData()

const rows = computed(() =>
  [...aggregates.value.values()].filter((a) => a.debit > 0 || a.credit > 0).sort((a, b) => a.code.localeCompare(b.code)),
)

const balanced = computed(() => totals.value.debit === totals.value.credit)

function exportCsv() {
  const csv = ['Kode;Nama;Tipe;Debit;Kredit;Saldo Akhir']
    .concat(rows.value.map((r) => `${r.code};${r.name};${r.type};${r.debit};${r.credit};${r.net}`))
    .join('\n')
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'trial-balance.csv'
  a.click()
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="spreadsheet" title="Neraca Saldo (Trial Balance)" :subtitle="`Desember 2026 · ${rows.length} akun bergerak`">
      <template #actions>
        <Button variant="secondary" size="sm" @click="exportCsv">CSV</Button>
        <Button variant="secondary" size="sm" @click="journalsQ.refetch()">{{ t('common.refresh') }}</Button>
      </template>
    </PageHeader>

    <div class="grid grid-cols-3 gap-3">
      <KpiCard label="Total Debit" :value="formatIDR(totals.debit)" icon="arrowDownRight" />
      <KpiCard label="Total Kredit" :value="formatIDR(totals.credit)" icon="arrowUpRight" />
      <KpiCard label="Balance" :value="formatIDR(totals.debit - totals.credit)" :tone="balanced ? 'positive' : 'negative'" icon="scale" :hint="balanced ? 'Toleransi Rp 0' : 'SELISIH!'" />
    </div>

    <Card :pad="false">
      <div class="max-h-[560px] overflow-auto">
        <table class="min-w-full text-sm">
          <thead class="sticky top-0 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950 dark:text-slate-400">
            <tr>
              <th class="px-4 py-2.5 font-medium">Akun</th>
              <th class="px-4 py-2.5 font-medium">Nama</th>
              <th class="px-4 py-2.5 font-medium">Tipe</th>
              <th class="px-4 py-2.5 text-right font-medium">Debit</th>
              <th class="px-4 py-2.5 text-right font-medium">Kredit</th>
              <th class="px-4 py-2.5 text-right font-medium">Saldo Akhir</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
            <tr v-for="r in rows" :key="r.code" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
              <td class="tnum px-4 py-2 font-medium text-slate-700 dark:text-slate-200">{{ r.code }}</td>
              <td class="px-4 py-2 text-slate-600 dark:text-slate-300">{{ r.name }}</td>
              <td class="px-4 py-2 text-xs text-slate-400">{{ r.type }}</td>
              <td class="tnum px-4 py-2 text-right">{{ r.debit ? formatIDR(r.debit) : '—' }}</td>
              <td class="tnum px-4 py-2 text-right">{{ r.credit ? formatIDR(r.credit) : '—' }}</td>
              <td class="tnum px-4 py-2 text-right font-medium">{{ formatIDR(r.net) }}</td>
            </tr>
          </tbody>
          <tfoot class="sticky bottom-0 bg-slate-50 text-sm font-bold dark:bg-slate-950">
            <tr>
              <td class="px-4 py-2.5" colspan="3">TOTAL</td>
              <td class="tnum px-4 py-2.5 text-right text-emerald-700 dark:text-emerald-400">{{ formatIDR(totals.debit) }}</td>
              <td class="tnum px-4 py-2.5 text-right text-rose-700 dark:text-rose-400">{{ formatIDR(totals.credit) }}</td>
              <td class="px-4 py-2.5 text-right"><Badge :tone="balanced ? 'success' : 'danger'">{{ balanced ? 'BALANCE' : 'SELISIH' }}</Badge></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
    <p class="text-xs text-slate-400">Sumber: jurnal POSTED dari seluruh badan usaha demo ({{ locale === 'id' ? 'konsolidasi' : 'consolidated' }}).</p>
  </div>
</template>
