<script setup lang="ts">
/** Textarea — standalone for a consistent form control API. */
import { useId } from 'vue'

withDefaults(
  defineProps<{
    modelValue: string | null
    label?: string
    placeholder?: string
    required?: boolean
    disabled?: boolean
    readonly?: boolean
    error?: string
    help?: string
    rows?: number
    maxlength?: number
  }>(),
  { rows: 3 },
)
const emit = defineEmits<{ (e: 'update:modelValue', v: string): void; (e: 'blur'): void }>()
const uid = useId()
</script>

<template>
  <div class="w-full">
    <label v-if="label" :for="uid" class="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
      {{ label }} <span v-if="required" class="text-rose-500">*</span>
    </label>
    <textarea :id="uid" :value="modelValue ?? ''" :rows="rows" :maxlength="maxlength" :disabled="disabled" :readonly="readonly" :placeholder="placeholder"
      :class="['w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-slate-900 ring-1 ring-inset placeholder:text-slate-400 focus:ring-2 focus:ring-inset disabled:bg-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700 dark:placeholder:text-slate-500 dark:disabled:bg-slate-800', error ? 'ring-rose-400 focus:ring-rose-500 dark:ring-rose-600' : 'ring-slate-300 focus:ring-primary-600 dark:focus:ring-primary-400']"
      @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)" @blur="emit('blur')" />
    <p v-if="error" class="mt-1 text-xs text-rose-600 dark:text-rose-400">{{ error }}</p>
    <p v-else-if="help" class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ help }}</p>
  </div>
</template>
