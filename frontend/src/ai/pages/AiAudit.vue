<script setup lang="ts">
/** AI audit history — every AI action is audited with actor identity. */
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Badge from '@/components/ui/Badge.vue'
import { formatDate } from '@/utils/format'

const { locale } = useI18n()

const events = ref([
  { at: '2026-12-13T09:41:00Z', actor: 'ai:agent (wf-brief)', action: 'BRIEF_GENERATED', target: 'JV-202612-0004', detail: 'Ringkasan risiko dikirim ke approver' },
  { at: '2026-12-13T08:12:00Z', actor: 'Andi Wijaya', action: 'OCR_VERIFIED', target: 'AIR-0002', detail: 'Verifikasi manusia ekstraksi faktur INV/4471/2026' },
  { at: '2026-12-12T16:04:00Z', actor: 'Hendra Wibowo', action: 'CONFIG_PUBLISHED', target: 'ai-config v12', detail: 'Approval MFA tercatat' },
  { at: '2026-12-12T11:47:00Z', actor: 'ai:agent (nlq)', action: 'NLQ_EXECUTED', target: 'dataset:finance_summary', detail: 'SELECT terbatas, LIMIT 500, 3 baris' },
  { at: '2026-12-11T15:22:00Z', actor: 'ai:agent (anomaly)', action: 'ANOMALY_FLAGGED', target: 'PO-202612-0006', detail: 'Flag harga — tidak memodifikasi dokumen' },
  { at: '2026-12-10T10:05:00Z', actor: 'Hendra Wibowo', action: 'PROMPT_DRAFTED', target: 'nlq-semantics v2', detail: 'Draft menunggu eval regresi' },
  { at: '2026-12-09T09:18:00Z', actor: 'Ratna Sari', action: 'CHAT_MESSAGE', target: 'assistant', detail: 'Permintaan daftar vendor terlambat — gagal rute, dicatat' },
])
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="shield" title="Audit AI" subtitle="ai_agent_run + aud_change_log — hash chain per tenant, verifikasi harian (ADR-028)" />

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">Waktu (WIB)</th>
            <th class="px-4 py-2.5 font-medium">Aktor</th>
            <th class="px-4 py-2.5 font-medium">Aksi</th>
            <th class="px-4 py-2.5 font-medium">Target</th>
            <th class="px-4 py-2.5 font-medium">Detail</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-for="e in events" :key="e.at + e.action" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="px-4 py-2.5 text-slate-500 dark:text-slate-400">{{ formatDate(e.at, true) }}</td>
            <td class="px-4 py-2.5">
              <Badge :tone="e.actor.startsWith('ai:') ? 'gold' : 'primary'">{{ e.actor }}</Badge>
            </td>
            <td class="px-4 py-2.5 font-medium text-slate-700 dark:text-slate-200">{{ e.action }}</td>
            <td class="tnum px-4 py-2.5 text-slate-500 dark:text-slate-400">{{ e.target }}</td>
            <td class="max-w-xs truncate px-4 py-2.5 text-slate-500 dark:text-slate-400" :title="e.detail">{{ e.detail }}</td>
          </tr>
        </tbody>
      </table>
    </Card>
    <p class="text-xs text-slate-400">
      {{ locale === 'id' ? 'Aktor ai:agent selalu terpisah dari aktor manusia; log append-only dengan hash chain per tenant.' : 'ai:agent actors are always distinct from human actors; append-only logs with per-tenant hash chain.' }}
    </p>
  </div>
</template>
