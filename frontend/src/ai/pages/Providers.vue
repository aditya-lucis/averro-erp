<script setup lang="ts">
/** LLM provider administration — masked API keys, health check, 18-capability config (Stage 4 Doc 10). */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { api } from '@/api'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import Modal from '@/components/ui/Modal.vue'
import Input from '@/components/ui/Input.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { useConfirm } from '@/composables/useConfirm'
import { formatIDR } from '@/utils/format'

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()
const qc = useQueryClient()
const { ask } = useConfirm()

interface Provider {
  id: string
  name: string
  baseUrl: string
  apiKeyMasked: string | null
  apiKeyOnce?: string
  defaultModel: string
  models: string[]
  status: 'healthy' | 'degraded' | 'unverified' | 'down'
  latencyMs: number
  enabled: boolean
  monthlyCost?: number
}

const { data, refetch } = useQuery({
  queryKey: ['ai', 'providers'],
  queryFn: () => api.get<Provider[]>('ai/admin/providers'),
})
const providers = computed(() => data.value ?? [])

const statusTone: Record<string, 'success' | 'warning' | 'default' | 'danger'> = {
  healthy: 'success', degraded: 'warning', unverified: 'default', down: 'danger',
}

/* Create modal — key shown once after save, masked afterwards (SEC-002). */
const open = ref(false)
const form = ref({ name: '', baseUrl: '', apiKey: '', defaultModel: '', models: '', timeout: 30, retry: 2 })
const justCreated = ref<Provider | null>(null)

const canManage = computed(() => auth.can('ai.provider.create') && auth.can('ai.provider.update'))

function openCreate() {
  form.value = { name: '', baseUrl: '', apiKey: '', defaultModel: '', models: '', timeout: 30, retry: 2 }
  justCreated.value = null
  open.value = true
}

async function create() {
  try {
    const res = await api.post<Provider>('ai/admin/providers', {
      body: {
        name: form.value.name,
        baseUrl: form.value.baseUrl,
        apiKey: form.value.apiKey,
        defaultModel: form.value.defaultModel,
        models: form.value.models.split(',').map((m) => m.trim()).filter(Boolean),
      },
    })
    justCreated.value = res
    toast.success('Provider tersimpan', 'API key disimpan terenkripsi (AES-256-GCM) dan tidak akan ditampilkan lagi.')
    await qc.invalidateQueries({ queryKey: ['ai', 'providers'] })
    await refetch()
  } catch (e) {
    toast.error('Gagal menyimpan provider', (e as Error).message)
  }
}

async function healthCheck(p: Provider) {
  toast.info(`Health check ${p.name}…`, 'Menghubungi endpoint /models (demo).')
  await new Promise((r) => setTimeout(r, 900))
  p.status = p.status === 'healthy' ? 'healthy' : 'degraded'
  toast.success(`${p.name}: ${p.status}`, `Latensi demo ${p.latencyMs} ms.`)
}

async function remove(p: Provider) {
  if (!auth.can('ai.provider.delete')) {
    toast.error(t('app.notAuthorizedTitle'), 'ai.provider.delete')
    return
  }
  const res = await ask({ title: `Hapus provider ${p.name}?`, danger: true, body: 'Konfigurasi versioned akan di-rollback ke versi sebelumnya.' })
  if (!res.ok) return
  toast.info('Hapus provider (demo)', 'Provider dinonaktifkan; riwayat konfigurasi tetap ter-audit.')
  p.enabled = false
}

function toggle(p: Provider) {
  p.enabled = !p.enabled
  toast.info(`${p.name} ${p.enabled ? 'diaktifkan' : 'dinonaktifkan'} (demo)`)
}
function copyKey() {
  void navigator.clipboard?.writeText(justCreated.value?.apiKeyOnce ?? '')
}
</script>

