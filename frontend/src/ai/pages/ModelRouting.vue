<script setup lang="ts">
/** Model routing per capability with fallback chain (AI-002). */
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Badge from '@/components/ui/Badge.vue'
import Select from '@/components/ui/Select.vue'
import Button from '@/components/ui/Button.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()

const routing = ref([
  { capability: 'assistant', models: ['gpt-4.1-mini', 'claude-haiku-3.5', 'llama3.1-70b'], maxTokens: 2_048, temperature: '0.2' },
  { capability: 'ocr-extract', models: ['gpt-4.1', 'gpt-4.1', 'llama3.1-70b'], maxTokens: 4_096, temperature: '0.0' },
  { capability: 'nlq-bi', models: ['claude-sonnet-4', 'gpt-4.1', 'gpt-4.1-mini'], maxTokens: 4_096, temperature: '0.1' },
  { capability: 'anomaly-scan', models: ['gpt-4.1', 'gpt-4.1-mini', 'claude-haiku-3.5'], maxTokens: 8_192, temperature: '0.0' },
  { capability: 'forecast', models: ['claude-sonnet-4', 'gpt-4.1', '—'], maxTokens: 8_192, temperature: '0.2' },
  { capability: 'approval-brief', models: ['gpt-4.1-mini', 'claude-haiku-3.5', '—'], maxTokens: 2_048, temperature: '0.1' },
  { capability: 'embedding', models: ['text-embedding-3-large', '—', '—'], maxTokens: 8_191, temperature: '—' },
])

const modelOptions = [
  { value: 'gpt-4.1', label: 'gpt-4.1' },
  { value: 'gpt-4.1-mini', label: 'gpt-4.1-mini' },
  { value: 'claude-sonnet-4', label: 'claude-sonnet-4' },
  { value: 'claude-haiku-3.5', label: 'claude-haiku-3.5' },
  { value: 'llama3.1-70b', label: 'llama3.1-70b (lokal)' },
  { value: 'text-embedding-3-large', label: 'text-embedding-3-large' },
  { value: '—', label: '— (tanpa fallback)' },
]

function save() {
  if (!auth.can('ai.model.update')) {
    toast.error(t('app.notAuthorizedTitle'), 'ai.model.update')
    return
  }
  toast.success('Routing disimpan (demo)', 'Perubahan masuk versi konfigurasi baru & menunggu approval.')
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="gitBranch" title="Routing Model per Kapabilitas" subtitle="Model utama → fallback 1 → fallback 2 · degradasi anggun saat provider gagal">
      <template #actions>
        <Button variant="primary" size="sm" :disabled="!auth.can('ai.model.update')" @click="save">{{ t('common.save') }}</Button>
      </template>
    </PageHeader>

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">Kapabilitas</th>
            <th class="px-4 py-2.5 font-medium">Model Utama</th>
            <th class="px-4 py-2.5 font-medium">Fallback 1</th>
            <th class="px-4 py-2.5 font-medium">Fallback 2</th>
            <th class="px-4 py-2.5 text-right font-medium">Max Token</th>
            <th class="px-4 py-2.5 text-right font-medium">Temp</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-for="r in routing" :key="r.capability" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="px-4 py-2.5"><Badge tone="primary">{{ r.capability }}</Badge></td>
            <td class="px-2 py-2"><Select v-model="r.models[0]" :options="modelOptions" :disabled="!auth.can('ai.model.update')" /></td>
            <td class="px-2 py-2"><Select v-model="r.models[1]" :options="modelOptions" :disabled="!auth.can('ai.model.update')" /></td>
            <td class="px-2 py-2"><Select v-model="r.models[2]" :options="modelOptions" :disabled="!auth.can('ai.model.update')" /></td>
            <td class="tnum px-4 py-2.5 text-right text-slate-500 dark:text-slate-400">{{ r.maxTokens.toLocaleString('id-ID') }}</td>
            <td class="tnum px-4 py-2.5 text-right text-slate-500 dark:text-slate-400">{{ r.temperature }}</td>
          </tr>
        </tbody>
      </table>
    </Card>
    <p class="text-xs text-slate-400">Perubahan routing berlaku lewat siklus konfigurasi berversi: draft → uji pra-publish → approval (SoD + MFA) → published → rollback.</p>
  </div>
</template>
