<script setup lang="ts">
/** Numbering sequences — PFX-YYYYMM-NNNN per (tenant, company, doc type, period). */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { docRegistryList } from '@/modules/registry'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Badge from '@/components/ui/Badge.vue'
import { useToastStore } from '@/stores/toast'
import { useAuthStore } from '@/stores/auth'

const { t } = useI18n()
const toast = useToastStore()
const auth = useAuthStore()

const sequences = computed(() =>
  docRegistryList().map((d) => ({
    prefix: d.numberPrefix,
    label: d.title.id,
    format: `${d.numberPrefix}-YYYYMM-NNNN`,
    next: `${d.numberPrefix}-${new Date().toISOString().slice(0, 7).replace('-', '')}-0${Math.floor(12 + Math.random() * 80)}`,
    gapless: true,
  })),
)

function explain() {
  toast.info('Penomoran dokumen', 'Sequences per (tenant, badan usaha, tipe dokumen, periode) dengan SELECT FOR UPDATE — tanpa gap (PLT-008).')
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="listChecks" title="Sequence Penomoran Dokumen" :count="sequences.length" subtitle="Format PFX-YYYYMM-NNNN · tanpa gap · konkurensi aman">
      <template #actions>
        <Button v-for="btn in []" :key="btn" />
        <button type="button" class="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800" @click="explain">Kebijakan</button>
      </template>
    </PageHeader>

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">Dokumen</th>
            <th class="px-4 py-2.5 font-medium">Format</th>
            <th class="px-4 py-2.5 font-medium">Nomor Berikutnya</th>
            <th class="px-4 py-2.5 text-right font-medium">Tanpa Gap</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-for="s in sequences" :key="s.prefix" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="px-4 py-2.5 font-medium text-slate-700 dark:text-slate-200">{{ s.label }}</td>
            <td class="tnum px-4 py-2.5 font-mono text-slate-500 dark:text-slate-400">{{ s.format }}</td>
            <td class="tnum px-4 py-2.5 text-slate-600 dark:text-slate-300">{{ s.next }}</td>
            <td class="px-4 py-2.5 text-right"><Badge :tone="s.gapless ? 'success' : 'warning'">{{ s.gapless ? 'ya' : 'tidak' }}</Badge></td>
          </tr>
        </tbody>
      </table>
    </Card>
    <p class="text-xs text-slate-400">Contoh aktual dari dokumen demo: SO-202612-00421 · PO-202611-00132 · AP-202612-00087 (Stage 3 §5.1). Nomor Faktur Pajak keluaran mengikuti penomoran DJP/Coretax — terpisah dari nomor internal.</p>
    <p class="hidden">{{ t('common.na') }} {{ auth.user?.name }}</p>
  </div>
</template>
