<script setup lang="ts">
/** AI configuration version history — draft → test → approval → published → rollback. */
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { formatDate } from '@/utils/format'

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()

const versions = ref([
  { version: 12, status: 'published', changed: 'Routing nlq-bi → claude-sonnet-4 (biaya -18%)', author: 'Hendra Wibowo', at: '2026-12-11', approval: 'Hendra Wibowo (MFA)' },
  { version: 11, status: 'published', changed: 'Tambah provider lokal Ollama (llama3.1-70b)', author: 'Administrator', at: '2026-11-30', approval: 'Hendra Wibowo (MFA)' },
  { version: 10, status: 'published', changed: 'Prompt assistant-system v3 — larangan posting', author: 'Hendra Wibowo', at: '2026-11-12', approval: 'Administrator (MFA)' },
  { version: 9, status: 'rolled-back', changed: 'Ganti embedding ke dimensi 1536 — regresi retrieval', author: 'Administrator', at: '2026-10-20', approval: '—' },
  { version: 8, status: 'published', changed: 'Kuota biaya bulanan per tenant Rp 5jt + alert 50/80/100', author: 'Administrator', at: '2026-09-08', approval: 'Hendra Wibowo (MFA)' },
  { version: 7, status: 'draft', changed: 'Prompt nlq-semantics v2 (draft — menunggu eval)', author: 'Hendra Wibowo', at: '2026-12-10', approval: '—' },
])

const statusTone: Record<string, 'success' | 'warning' | 'default' | 'danger'> = {
  published: 'success', draft: 'warning', 'rolled-back': 'danger',
}

function rollback(v: { version: number; status: string }) {
  if (!auth.can('ai.provider.update')) {
    toast.error(t('app.notAuthorizedTitle'), 'ai.provider.update')
    return
  }
  toast.info(`Rollback ke versi ${v.version} (demo)`, 'Rollback menunggu approval SoD + MFA; jurnal penggunaan tidak berubah.')
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="history" title="Riwayat Versi Konfigurasi AI" subtitle="Siklus: draft → uji pra-publish → approval (SoD + MFA) → published → rollback" />

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">Versi</th>
            <th class="px-4 py-2.5 font-medium">Perubahan</th>
            <th class="px-4 py-2.5 font-medium">Status</th>
            <th class="px-4 py-2.5 font-medium">Pengubah</th>
            <th class="px-4 py-2.5 font-medium">Approval</th>
            <th class="px-4 py-2.5 text-right font-medium">Tindakan</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-for="v in versions" :key="v.version" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="tnum px-4 py-2.5 font-semibold text-slate-700 dark:text-slate-200">v{{ v.version }}</td>
            <td class="max-w-md px-4 py-2.5 text-slate-600 dark:text-slate-300">{{ v.changed }}</td>
            <td class="px-4 py-2.5"><Badge :tone="statusTone[v.status]">{{ v.status }}</Badge></td>
            <td class="px-4 py-2.5 text-slate-500 dark:text-slate-400">{{ v.author }}</td>
            <td class="px-4 py-2.5 text-slate-500 dark:text-slate-400">
              {{ v.approval }}
              <span class="block text-xs text-slate-400">{{ formatDate(v.at) }}</span>
            </td>
            <td class="px-4 py-2.5 text-right">
              <Button v-if="v.status === 'published'" variant="ghost" size="sm" class="text-rose-600 dark:text-rose-400" @click="rollback(v)">Rollback</Button>
              <span v-else class="text-xs text-slate-400">—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </Card>
    <p class="text-xs text-slate-400">Setiap publikasi konfigurasi menjalankan 3 gerbang uji: eval regresi prompt, uji pra-publish routing, approval SoD+MFA.</p>
  </div>
</template>
