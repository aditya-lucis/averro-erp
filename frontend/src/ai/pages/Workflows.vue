<script setup lang="ts">
/** LangGraph workflow management — 4 workflows with human-in-the-loop nodes. */
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()

interface Workflow {
  id: string
  name: string
  nodes: string[]
  hitl: string[]
  runs: number
  successRate: number
  state: string
}

const workflows = ref<Workflow[]>([
  {
    id: 'wf-nlq',
    name: 'NLQ → Laporan BI',
    nodes: ['Pertanyaan pengguna', 'Klasifikasi intent', 'Peta semantik (allowlist)', 'Kueri terbatas (LIMIT)', 'Generasi jawaban', 'Selesai'],
    hitl: ['—'],
    runs: 312,
    successRate: 94.2,
    state: 'active',
  },
  {
    id: 'wf-ocr',
    name: 'Ekstraksi Tagihan Pemasok',
    nodes: ['Upload dokumen', 'OCR', 'Ekstraksi field', 'Verifikasi manusia (HITL)', 'Draft AP Bill', 'Selesai'],
    hitl: ['Verifikasi manusia (HITL)'],
    runs: 168,
    successRate: 97.0,
    state: 'active',
  },
  {
    id: 'wf-brief',
    name: 'Brief Persetujuan',
    nodes: ['Dokumen menunggu approval', 'Agregasi konteks', 'Ringkasan risiko', 'Kirim ke approver', 'Selesai'],
    hitl: ['Kirim ke approver'],
    runs: 924,
    successRate: 99.1,
    state: 'active',
  },
  {
    id: 'wf-help',
    name: 'Bantuan RAG Dokumentasi',
    nodes: ['Pertanyaan', 'Retrieval (tenant filter)', 'Jawaban + sitasi', 'Selesai'],
    hitl: ['—'],
    runs: 28,
    successRate: 88.5,
    state: 'paused',
  },
])

function toggle(w: Workflow) {
  if (!auth.can('ai.workflow.update')) {
    toast.error(t('app.notAuthorizedTitle'), 'ai.workflow.update')
    return
  }
  w.state = w.state === 'active' ? 'paused' : 'active'
  toast.info(`${w.name} → ${w.state === 'active' ? 'aktif' : 'paused'} (demo)`, 'LangGraph checkpoint berversi; perubahan ter-audit.')
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="gitBranch" title="Workflow LangGraph" subtitle="Empat workflow rilis dengan checkpoint & human-in-the-loop (Stage 4 Doc 10)" />

    <div class="grid gap-4 xl:grid-cols-2">
      <Card v-for="w in workflows" :key="w.id" :title="w.name">
        <!-- Node chain -->
        <ol class="flex flex-wrap items-center gap-1.5">
          <template v-for="(node, i) in w.nodes" :key="node">
            <li :class="[
              'rounded-lg px-2.5 py-1.5 text-xs font-medium',
              w.hitl.includes(node)
                ? 'bg-gold-100 text-gold-700 ring-1 ring-gold-300 dark:bg-gold-950 dark:text-gold-300 dark:ring-gold-800'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
            ]">
              {{ node }}
              <span v-if="w.hitl.includes(node)" title="Human-in-the-loop"> ⇄</span>
            </li>
            <li v-if="i < w.nodes.length - 1" class="text-slate-300 dark:text-slate-600" aria-hidden="true">→</li>
          </template>
        </ol>
        <div class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
          <div class="flex gap-2">
            <Badge :tone="w.state === 'active' ? 'success' : 'default'">{{ w.state === 'active' ? 'aktif' : 'paused' }}</Badge>
            <Badge tone="primary">{{ w.runs }} runs</Badge>
            <Badge :tone="w.successRate > 95 ? 'success' : 'warning'">{{ w.successRate.toFixed(1) }}% sukses</Badge>
          </div>
          <Button variant="outline" size="sm" :disabled="!auth.can('ai.workflow.update')" @click="toggle(w)">
            {{ w.state === 'active' ? 'Pause' : 'Aktifkan' }}
          </Button>
        </div>
      </Card>
    </div>

    <Card title="Kebijakan human-in-the-loop">
      <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
        <li>• AI tidak pernah menjadi approver — hanya menyiapkan brief (BR-SOD-06).</li>
        <li>• Ekstraksi tagihan selalu berakhir pada verifikasi manusia sebelum draft dibuat.</li>
        <li>• Semua state workflow berversi (checkpoint) dan dapat di-replay untuk audit.</li>
      </ul>
    </Card>
  </div>
</template>
