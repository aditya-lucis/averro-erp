<script setup lang="ts">
/**
 * Tanya Data (NLQ) — natural-language questions over ERP data, answered by
 * the Wisdom Engine NLQ service. In mock mode intents are matched locally
 * against the seeded demo data; the real implementation runs server-side.
 */
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useMutation } from '@tanstack/vue-query'
import { api, isMockMode } from '@/api'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import DataTable from '@/components/data/DataTable.vue'
import BarChart from '@/components/charts/BarChart.vue'
import LineChart from '@/components/charts/LineChart.vue'
import Icon from '@/components/ui/Icon.vue'
import type { ColumnDef } from '@/types'

const { t } = useI18n()

interface NlqAnswer {
  question: string
  took: number
  headline: string
  sql: string
  columns: ColumnDef[]
  rows: Record<string, unknown>[]
  chart?: { kind: 'bar' | 'line'; labels: string[]; data: number[]; dataLabel: string }
  narrative: string
}

const question = ref('')
const answer = ref<NlqAnswer | null>(null)
const error = ref('')
const history = ref<{ question: string; headline: string }[]>([])

const suggestions = [
  'Berapa piutang per pelanggan saat ini?',
  'Tunjukkan tren penjualan 12 bulan',
  'Item stok bernilai terbesar',
  'Beban payroll per departemen',
  'Nilai stok per gudang',
  'Daftar proyek dan margin',
  'Utang ke pemasok terbuka',
]

const ask = useMutation({
  mutationFn: (q: string) => api.post<NlqAnswer>('bi/ask', { body: { question: q }, idempotency: true }),
  onSuccess: (data) => {
    const res = data as unknown as NlqAnswer
    answer.value = res
    error.value = ''
    history.value.unshift({ question: res.question, headline: res.headline })
    if (history.value.length > 8) history.value.pop()
  },
  onError: (e: { title?: string; detail?: string }) => {
    error.value = [e.title, e.detail].filter(Boolean).join(' — ')
  },
})

function submit() {
  const q = question.value.trim()
  if (!q || ask.isPending.value) return
  ask.mutate(q)
}

function askSuggested(q: string) {
  question.value = q
  ask.mutate(q)
}

const isBar = (c: NlqAnswer['chart']) => c?.kind === 'bar'
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">Tanya Data (NLQ)</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Ajukan pertanyaan bahasa alami — Wisdom Engine menyusun jawaban tabel, grafik, dan narasi</p>
      </div>
      <RouterLink to="/ai/assistant">
        <Button variant="outline" size="sm">Asisten AI</Button>
      </RouterLink>
    </div>

    <Card>
      <form class="flex flex-col gap-3 md:flex-row" @submit.prevent="submit">
        <div class="relative flex-1">
          <Icon name="bulb" :size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input v-model="question" class="pl-9" placeholder="Contoh: berapa piutang per pelanggan saat ini?" aria-label="Pertanyaan data" />
        </div>
        <Button type="submit" :disabled="!question.trim() || ask.isPending.value">
          {{ ask.isPending.value ? 'Berpikir…' : 'Tanya' }}
        </Button>
      </form>

      <div class="mt-3 flex flex-wrap gap-2">
        <button v-for="s in suggestions" :key="s" type="button"
          class="rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-600 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-primary-700 dark:hover:bg-primary-950"
          @click="askSuggested(s)">
          {{ s }}
        </button>
      </div>
      <p v-if="error" class="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950 dark:text-rose-300">{{ error }}</p>
    </Card>

    <div v-if="ask.isPending.value" class="grid gap-4 lg:grid-cols-3">
      <Card class="lg:col-span-2"><div class="h-64 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" /></Card>
      <Card><div class="h-64 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" /></Card>
    </div>

    <template v-if="answer">
      <Card :title="answer.headline">
        <div class="mb-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span class="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
            <Icon name="wisdom" :size="12" /> Wisdom Engine NLQ
          </span>
          <span>{{ answer.took.toFixed(2) }}s</span>
          <span v-if="isMockMode" class="rounded-full bg-amber-50 px-2 py-0.5 text-amber-700 dark:bg-amber-950 dark:text-amber-300">mode demo — intent lokal</span>
        </div>

        <DataTable
          :columns="answer.columns"
          :rows="answer.rows"
          :page="1"
          :per-page="answer.rows.length"
          :total="answer.rows.length"
          row-key="_idx"
        >
          <template #toolbar-left>
            <span class="text-xs text-slate-400">{{ answer.rows.length }} baris</span>
          </template>
        </DataTable>

        <div class="mt-4 rounded-lg bg-slate-50 p-3 dark:bg-slate-900">
          <p class="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Kueri terjemahan (SQL)</p>
          <pre class="overflow-x-auto text-xs leading-relaxed text-slate-600 dark:text-slate-300">{{ answer.sql }}</pre>
        </div>
      </Card>

      <div class="grid gap-5 lg:grid-cols-3">
        <Card title="Visualisasi" class="lg:col-span-2">
          <BarChart v-if="answer.chart && isBar(answer.chart)" :labels="answer.chart.labels"
            :datasets="[{ label: answer.chart.dataLabel, data: answer.chart.data }]" :height="240" />
          <LineChart v-else-if="answer.chart" :labels="answer.chart!.labels"
            :datasets="[{ label: answer.chart!.dataLabel, data: answer.chart!.data }]" :height="240" />
          <div v-else class="flex h-[240px] items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-400 dark:border-slate-700">
            Jawaban ini tidak memiliki visualisasi — data kualitatif.
          </div>
        </Card>
        <Card title="Narasi Wisdom Engine">
          <p class="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{{ answer.narrative }}</p>
          <p v-if="isMockMode" class="mt-3 text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>
        </Card>
      </div>
    </template>

    <Card v-if="history.length" title="Riwayat pertanyaan sesi ini">
      <ul class="space-y-2">
        <li v-for="(h, i) in history" :key="i" class="flex flex-col gap-0.5 border-b border-slate-100 pb-2 last:border-0 dark:border-slate-800">
          <button type="button" class="text-left text-sm font-medium text-primary-700 hover:underline dark:text-primary-300" @click="askSuggested(h.question)">
            {{ h.question }}
          </button>
          <span class="text-xs text-slate-400">{{ h.headline }}</span>
        </li>
      </ul>
    </Card>
  </div>
</template>
