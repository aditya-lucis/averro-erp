<script setup lang="ts">
/** AI Assistant — conversational interface. HITL policy enforced: the AI can never post. */
import { computed, nextTick, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query'
import { api } from '@/api'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import Icon from '@/components/ui/Icon.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

const { t, locale } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()
const qc = useQueryClient()

interface ChatMsg {
  id: number
  role: 'user' | 'assistant'
  text: string
  at: string
  tokens?: { input: number; output: number }
}

let seq = 0
const messages = ref<ChatMsg[]>([
  {
    id: ++seq,
    role: 'assistant',
    text: 'Selamat datang di Wisdom Engine. Saya dapat membaca data sesuai izin Anda — ringkasan piutang, anomali pembelian, prakiraan permintaan, dan penjelasan laporan. Saya tidak dapat memposting jurnal atau menyetujui dokumen (kebijakan human-in-the-loop Averro).',
    at: new Date().toISOString(),
  },
])

const input = ref('')
const thinking = ref(false)
const scrollEl = ref<HTMLElement>()

const suggestions = computed(() => [
  { id: locale.value === 'id' ? 'Berapa piutang jatuh tempo minggu ini?' : 'What receivables fall due this week?', icon: 'banknote' },
  { id: locale.value === 'id' ? 'Ringkas anomali pengadaan bulan ini' : 'Summarize procurement anomalies this month', icon: 'warning' },
  { id: locale.value === 'id' ? 'Prakiraan permintaan menjelang Lebaran' : 'Demand forecast before Eid', icon: 'trendUp' },
  { id: locale.value === 'id' ? 'Jelaskan pergerakan margin laba rugi' : 'Explain the P&L margin movement', icon: 'lineChart' },
])

const { data: insights } = useQuery({
  queryKey: ['ai', 'insights'],
  queryFn: () => api.get<{ items: { id: string; kind: string; title: { id: string; en: string }; detail: { id: string; en: string } }[] }>('ai/insights'),
})

const send = useMutation({
  mutationFn: async (text: string) => {
    return api.post<{ reply: string; tokens: { input: number; output: number } }>('ai/assistant/chat', { body: { message: text } })
  },
  onSuccess: (res) => {
    messages.value.push({ id: ++seq, role: 'assistant', text: res.reply, at: new Date().toISOString(), tokens: res.tokens })
    void qc.invalidateQueries({ queryKey: ['ai'] })
  },
  onError: (e) => toast.error(t('app.operationFailed'), (e as Error).message),
})

async function ask(text: string) {
  if (!text.trim() || thinking.value) return
  messages.value.push({ id: ++seq, role: 'user', text, at: new Date().toISOString() })
  input.value = ''
  thinking.value = true
  await nextTick()
  scrollEl.value?.scrollTo({ top: scrollEl.value.scrollHeight, behavior: 'smooth' })
  try {
    await send.mutateAsync(text)
  } finally {
    thinking.value = false
    await nextTick()
    scrollEl.value?.scrollTo({ top: scrollEl.value.scrollHeight, behavior: 'smooth' })
  }
}
</script>

<template>
  <div class="grid gap-5 xl:grid-cols-3">
    <!-- Chat -->
    <div class="flex flex-col rounded-2xl bg-white shadow-card dark:bg-slate-900 dark:ring-1 dark:ring-slate-800 xl:col-span-2">
      <div class="flex items-center gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
        <span class="flex size-9 items-center justify-center rounded-xl bg-gold-400/20 text-gold-600 dark:text-gold-300">
          <Icon name="wisdom" :size="19" />
        </span>
        <div class="flex-1">
          <h1 class="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">Wisdom Engine — Asisten AI</h1>
          <p class="text-xs text-slate-400">Provider-agnostic · RAG data tenant · tanpa identitas transaksional</p>
        </div>
        <Badge tone="gold">HITL</Badge>
      </div>

      <!-- Messages -->
      <div ref="scrollEl" class="flex h-[460px] flex-col gap-3 overflow-y-auto p-5">
        <div v-for="m in messages" :key="m.id" :class="['flex', m.role === 'user' ? 'justify-end' : 'justify-start']">
          <div :class="[
            'max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
            m.role === 'user'
              ? 'bg-primary-700 text-white rounded-br-md'
              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200 rounded-bl-md',
          ]">
            <p class="whitespace-pre-wrap">{{ m.text }}</p>
            <p v-if="m.tokens" class="mt-1.5 text-[10px] opacity-60">tokens: {{ m.tokens.input }} in / {{ m.tokens.output }} out</p>
          </div>
        </div>
        <div v-if="thinking" class="flex justify-start">
          <div class="rounded-2xl bg-slate-100 px-4 py-2.5 dark:bg-slate-800">
            <span class="flex gap-1">
              <span class="size-2 animate-bounce rounded-full bg-slate-400" style="animation-delay: 0ms" />
              <span class="size-2 animate-bounce rounded-full bg-slate-400" style="animation-delay: 150ms" />
              <span class="size-2 animate-bounce rounded-full bg-slate-400" style="animation-delay: 300ms" />
            </span>
          </div>
        </div>
      </div>

      <!-- Suggestions -->
      <div class="flex flex-wrap gap-1.5 border-t border-slate-100 px-5 py-2 dark:border-slate-800">
        <button v-for="s in suggestions" :key="s.id" type="button"
          class="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 transition hover:bg-primary-100 hover:text-primary-800 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-primary-950"
          @click="ask(s.id)">
          <Icon :name="s.icon" :size="12" /> {{ s.id }}
        </button>
      </div>

      <!-- Input -->
      <form class="flex items-end gap-2 border-t border-slate-100 p-4 dark:border-slate-800" @submit.prevent="ask(input)">
        <textarea v-model="input" rows="1" :placeholder="auth.can('ai.assistant.use') ? 'Tanyakan apa saja tentang data bisnis Anda…' : 'Peran Anda belum memiliki izin ai.assistant.use'"
          :disabled="!auth.can('ai.assistant.use')"
          class="max-h-32 flex-1 resize-none rounded-xl border-0 bg-slate-100 px-3.5 py-2.5 text-sm ring-1 ring-inset ring-transparent focus:ring-2 focus:ring-inset focus:ring-primary-500 dark:bg-slate-800 dark:text-slate-100" />
        <Button type="submit" variant="primary" :loading="thinking" :disabled="!input.trim()">{{ t('common.submit') }}</Button>
      </form>
    </div>

    <!-- Context panel -->
    <div class="space-y-5">
      <Card title="AI Insights Terkini">
        <div class="space-y-3">
          <div v-for="i in (insights?.items ?? []).slice(0, 4)" :key="i.id"
            class="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
            <p class="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
              <Icon :name="i.kind === 'anomaly' ? 'warning' : i.kind === 'forecast' ? 'trendUp' : 'bulb'" :size="14" :class="i.kind === 'anomaly' ? 'text-amber-500' : 'text-primary-600'" />
              {{ locale === 'id' ? i.title.id : i.title.en }}
            </p>
            <p class="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{{ locale === 'id' ? i.detail.id : i.detail.en }}</p>
          </div>
        </div>
        <Button variant="outline" size="sm" block class="mt-3" @click="$router.push('/ai/insights')">{{ t('common.seeAll') }}</Button>
      </Card>
      <Card :title="t('app.security')">
        <ul class="space-y-2 text-xs text-slate-500 dark:text-slate-400">
          <li>• RAG difilter tenant_id — suite 100 pola isolasi</li>
          <li>• Tool tulis = hanya proposal/draf via workflow</li>
          <li>• NLQ hanya lapisan semantik ter-approve + LIMIT</li>
          <li>• Aktor ai:agent ter-audit; kuota biaya per tenant</li>
        </ul>
      </Card>
    </div>
  </div>
</template>
