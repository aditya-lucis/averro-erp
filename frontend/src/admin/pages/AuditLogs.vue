<script setup lang="ts">
/** Audit logs — append-only hash chain (aud_change_log, ADR-028). */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Badge from '@/components/ui/Badge.vue'
import Input from '@/components/ui/Input.vue'
import Select from '@/components/ui/Select.vue'
import Button from '@/components/ui/Button.vue'
import { useToastStore } from '@/stores/toast'
import { formatDate } from '@/utils/format'

const { t } = useI18n()
const toast = useToastStore()

const events = ref([
  { at: '2026-12-13T09:52:11Z', actor: 'Hendra Wibowo', action: 'POST', entity: 'finance/journals/JRN-1004', detail: 'Posting jurnal JV-202612-0031 (Rp 84.500.000)', hash: 'a1f4…9c2e', prev: '77b0…12aa' },
  { at: '2026-12-13T09:41:03Z', actor: 'ai:agent (wf-brief)', action: 'BRIEF', entity: 'approvals/JV-202612-0004', detail: 'Ringkasan risiko dihasilkan (read-only)', hash: '77b0…12aa', prev: '0c9e…8871' },
  { at: '2026-12-13T08:12:44Z', actor: 'Andi Wijaya', action: 'PATCH', entity: 'finance/ap-bills/APB-3007', detail: 'Koreksi nomor faktur vendor', hash: '0c9e…8871', prev: 'd1aa…44f0' },
  { at: '2026-12-12T16:04:00Z', actor: 'Administrator', action: 'PUBLISH', entity: 'ai-config/v12', detail: 'Routing nlq-bi → claude-sonnet-4', hash: 'd1aa…44f0', prev: 'b3f9…2201' },
  { at: '2026-12-12T11:47:19Z', actor: 'Dewi Lestari', action: 'CREATE', entity: 'finance/ar-invoices/ARI-2042', detail: 'Faktur PT Sejahtera Mart Rp 61.320.000', hash: 'b3f9…2201', prev: 'e771…0af9' },
  { at: '2026-12-12T09:03:57Z', actor: 'Ratna Sari', action: 'APPROVE', entity: 'procurement/requisitions/REQ-11', detail: 'PR-202612-0011 disetujui', hash: 'e771…0af9', prev: '9a2c…ff31' },
])

const search = ref('')
const filterAction = ref('')
const actions = computed(() => [...new Set(events.value.map((e) => e.action))])
const filtered = computed(() =>
  events.value.filter(
    (e) =>
      (!search.value || (e.actor + e.entity + e.detail).toLowerCase().includes(search.value.toLowerCase())) &&
      (!filterAction.value || e.action === filterAction.value),
  ),
)

function verifyChain() {
  toast.success('Rantai hash terverifikasi (demo)', 'Verifikasi harian + checkpoint Merkle — ADR-028; nol broken link.')
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="history" title="Log Audit" :count="events.length" subtitle="aud_change_log — append-only, hash chain per tenant, retensi 10 tahun">
      <template #actions>
        <Button variant="outline" size="sm" @click="verifyChain">Verifikasi Rantai</Button>
        <Button variant="secondary" size="sm" @click="toast.info('Ekspor', 'Ekspor rentang audit (demo): CSV ter-escape, tanda tangan digital.')">Ekspor</Button>
      </template>
    </PageHeader>

    <div class="flex flex-wrap gap-2">
      <div class="max-w-sm flex-1"><Input v-model="search" placeholder="Cari aktor / entitas / detail…" /></div>
      <div class="w-40"><Select v-model="filterAction" :options="[{ value: '', label: t('common.all') }, ...actions.map((a) => ({ value: a, label: a }))]" /></div>
    </div>

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">Waktu (WIB)</th>
            <th class="px-4 py-2.5 font-medium">Aktor</th>
            <th class="px-4 py-2.5 font-medium">Aksi</th>
            <th class="px-4 py-2.5 font-medium">Entitas</th>
            <th class="px-4 py-2.5 font-medium">Detail</th>
            <th class="px-4 py-2.5 font-medium">Hash</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-for="e in filtered" :key="e.hash" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="whitespace-nowrap px-4 py-2.5 text-slate-500 dark:text-slate-400">{{ formatDate(e.at, true) }}</td>
            <td class="px-4 py-2.5">
              <Badge :tone="e.actor.startsWith('ai:') ? 'gold' : 'primary'">{{ e.actor }}</Badge>
            </td>
            <td class="px-4 py-2.5 font-medium text-slate-700 dark:text-slate-200">{{ e.action }}</td>
            <td class="max-w-xs truncate font-mono text-xs text-slate-500 dark:text-slate-400" :title="e.entity">{{ e.entity }}</td>
            <td class="max-w-xs truncate px-4 py-2.5 text-slate-500 dark:text-slate-400" :title="e.detail">{{ e.detail }}</td>
            <td class="px-4 py-2.5 font-mono text-xs text-slate-400" :title="`prev: ${e.prev}`">{{ e.hash }} →</td>
          </tr>
        </tbody>
      </table>
    </Card>
    <p class="text-xs text-slate-400">Log tidak dapat diubah/dihapus dari UI apa pun; akses auditor read-only via BI. Nilai sebelum/sesudah disimpan sebagai JSON ter-escape.</p>
  </div>
</template>
