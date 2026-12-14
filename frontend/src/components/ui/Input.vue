<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = withDefaults(
  defineProps<{
    modelValue: string | number | null | undefined
    label?: string
    type?: 'text' | 'number' | 'date' | 'email' | 'password' | 'textarea' | 'month'
    placeholder?: string
    required?: boolean
    disabled?: boolean
    error?: string
    help?: string
    min?: number
    max?: number
    step?: number
    name?: string
    autocomplete?: string
    ariaLabel?: string
  }>(),
  { type: 'text' },
)

const emit = defineEmits<{ (e: 'update:modelValue', v: string): void; (e: 'blur'): void }>()

const { t } = useI18n()
const id = `f_${Math.random().toString(36).slice(2, 9)}`

function onInput(e: Event) {
  emit('update:modelValue', (e.target as HTMLInputElement).value)
}

const isTextarea = computed(() => props.type === 'textarea')
const inputClass = computed(
  () =>
    `w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-slate-900 ring-1 ring-inset placeholder:text-slate-400 focus:ring-2 focus:ring-inset disabled:bg-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700 dark:placeholder:text-slate-500 dark:disabled:bg-slate-800 ${
      props.error ? 'ring-rose-400 focus:ring-rose-500 dark:ring-rose-600' : 'ring-slate-300 focus:ring-primary-600 dark:focus:ring-primary-400'
    } ${isTextarea.value ? 'min-h-20 py-2' : props.type === 'number' ? 'tnum text-right' : ''}`,
)
</script>

<template>
  <div class="w-full">
    <label v-if="label" :for="id" class="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
      {{ label }} <span v-if="required" class="text-rose-500" :title="t('common.required')">*</span>
    </label>
    <textarea v-if="isTextarea" :id="id" :value="modelValue ?? ''" :disabled="disabled" :placeholder="placeholder"
      :class="inputClass" @input="onInput" @blur="emit('blur')" rows="3" />
    <input v-else :id="id" :type="type" :value="modelValue ?? ''" :disabled="disabled" :placeholder="placeholder"
      :min="min" :max="max" :step="step" :name="name" :autocomplete="autocomplete" :aria-label="ariaLabel"
      :class="inputClass" @input="onInput" @blur="emit('blur')" />
    <p v-if="error" class="mt-1 text-xs text-rose-600 dark:text-rose-400">{{ error }}</p>
    <p v-else-if="help" class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ help }}</p>
  </div>
</template>
