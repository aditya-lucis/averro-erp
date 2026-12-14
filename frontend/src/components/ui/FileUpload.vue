<script setup lang="ts">
/**
 * FileUpload — drag & drop + browse, accept filter, per-file size limit,
 * file list with removal and human file sizes. Emits File[] via v-model:files.
 */
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { FileText, UploadCloud, X } from 'lucide-vue-next'
import { useToastStore } from '@/stores/toast'
import { formatFileSize } from '@/utils/format'

const props = withDefaults(
  defineProps<{
    label?: string
    accept?: string
    multiple?: boolean
    /** Max size per file in bytes (default 5 MB). */
    maxSize?: number
    disabled?: boolean
    error?: string
    help?: string
    /** Controlled value — syncs back when the parent resets the list. */
    files?: File[]
  }>(),
  { maxSize: 5 * 1024 * 1024, multiple: false },
)
const emit = defineEmits<{ (e: 'update:files', v: File[]): void }>()
const { t } = useI18n()
const toast = useToastStore()

const selectedFiles = ref<File[]>([])
const dragging = ref(false)
const inputRef = ref<HTMLInputElement | null>(null)

/* Controlled-model sync: a parent reset (v-model:files = []) clears the list. */
watch(
  () => props.files,
  (v) => {
    if (v && v !== selectedFiles.value) selectedFiles.value = v
  },
  { immediate: true },
)

const accepts = computed(() => (props.accept ? props.accept.split(',').map((a) => a.trim().toLowerCase()) : []))

function acceptFile(file: File): boolean {
  const okType = accepts.value.length === 0 || accepts.value.some((a) => file.type.toLowerCase().startsWith(a.replace('*', '')) || file.name.toLowerCase().endsWith(a.replace(/^\./, '')))
  if (!okType) {
    toast.warning(file.name, t('upload.badType'))
    return false
  }
  if (file.size > props.maxSize) {
    toast.warning(file.name, t('upload.tooLarge', { size: formatFileSize(props.maxSize) }))
    return false
  }
  return true
}

function addFiles(list: FileList | null) {
  if (!list || props.disabled) return
  const valid = Array.from(list).filter(acceptFile)
  const next = props.multiple ? [...selectedFiles.value, ...valid] : valid.slice(0, 1)
  selectedFiles.value = next
  emit('update:files', next)
}

function onDrop(e: DragEvent) {
  dragging.value = false
  addFiles(e.dataTransfer?.files ?? null)
}

function removeFile(i: number) {
  selectedFiles.value = selectedFiles.value.filter((_, idx) => idx !== i)
  emit('update:files', selectedFiles.value)
}

function onBrowse() {
  inputRef.value?.click()
}
</script>

<template>
  <div class="w-full">
    <span v-if="label" class="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">{{ label }}</span>
    <div role="button" tabindex="0"
      :class="['flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors', dragging ? 'border-primary-500 bg-primary-50/60 dark:bg-primary-950/30' : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600', disabled ? 'cursor-not-allowed opacity-60' : '']"
      :aria-disabled="disabled || undefined"
      @dragover.prevent="dragging = true" @dragleave.prevent="dragging = false" @drop.prevent="onDrop" @click="onBrowse" @keydown.enter.prevent="onBrowse" @keydown.space.prevent="onBrowse">
      <span class="flex size-9 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800">
        <UploadCloud :size="18" />
      </span>
      <p class="text-sm text-slate-500 dark:text-slate-400">{{ t('upload.drop') }}</p>
      <p class="text-[11px] text-slate-400">{{ accept ? accept : t('common.all') }} · ≤ {{ formatFileSize(maxSize) }}</p>
      <input ref="inputRef" type="file" :accept="accept" :multiple="multiple" class="sr-only" @change="addFiles(($event.target as HTMLInputElement).files)" />
    </div>
    <ul v-if="selectedFiles.length" class="mt-2 space-y-1.5">
      <li v-for="(f, i) in selectedFiles" :key="`${f.name}-${i}`"
        class="flex items-center gap-2.5 rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800/60">
        <FileText :size="15" class="shrink-0 text-slate-400" />
        <span class="min-w-0 flex-1">
          <span class="block truncate font-medium text-slate-700 dark:text-slate-300">{{ f.name }}</span>
          <span class="block text-xs text-slate-400">{{ formatFileSize(f.size) }}</span>
        </span>
        <button type="button" class="shrink-0 rounded p-0.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
          :aria-label="`${t('upload.remove')} ${f.name}`" @click.stop="removeFile(i)">
          <X :size="14" />
        </button>
      </li>
    </ul>
    <p v-if="error" class="mt-1 text-xs text-rose-600 dark:text-rose-400">{{ error }}</p>
    <p v-else-if="help" class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ help }}</p>
  </div>
</template>
