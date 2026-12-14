<script setup lang="ts">
/** PercentInput — 0–100 percentage input ("11,5%"), clamps out-of-range on blur. */
import { computed, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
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
    decimals?: number
  }>(),
  { decimals: 2 },
)
const emit = defineEmits<{ (e: 'update:modelValue', v: number | null): void }>()
const { t } = useI18n()
const uid = useId()
const display = ref('')
const internalError = ref('')

const shownError = computed(() => props.error ?? internalError.value)

watch(
  () => props.modelValue,
  (v) => {
    display.value = v === null || v === undefined ? '' : formatNumber(v, props.decimals)
    internalError.value = ''
  },
  { immediate: true },
)

function onInput(e: Event) {
  display.value = (e.target as HTMLInputElement).value
  emit('update:modelValue', parseIdNumber(display.value))
}

function onBlur() {
  const n = parseIdNumber(display.value)
  if (display.value.trim() !== '' && (n < 0 || n > 100)) {
    internalError.value = t('form.percentRange')
  } else {
    internalError.value = ''
    display.value = n === 0 && display.value.trim() === '' ? '' : formatNumber(n, props.decimals)
  }
}
</script>

<template>
  <div class="w-full">
    <label v-if="label" :for="uid" class="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
      {{ label }} <span v-if="required" class="text-rose-500">*</span>
    </label>
    <div class="relative flex items-center">
      <input :id="uid" type="text" inputmode="decimal" :value="display" :disabled="disabled" :placeholder="placeholder ?? '0'"
        :class="['tnum w-full border-0 rounded-lg bg-white py-2 pl-3 pr-8 text-right text-sm text-slate-900 ring-1 ring-inset placeholder:text-slate-300 focus:ring-2 focus:ring-inset focus:ring-primary-600 disabled:bg-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700 dark:placeholder:text-slate-600 dark:disabled:bg-slate-800', shownError ? 'ring-rose-400 focus:ring-rose-500' : 'ring-slate-300']"
        @input="onInput" @blur="onBlur" />
      <span class="pointer-events-none absolute right-3 text-sm text-slate-400">%</span>
    </div>
    <p v-if="shownError" class="mt-1 text-xs text-rose-600 dark:text-rose-400">{{ shownError }}</p>
    <p v-else-if="help" class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ help }}</p>
  </div>
</template>
