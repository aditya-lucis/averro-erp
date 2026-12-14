<script setup lang="ts">
/** Balance sheet — aggregated from GL trial balance (demo mode). */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import { useGlData } from '../statement-data'
import { formatIDR } from '@/utils/format'

const { t } = useI18n()
const { byType } = useGlData()

const assets = computed(() => byType.value.Aset ?? [])
const liabilities = computed(() => byType.value.Liabilitas ?? [])
const equity = computed(() => byType.value.Ekuitas ?? [])
const revenue = computed(() => (byType.value.Pendapatan ?? []).reduce((s, a) => s + a.net, 0))
const expenses = computed(() => (byType.value.Beban ?? []).reduce((s, a) => s + a.net, 0))

const totalAssets = computed(() => assets.value.reduce((s, a) => s + a.net, 0))
const totalLiab = computed(() => liabilities.value.reduce((s, a) => s + a.net, 0))
const netIncome = computed(() => revenue.value - expenses.value)
const totalEquity = computed(() => equity.value.reduce((s, a) => s + a.net, 0) + netIncome.value)
const balanced = computed(() => Math.abs(totalAssets.value - (totalLiab.value + totalEquity.value)) < 1)
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="spreadsheet" title="Neraca (Balance Sheet)" subtitle="Posisi per 31 Desember 2026 · SAK EP (demo konsolidasi)" />

    <div class="grid gap-4 lg:grid-cols-2">
      <Card title="AKTIVA" :pad="false">
        <table class="min-w-full text-sm">
          <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
            <tr v-for="a in assets" :key="a.code" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
              <td class="tnum px-4 py-2 text-slate-400">{{ a.code }}</td>
              <td class="px-4 py-2 text-slate-600 dark:text-slate-300">{{ a.name }}</td>
              <td class="tnum px-4 py-2 text-right font-medium">{{ formatIDR(a.net) }}</td>
            </tr>
          </tbody>
          <tfoot class="bg-slate-50 font-bold dark:bg-slate-950">
            <tr>
              <td class="px-4 py-2.5" colspan="2">TOTAL AKTIVA</td>
              <td class="tnum px-4 py-2.5 text-right text-primary-700 dark:text-primary-300">{{ formatIDR(totalAssets) }}</td>
            </tr>
          </tfoot>
        </table>
      </Card>

      <div class="space-y-4">
        <Card title="LIABILITAS" :pad="false">
          <table class="min-w-full text-sm">
            <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
              <tr v-for="a in liabilities" :key="a.code">
                <td class="tnum px-4 py-2 text-slate-400">{{ a.code }}</td>
                <td class="px-4 py-2 text-slate-600 dark:text-slate-300">{{ a.name }}</td>
                <td class="tnum px-4 py-2 text-right font-medium">{{ formatIDR(a.net) }}</td>
              </tr>
            </tbody>
            <tfoot class="bg-slate-50 font-bold dark:bg-slate-950">
              <tr>
                <td class="px-4 py-2.5" colspan="2">TOTAL LIABILITAS</td>
                <td class="tnum px-4 py-2.5 text-right">{{ formatIDR(totalLiab) }}</td>
              </tr>
            </tfoot>
          </table>
        </Card>

        <Card title="EKUITAS" :pad="false">
          <table class="min-w-full text-sm">
            <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
              <tr v-for="a in equity" :key="a.code">
                <td class="tnum px-4 py-2 text-slate-400">{{ a.code }}</td>
                <td class="px-4 py-2 text-slate-600 dark:text-slate-300">{{ a.name }}</td>
                <td class="tnum px-4 py-2 text-right font-medium">{{ formatIDR(a.net) }}</td>
              </tr>
              <tr>
                <td class="px-4 py-2 text-slate-400"></td>
                <td class="px-4 py-2 text-slate-600 dark:text-slate-300">Laba (Rugi) Berjalan</td>
                <td class="tnum px-4 py-2 text-right font-medium">{{ formatIDR(netIncome) }}</td>
              </tr>
            </tbody>
            <tfoot class="bg-slate-50 font-bold dark:bg-slate-950">
              <tr>
                <td class="px-4 py-2.5" colspan="2">TOTAL EKUITAS</td>
                <td class="tnum px-4 py-2.5 text-right">{{ formatIDR(totalEquity) }}</td>
              </tr>
            </tfoot>
          </table>
        </Card>

        <p :class="['rounded-xl px-4 py-3 text-sm font-medium', balanced ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300']">
          Aktiva {{ formatIDR(totalAssets) }} = Liabilitas + Ekuitas {{ formatIDR(totalLiab + totalEquity) }} — {{ balanced ? 'SEIMBANG' : 'SELISIH' }}
        </p>
      </div>
    </div>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>
  </div>
</template>
