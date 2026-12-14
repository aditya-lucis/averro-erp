<script setup lang="ts">
import { ref, watch } from 'vue'
import { formatThousands, parseIdNumber } from '@/utils/format'

const props = withDefaults(
  defineProps<{
    modelValue: number | null
    label?: string
    required?: boolean
    disabled?: boolean
    error?: string
    placeholder?: string
    help?: string
  }>(),
  {},
)
const emit = defineEmits<{ (e: 'update:modelValue', v: number | null): void }>()

const display = ref('')

watch(
  () => props.modelValue,
  (v) => {
    display.value = v === null || v === undefined ? '' : formatThousands(v)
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
  display.value = props.modelValue === null || props.modelValue === undefined ? '' : formatThousands(props.modelValue)
}
</script>

<template>
  <div class="w-full">
    <label v-if="label" class="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
      {{ label }} (Rp) <span v-if="required" class="text-rose-500">*</span>
    </label>
    <div class="relative flex items-center">
      <span class="absolute left-3 text-sm text-slate-400">Rp</span>
      <input type="text" inputmode="numeric" :value="display" :disabled="disabled" :placeholder="placeholder ?? '0'"
        :class="['tnum w-full border-0 rounded-lg bg-white py-2 pl-9 pr-3 text-right text-sm text-slate-900 ring-1 ring-inset placeholder:text-slate-300 focus:ring-2 focus:ring-inset focus:ring-primary-600 disabled:bg-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700 dark:placeholder:text-slate-600 dark:disabled:bg-slate-800', error ? 'ring-rose-400 focus:ring-rose-500' : 'ring-slate-300']"
        @input="onInput" @blur="onBlur" />
    </div>
    <p v-if="error" class="mt-1 text-xs text-rose-600 dark:text-rose-400">{{ error }}</p>
    <p v-else-if="help" class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ help }}</p>
  </div>
</template>
