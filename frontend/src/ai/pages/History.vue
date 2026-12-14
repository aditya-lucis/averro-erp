<script setup lang="ts">
/** AI task history — audited runs of ai_agent (ai_agent_run). */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Badge from '@/components/ui/Badge.vue'
import Input from '@/components/ui/Input.vue'
import { formatDate, timeAgo } from '@/utils/format'

const { t, locale } = useI18n()

interface TaskRow {
  id: string
  kind: string
  prompt: string
  status: 'success' | 'failed' | 'timeout'
  latencyMs: number
  tokens: number
  actor: string
  at: string
}

const rows = ref<TaskRow[]>([
  { id: 'AIR-0001', kind: 'assistant', prompt: 'Berapa piutang jatuh tempo minggu ini?', status: 'success', latencyMs: 2_140, tokens: 306, actor: 'Hendra Wibowo', at: new Date(Date.now() - 42 * 60000).toISOString() },
  { id: 'AIR-0002', kind: 'ocr', prompt: 'INV/4471/2026 — ekstraksi faktur', status: 'success', latencyMs: 4_820, tokens: 1_240, actor: 'Andi Wijaya', at: new Date(Date.now() - 3 * 3600000).toISOString() },
  { id: 'AIR-0003', kind: 'nlq', prompt: 'Margin laba rugi kuartal ini vs kuartal lalu', status: 'success', latencyMs: 5_610, tokens: 982, actor: 'Hendra Wibowo', at: new Date(Date.now() - 6 * 3600000).toISOString() },
  { id: 'AIR-0004', kind: 'anomaly', prompt: 'Scan anomali PO mingguan', status: 'timeout', latencyMs: 30_000, tokens: 0, actor: 'system', at: new Date(Date.now() - 26 * 3600000).toISOString() },
  { id: 'AIR-0005', kind: 'brief', prompt: 'Approval brief JV-202612-0004', status: 'success', latencyMs: 3_450, tokens: 512, actor: 'Hendra Wibowo', at: new Date(Date.now() - 30 * 3600000).toISOString() },
  { id: 'AIR-0006', kind: 'forecast', prompt: 'Prakiraan permintaan FG-1001', status: 'success', latencyMs: 7_120, tokens: 1_640, actor: 'system', at: new Date(Date.now() - 52 * 3600000).toISOString() },
  { id: 'AIR-0007', kind: 'assistant', prompt: 'Daftar vendor dengan keterlambatan kirim', status: 'failed', latencyMs: 1_240, tokens: 96, actor: 'Ratna Sari', at: new Date(Date.now() - 70 * 3600000).toISOString() },
])

const search = ref('')
const filtered = computed(() => rows.value.filter((r) => !search.value || r.prompt.toLowerCase().includes(search.value.toLowerCase()) || r.id.toLowerCase().includes(search.value.toLowerCase())))

const statusTone: Record<string, 'success' | 'danger' | 'warning'> = { success: 'success', failed: 'danger', timeout: 'warning' }
const kindLabel: Record<string, string> = { assistant: 'Asisten', ocr: 'OCR Tagihan', nlq: 'NLQ → BI', anomaly: 'Anomali', brief: 'Brief Approval', forecast: 'Prakiraan' }
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="history" title="Riwayat Tugas AI" :count="rows.length" subtitle="ai_agent_run — seluruh run ter-audit dengan aktor & token" />
    <div class="max-w-sm"><Input v-model="search" :placeholder="t('table.searchPlaceholder')" /></div>

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">Run ID</th>
            <th class="px-4 py-2.5 font-medium">Jenis</th>
            <th class="px-4 py-2.5 font-medium">Prompt / Tugas</th>
            <th class="px-4 py-2.5 text-right font-medium">Latensi</th>
            <th class="px-4 py-2.5 text-right font-medium">Token</th>
            <th class="px-4 py-2.5 font-medium">Aktor</th>
            <th class="px-4 py-2.5 font-medium">Status</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-for="r in filtered" :key="r.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="tnum px-4 py-2.5 font-medium text-slate-700 dark:text-slate-200">{{ r.id }}</td>
            <td class="px-4 py-2.5"><Badge tone="primary">{{ kindLabel[r.kind] ?? r.kind }}</Badge></td>
            <td class="max-w-xs truncate px-4 py-2.5 text-slate-600 dark:text-slate-300" :title="r.prompt">{{ r.prompt }}</td>
            <td class="tnum px-4 py-2.5 text-right text-slate-500 dark:text-slate-400">{{ (r.latencyMs / 1000).toFixed(1) }}s</td>
            <td class="tnum px-4 py-2.5 text-right text-slate-500 dark:text-slate-400">{{ r.tokens.toLocaleString('id-ID') }}</td>
            <td class="px-4 py-2.5 text-slate-500 dark:text-slate-400">{{ r.actor }}</td>
            <td class="px-4 py-2.5">
              <Badge :tone="statusTone[r.status]">{{ r.status === 'success' ? 'Sukses' : r.status === 'failed' ? 'Gagal' : 'Timeout' }}</Badge>
              <span class="ml-1 text-[11px] text-slate-400">{{ timeAgo(r.at, locale as 'id' | 'en') }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </Card>
    <p class="text-xs text-slate-400">Retensi log 10 tahun (UU KUP 28/2007 Pasal 28) · aktor 'ai:agent' selalu tercatat terpisah dari aktor manusia.</p>
    <p class="hidden">{{ formatDate('2026-12-13') }}</p>
  </div>
</template>
