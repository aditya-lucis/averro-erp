<script setup lang="ts">
/**
 * RichTextEditor — Tiptap-based WYSIWYG (already an approved dependency).
 * Model = HTML string. Toolbar: bold / italic / strike / H2 / H3 /
 * bullet / ordered lists / blockquote / undo / redo. Disabled renders
 * read-only.
 */
import { computed, watch, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import { useEditor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import { Bold, Italic, Strikethrough, Heading2, Heading3, List, ListOrdered, Quote, Undo2, Redo2 } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    modelValue: string
    label?: string
    required?: boolean
    disabled?: boolean
    error?: string
    help?: string
    placeholder?: string
  }>(),
  { modelValue: '' },
)
const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>()
const { t } = useI18n()

const editor = useEditor({
  content: props.modelValue || '',
  editable: !props.disabled,
  extensions: [StarterKit],
  onUpdate: ({ editor: e }) => emit('update:modelValue', e.getHTML()),
})

watch(
  () => props.disabled,
  (d) => editor.value?.setEditable(!d),
)

/* External model changes (form reset) sync into the editor once. */
watch(
  () => props.modelValue,
  (v) => {
    if (editor.value && v !== editor.value.getHTML() && !editor.value.isFocused) {
      editor.value.commands.setContent(v || '', false)
    }
  },
)

onBeforeUnmount(() => editor.value?.destroy())

const isEmpty = computed(() => !editor.value || editor.value.isEmpty)

const tools = computed(() => {
  const e = editor.value
  if (!e) return []
  return [
    { icon: Bold, label: 'Bold', active: e.isActive('bold'), run: () => e.chain().focus().toggleBold().run() },
    { icon: Italic, label: 'Italic', active: e.isActive('italic'), run: () => e.chain().focus().toggleItalic().run() },
    { icon: Strikethrough, label: 'Strike', active: e.isActive('strike'), run: () => e.chain().focus().toggleStrike().run() },
    { icon: Heading2, label: 'H2', active: e.isActive('heading', { level: 2 }), run: () => e.chain().focus().toggleHeading({ level: 2 }).run() },
    { icon: Heading3, label: 'H3', active: e.isActive('heading', { level: 3 }), run: () => e.chain().focus().toggleHeading({ level: 3 }).run() },
    { icon: List, label: '•', active: e.isActive('bulletList'), run: () => e.chain().focus().toggleBulletList().run() },
    { icon: ListOrdered, label: '1.', active: e.isActive('orderedList'), run: () => e.chain().focus().toggleOrderedList().run() },
    { icon: Quote, label: '❝', active: e.isActive('blockquote'), run: () => e.chain().focus().toggleBlockquote().run() },
    { icon: Undo2, label: t('common.back'), active: false, run: () => e.chain().focus().undo().run() },
    { icon: Redo2, label: t('common.next'), active: false, run: () => e.chain().focus().redo().run() },
  ]
})
</script>

<template>
  <div class="w-full">
    <label v-if="label" class="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
      {{ label }} <span v-if="required" class="text-rose-500">*</span>
    </label>
    <div :class="['overflow-hidden rounded-lg ring-1 ring-inset', error ? 'ring-rose-400' : 'ring-slate-300 dark:ring-slate-700']">
      <div v-if="!disabled" class="flex flex-wrap items-center gap-0.5 border-b border-slate-100 bg-slate-50/80 p-1 dark:border-slate-800 dark:bg-slate-800/60">
        <button v-for="(tool, i) in tools" :key="i" type="button"
          :class="['rounded-md p-1.5 transition-colors', tool.active ? 'bg-primary-100 text-primary-700 dark:bg-primary-950/60 dark:text-primary-300' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800']"
          :title="tool.label" :aria-label="tool.label" :aria-pressed="tool.active" @mousedown.prevent @click="tool.run">
          <component :is="tool.icon" :size="14" />
        </button>
      </div>
      <div class="relative">
        <EditorContent :editor="editor" class="min-h-24 prose prose-sm max-w-none px-3 py-2 text-sm text-slate-900 focus-within:outline-none dark:text-slate-100 [&_.ProseMirror]:outline-none [&_.ProseMirror]:min-h-24" />
        <p v-if="isEmpty && !disabled" class="pointer-events-none absolute left-3 top-2 text-sm text-slate-400">{{ placeholder ?? t('form.editorPlaceholder') }}</p>
      </div>
    </div>
    <p v-if="error" class="mt-1 text-xs text-rose-600 dark:text-rose-400">{{ error }}</p>
    <p v-else-if="help" class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ help }}</p>
  </div>
</template>
