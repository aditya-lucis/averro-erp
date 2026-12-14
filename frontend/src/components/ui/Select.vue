<script setup lang="ts">
import { ChevronDown } from 'lucide-vue-next'

withDefaults(
  defineProps<{
    modelValue: string | number | null | undefined
    options?: { value: string | number; label: string }[]
    label?: string
    required?: boolean
    disabled?: boolean
    error?: string
    placeholder?: string
  }>(),
  { options: () => [] },
)
const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>()
const id = `s_${Math.random().toString(36).slice(2, 9)}`
</script>

<template>
  <div class="w-full">
    <label v-if="label" :for="id" class="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
      {{ label }} <span v-if="required" class="text-rose-500">*</span>
    </label>
    <div class="relative">
      <select :id="id" :value="modelValue ?? ''" :disabled="disabled"
        class="w-full appearance-none rounded-lg border-0 bg-white py-2 pl-3 pr-9 text-sm text-slate-900 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-inset focus:ring-primary-600 disabled:bg-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700 dark:disabled:bg-slate-800"
        @change="emit('update:modelValue', ($event.target as HTMLSelectElement).value)">
        <option v-if="placeholder" value="">{{ placeholder }}</option>
        <option v-for="o in options" :key="String(o.value)" :value="o.value">{{ o.label }}</option>
        <slot />
      </select>
      <ChevronDown class="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
    </div>
    <p v-if="error" class="mt-1 text-xs text-rose-600 dark:text-rose-400">{{ error }}</p>
  </div>
</template>