<template>
  <div class="space-y-5">
    <PageHeader icon="cpu" title="Manajemen Provider LLM" subtitle="Provider-agnostic — 18 kemampuan konfigurasi administrator (Stage 4 Doc 10)">
      <template #actions>
        <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
        <Button v-if="canManage" variant="primary" size="sm" @click="openCreate">{{ t('common.create') }} Provider</Button>
      </template>
    </PageHeader>

    <div class="grid gap-4 lg:grid-cols-2">
      <Card v-for="p in providers" :key="p.id" :pad="true">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <h3 class="font-display font-semibold text-slate-900 dark:text-slate-50">{{ p.name }}</h3>
              <Badge :tone="statusTone[p.status]">{{ p.status }}</Badge>
              <Badge v-if="!p.enabled" tone="default">disabled</Badge>
            </div>
            <p class="mt-1 truncate font-mono text-xs text-slate-400">{{ p.baseUrl }}</p>
            <p class="mt-2 text-sm">
              <span class="text-slate-500 dark:text-slate-400">API key: </span>
              <span class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{{ p.apiKeyMasked ?? '— (tidak dipakai)' }}</span>
            </p>
            <p class="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
              Model default: <span class="font-medium">{{ p.defaultModel }}</span> · {{ p.models.length }} model terdaftar
            </p>
            <p class="mt-1 text-xs text-slate-400">Latensi ${p.latencyMs} ms · biaya bulan ini: {{ formatIDR(p.monthlyCost ?? 0) }}</p>
          </div>
        </div>
        <div class="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          <Button variant="outline" size="sm" @click="healthCheck(p)">Health Check</Button>
          <Button variant="ghost" size="sm" @click="toggle(p)">{{ p.enabled ? 'Nonaktifkan' : 'Aktifkan' }}</Button>
          <Button variant="ghost" size="sm" class="ml-auto text-rose-600 dark:text-rose-400" @click="remove(p)">{{ t('common.delete') }}</Button>
        </div>
      </Card>
    </div>

    <Card title="Parameter Lanjutan (per provider)">
      <div class="grid gap-4 text-sm md:grid-cols-3">
        <div><p class="text-xs uppercase text-slate-400">Temperature</p><p class="mt-1 font-medium">0.2 (assistant) · 0.7 (kreatif)</p></div>
        <div><p class="text-xs uppercase text-slate-400">Timeout & Retry</p><p class="mt-1 font-medium">30 s · retry 2 eksponensial</p></div>
        <div><p class="text-xs uppercase text-slate-400">Rate Limit</p><p class="mt-1 font-medium">120 req/menit per tenant</p></div>
        <div><p class="text-xs uppercase text-slate-400">Fallback</p><p class="mt-1 font-medium">OpenAI → Anthropic → Ollama</p></div>
        <div><p class="text-xs uppercase text-slate-400">Embedding</p><p class="mt-1 font-medium">text-embedding-3-large, dim 3072</p></div>
        <div><p class="text-xs uppercase text-slate-400">Kunci API</p><p class="mt-1 font-medium">Envelope encryption + KMS</p></div>
      </div>
    </Card>

    <!-- Create modal -->
    <Modal :open="open" title="Tambah Provider LLM" description="Kunci disimpan terenkripsi; hanya ditampilkan sekali." size="md" @close="open = false">
      <div v-if="!justCreated" class="space-y-4">
        <Input v-model="form.name" label="Nama Provider" placeholder="OpenAI / Anthropic / Lokal" />
        <Input v-model="form.baseUrl" label="Base URL" placeholder="https://api.openai.com/v1" />
        <Input v-model="form.apiKey" type="password" label="API Key" placeholder="sk-…" />
        <Input v-model="form.defaultModel" label="Model Default" placeholder="gpt-4.1" />
        <Input v-model="form.models" label="Daftar Model (pisah koma)" placeholder="gpt-4.1, gpt-4.1-mini" />
        <div class="flex justify-end gap-3 pt-2">
          <Button variant="secondary" @click="open = false">{{ t('common.cancel') }}</Button>
          <Button variant="primary" :disabled="!form.name || !form.baseUrl" @click="create">{{ t('common.save') }}</Button>
        </div>
      </div>
      <div v-else class="space-y-4">
        <p class="text-sm text-slate-600 dark:text-slate-300">Provider <b>{{ justCreated.name }}</b> tersimpan. Kunci hanya ditampilkan sekali — salin sekarang:</p>
        <p class="break-all rounded-xl bg-slate-900 px-4 py-3 font-mono text-xs text-gold-300">{{ justCreated.apiKeyOnce ?? '—' }}</p>
        <div class="flex justify-end gap-3">
          <Button variant="secondary" @click="open = false">Tutup</Button>
          <Button variant="outline" @click="copyKey">{{ t('common.copy') }}</Button>
        </div>
      </div>
    </Modal>
  </div>
</template>
