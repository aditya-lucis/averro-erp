<script setup lang="ts">
/** AI usage dashboard — token consumption & cost monitoring per tenant (AI-010). */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import BarChart from '@/components/charts/BarChart.vue'
import Badge from '@/components/ui/Badge.vue'
import { formatIDR, formatMonthShort } from '@/utils/format'

const { locale } = useI18n()

const { data, isLoading } = useQuery({
  queryKey: ['ai', 'usage'],
  queryFn: () => api.get<{ series: { period: string; tokens: number; cost: number }[]; totals: { tokens: number; cost: number; requests: number } }>('ai/usage'),
})

const months = computed(() => (data.value?.series ?? []).map((s) => formatMonthShort(s.period, locale.value as 'id' | 'en')))
</script>

<template>
  <div class="space-y-5">
    <PageHeader icon="gauge" title="Pemakaian AI — Biaya & Token" subtitle="Kuota biaya per tenant dengan alert 50/80/100% dan degradasi anggun" />

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Total Token (6 bln)" :value="(data?.totals.tokens ?? 0).toLocaleString('id-ID')" icon="cpu" />
      <KpiCard label="Total Biaya (6 bln)" :value="formatIDR(data?.totals.cost ?? 0)" icon="coins" tone="warning" />
      <KpiCard label="Permintaan" :value="(data?.totals.requests ?? 0).toLocaleString('id-ID')" icon="activity" />
      <KpiCard label="Kuota Bulanan" value="Rp 5.000.000" icon="target" :hint="(data?.totals.cost ?? 0) > 15_000_000 ? 'Melewati alert 80%' : 'Normal'" :tone="(data?.totals.cost ?? 0) > 15_000_000 ? 'negative' : 'positive'" />
    </div>

    <Card title="Konsumsi Token per Bulan">
      <BarChart v-if="data" :labels="months" :datasets="[{ label: 'Token', data: data.series.map((s) => s.tokens) }]" :money="false" :height="240" />
      <div v-else class="h-60 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
    </Card>

    <Card title="Biaya per Bulan">
      <BarChart v-if="data" :labels="months" :datasets="[{ label: 'Biaya (Rp)', data: data.series.map((s) => s.cost), color: '#cfa84b' }]" :height="240" />
    </Card>

    <Card :title="'Routing biaya (capability-based)'">
      <table class="min-w-full text-sm">
        <thead class="text-left text-xs uppercase tracking-wide text-slate-400">
          <tr>
            <th class="pb-2 font-medium">Kapabilitas</th>
            <th class="pb-2 font-medium">Model</th>
            <th class="pb-2 font-medium">Fallback</th>
            <th class="pb-2 text-right font-medium">Biaya/1K token</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 text-slate-600 dark:divide-slate-800/60 dark:text-slate-300">
          <tr><td class="py-2">Assistant</td><td>gpt-4.1-mini</td><td>claude-haiku-3.5</td><td class="text-right">Rp 6</td></tr>
          <tr><td class="py-2">Ekstraksi tagihan (OCR)</td><td>gpt-4.1</td><td>llama3.1-70b</td><td class="text-right">Rp 42</td></tr>
          <tr><td class="py-2">NLQ → BI</td><td>claude-sonnet-4</td><td>gpt-4.1</td><td class="text-right">Rp 78</td></tr>
          <tr><td class="py-2">Embedding RAG</td><td>text-embedding-3-large</td><td>—</td><td class="text-right">Rp 1</td></tr>
        </tbody>
      </table>
      <div class="mt-4 flex gap-2">
        <Badge tone="success">Alert 50%: belum tercapai bulan ini</Badge>
        <Badge tone="default">Degradasi anggun: jawaban singkat saat kuota habis</Badge>
      </div>
    </Card>
    <p v-if="isLoading" class="text-sm text-slate-400">Memuat…</p>
  </div>
</template>
