<script setup lang="ts">
/**
 * MaskedInput — display-formatting input for fixed patterns.
 * Mask tokens: `9` = digit, `a` = letter, `*` = any char; everything
 * else is a literal. Model stays the RAW typed string; the mask is
 * applied to the visible text on input.
 */
import { ref, useId, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    modelValue: string
    mask: string
    label?: string
    placeholder?: string
    required?: boolean
    disabled?: boolean
    error?: string
    help?: string
  }>(),
  {},
)
const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>()
const uid = useId()
const display = ref('')

watch(
  () => props.modelValue,
  (v) => {
    display.value = applyMask(v)
  },
  { immediate: true },
)

/** Apply the mask to raw input, consuming one token per accepted char. */
function applyMask(raw: string): string {
  let out = ''
  let ri = 0
  for (const token of props.mask) {
    if (ri >= raw.length) break
    if (token === '9' || token === 'a' || token === '*') {
      let consumed = false
      while (ri < raw.length) {
        const ch = raw[ri++]
        if (token === '9' ? /\d/.test(ch) : token === 'a' ? /[a-zA-Z]/.test(ch) : true) {
          out += ch
          consumed = true
          break
        }
      }
      if (!consumed) break
    } else {
      // literal token: take it if the raw stream matches or simply inject
      out += token
      if (raw[ri] === token) ri++
    }
  }
  return out
}

function onInput(e: Event) {
  const raw = (e.target as HTMLInputElement).value
  const masked = applyMask(raw)
  display.value = masked
  emit('update:modelValue', masked)
}
</script>

<template>
  <div class="w-full">
    <label v-if="label" :for="uid" class="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
      {{ label }} <span v-if="required" class="text-rose-500">*</span>
    </label>
    <input :id="uid" type="text" :value="display" :disabled="disabled" :placeholder="placeholder"
      :class="['w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-slate-900 ring-1 ring-inset placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-primary-600 disabled:bg-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700 dark:placeholder:text-slate-500 dark:disabled:bg-slate-800', error ? 'ring-rose-400 focus:ring-rose-500 dark:ring-rose-600' : 'ring-slate-300 dark:focus:ring-primary-400']"
      @input="onInput" />
    <p v-if="error" class="mt-1 text-xs text-rose-600 dark:text-rose-400">{{ error }}</p>
    <p v-else-if="help" class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ help }}</p>
  </div>
</template>
