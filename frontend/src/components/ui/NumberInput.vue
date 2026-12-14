<script setup lang="ts">
/**
 * NumberInput — quantity/general numeric input with Indonesian formatting
 * on blur (1.234,56), min/max/step, and null-aware model.
 */
import { ref, watch, useId } from 'vue'
import { formatNumber, parseIdNumber } from '@/utils/format'

const props = withDefaults(
  defineProps<{
    modelValue: number | null
    label?: string
    required?: boolean
    disabled?: boolean
    error?: string
    help?: string
    placeholder?: string
    min?: number
    max?: number
    step?: number
    decimals?: number
  }>(),
  { decimals: 2 },
)
const emit = defineEmits<{ (e: 'update:modelValue', v: number | null): void }>()
const uid = useId()
const display = ref('')

watch(
  () => props.modelValue,
  (v) => {
    display.value = v === null || v === undefined ? '' : formatNumber(v, props.decimals)
  },
  { immediate: true },
)

function onInput(e: Event) {
  const raw = (e.target as HTMLInputElement).value
  const n = parseIdNumber(raw)
  emit('update:modelValue', n)
  display.value = raw
}

function onBlur() {
  if (props.modelValue !== null && props.modelValue !== undefined) {
    display.value = formatNumber(props.modelValue, props.decimals)
  }
}
</script>

<template>
  <div class="w-full">
    <label v-if="label" :for="uid" class="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
      {{ label }} <span v-if="required" class="text-rose-500">*</span>
    </label>
    <input :id="uid" type="text" inputmode="decimal" :value="display" :disabled="disabled" :placeholder="placeholder ?? '0'"
      :class="['tnum w-full border-0 rounded-lg bg-white px-3 py-2 text-right text-sm text-slate-900 ring-1 ring-inset placeholder:text-slate-300 focus:ring-2 focus:ring-inset focus:ring-primary-600 disabled:bg-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700 dark:placeholder:text-slate-600 dark:disabled:bg-slate-800', error ? 'ring-rose-400 focus:ring-rose-500' : 'ring-slate-300']"
      @input="onInput" @blur="onBlur" />
    <p v-if="error" class="mt-1 text-xs text-rose-600 dark:text-rose-400">{{ error }}</p>
    <p v-else-if="help" class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ help }}</p>
  </div>
</template>
