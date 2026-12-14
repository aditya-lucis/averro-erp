<script setup lang="ts">
/**
 * ColorField — one color of the Custom Theme Builder: label, native color
 * picker, hex text input (validated before commit) and preset palette
 * suggestions. Always emits a normalized 6-digit lowercase hex.
 */
import { ref, watch } from 'vue'
import { isValidHex } from '@/theme/color'

const props = defineProps<{
  modelValue: string
  label: string
  /** Suggested palette (rendered as clickable swatches). */
  palettes?: string[]
}>()

const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>()

/** Normalize any valid hex form to 6-digit lowercase with '#'. */
function normalize(raw: string): string {
  const h = raw.trim().replace(/^#/, '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  return `#${full.toLowerCase()}`
}

/* Local buffer for the text input so partial typing is not clobbered. */
const draft = ref(props.modelValue)
watch(
  () => props.modelValue,
  (v) => {
    draft.value = v
  },
)

function commit() {
  if (isValidHex(draft.value)) {
    const v = normalize(draft.value)
    emit('update:modelValue', v)
    draft.value = v
  } else {
    draft.value = props.modelValue
  }
}

function pick(v: string) {
  emit('update:modelValue', v)
  draft.value = v
}
</script>

<template>
  <div>
    <span class="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">{{ label }}</span>
    <div class="flex items-center gap-2">
      <label
        class="relative block size-8 shrink-0 cursor-pointer overflow-hidden rounded-lg ring-1 ring-slate-200 dark:ring-slate-700"
        :style="{ background: modelValue }"
        :aria-label="`${label} (picker)`">
        <input
          type="color"
          class="absolute inset-0 size-full cursor-pointer opacity-0"
          :value="modelValue"
          @input="pick(($event.target as HTMLInputElement).value)" />
      </label>
      <input
        v-model="draft"
        type="text"
        spellcheck="false"
        class="w-24 rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs text-slate-700 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:focus:ring-primary-900"
        :aria-label="`${label} (hex)`"
        @change="commit"
        @blur="commit" />
    </div>
    <div v-if="palettes?.length" class="mt-1.5 flex flex-wrap items-center gap-1">
      <button
        v-for="p in palettes"
        :key="p"
        type="button"
        class="size-5 rounded-md ring-1 ring-inset ring-black/10 transition-transform hover:scale-110 dark:ring-white/20"
        :style="{ background: p }"
        :aria-label="`${label}: ${p}`"
        :title="p"
        @click="pick(p)" />
    </div>
  </div>
</template>
