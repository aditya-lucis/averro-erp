<script setup lang="ts">
/** Prompt management — versioned system prompts with rich-text editing (tiptap). */
import { computed, onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useEditor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()

const prompts = ref([
  {
    key: 'assistant-system',
    title: 'Asisten — System Prompt',
    version: 3,
    status: 'published',
    updated: '2026-12-02',
    body: '<p>Kamu adalah asisten ERP Averro untuk bisnis Indonesia. Jawab dalam Bahasa Indonesia yang ringkas dan berbasis data.</p><p><strong>Batasan:</strong></p><ul><li>Jangan pernah menyarankan posting jurnal tanpa persetujuan manusia.</li><li>Rujuk hanya data yang boleh dilihat pengguna (RAG terfilter tenant).</li><li>Untuk angka pajak, selalu rujuk konfigurasi Tax Engine.</li></ul>',
  },
  {
    key: 'ocr-faktur',
    title: 'OCR Faktur Pemasok — Ekstraksi',
    version: 5,
    status: 'published',
    updated: '2026-11-28',
    body: '<p>Ekstrak field: vendor, nomor faktur, tanggal, jatuh tempo, DPP, PPN, total, NPWP, referensi PO.</p><p>Format NPWP wajib 15 digit — tandai <em>low confidence</em> bila tidak cocok.</p>',
  },
  {
    key: 'nlq-semantics',
    title: 'NLQ → BI — Peta Semantik',
    version: 2,
    status: 'draft',
    updated: '2026-12-10',
    body: '<p>Terjemahkan pertanyaan bahasa alami ke kueri SQL terbatas pada dataset semantik terdaftar (allowlist). Selalu tambahkan LIMIT ≤ 1.000 dan timeout 30 detik. Tolak DDL/DML.</p>',
  },
  {
    key: 'approval-brief',
    title: 'Brief Persetujuan',
    version: 1,
    status: 'published',
    updated: '2026-10-14',
    body: '<p>Rangkum dokumen yang menunggu persetujuan: nilai, mitra, anomali (jika ada), dan rekomendasi risiko. Maksimal 120 kata.</p>',
  },
])

const selectedKey = ref('assistant-system')
const selected = ref(prompts.value.find((p) => p.key === selectedKey.value)!)

/* Rich text editor (tiptap v2) */
const editor = useEditor({
  content: selected.value.body,
  extensions: [StarterKit],
  editable: false,
  editorProps: { attributes: { class: 'prose prose-sm max-w-none focus:outline-none dark:prose-invert' } },
})

const editable = computed(() => editor.value?.isEditable ?? false)

function selectPrompt(key: string) {
  selectedKey.value = key
  selected.value = prompts.value.find((p) => p.key === key)!
  editor.value?.commands.setContent(selected.value.body)
  editor.value?.setEditable(false)
}

function startEdit() {
  if (!auth.can('ai.prompt.update')) {
    toast.error(t('app.notAuthorizedTitle'), 'ai.prompt.update')
    return
  }
  editor.value?.setEditable(true)
}

function saveEdit() {
  const html = editor.value?.getHTML() ?? ''
  selected.value.body = html
  selected.value.version += 1
  selected.value.status = 'draft'
  selected.value.updated = new Date().toISOString().slice(0, 10)
  editor.value?.setEditable(false)
  toast.success(`Prompt ${selected.value.key} → v${selected.value.version} (draft)`, 'Menunggu evaluasi regresi + approval SoD+MFA.')
}

onBeforeUnmount(() => editor.value?.destroy())
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="file" title="Manajemen Prompt" subtitle="Registri prompt berversi dengan evaluasi regresi per versi (ADR eval)" />

    <div class="grid gap-4 lg:grid-cols-3">
      <Card title="Registri" :pad="false">
        <ul class="divide-y divide-slate-100 dark:divide-slate-800">
          <li v-for="p in prompts" :key="p.key">
            <button type="button" class="w-full px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
              :class="p.key === selectedKey ? 'bg-primary-50/60 dark:bg-primary-950/30' : ''"
              @click="selectPrompt(p.key)">
              <p class="text-sm font-medium text-slate-800 dark:text-slate-200">{{ p.title }}</p>
              <p class="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                v{{ p.version }} · {{ p.updated }}
                <Badge :tone="p.status === 'published' ? 'success' : 'warning'">{{ p.status }}</Badge>
              </p>
            </button>
          </li>
        </ul>
      </Card>

      <Card class="lg:col-span-2" :title="selected.title" :subtitle="`v${selected.version} · ${selected.updated}`">
        <div class="mb-3 flex gap-2">
          <Button v-if="!editable" variant="outline" size="sm" @click="startEdit">{{ t('common.edit') }}</Button>
          <template v-else>
            <div class="flex gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
              <button v-for="cmd in [
                { label: 'B', fn: () => editor?.chain().focus().toggleBold().run() },
                { label: 'I', fn: () => editor?.chain().focus().toggleItalic().run() },
                { label: 'H2', fn: () => editor?.chain().focus().toggleHeading({ level: 2 }).run() },
                { label: '•', fn: () => editor?.chain().focus().toggleBulletList().run() },
              ]" :key="cmd.label" type="button" class="min-w-8 rounded px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-700"
                @click="cmd.fn">
                {{ cmd.label }}
              </button>
            </div>
            <Button variant="primary" size="sm" @click="saveEdit">{{ t('common.save') }}</Button>
          </template>
        </div>
        <div class="min-h-48 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-950">
          <EditorContent :editor="editor" />
        </div>
        <p class="mt-3 text-xs text-slate-400">Prompt mengikuti siklus berversi; perubahan menaikkan versi ke status <b>draft</b> dan menunggu evaluasi regresi (eval) sebelum approval.</p>
      </Card>
    </div>
  </div>
</template>
