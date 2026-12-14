<script setup lang="ts">
/** RadioGroup — accessible single-choice group with label / error / disabled options. */
import { useId } from 'vue'

withDefaults(
  defineProps<{
    modelValue: string | number | null
    options: { value: string | number; label: string; disabled?: boolean }[]
    label?: string
    required?: boolean
    help?: string
    error?: string
    disabled?: boolean
    name?: string
  }>(),
  {},
)
const emit = defineEmits<{ (e: 'update:modelValue', v: string | number): void }>()
const uid = useId()
</script>

<template>
  <fieldset :disabled="disabled" class="w-full">
    <legend v-if="label" class="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
      {{ label }} <span v-if="required" class="text-rose-500">*</span>
    </legend>
    <div class="space-y-1.5">
      <label v-for="opt in options" :key="String(opt.value)" class="flex cursor-pointer items-center gap-2.5 text-sm"
        :class="opt.disabled || disabled ? 'cursor-not-allowed opacity-50' : ''">
        <button type="button" role="radio" :aria-checked="modelValue === opt.value" :name="name ?? uid" :disabled="opt.disabled || disabled"
          :class="['flex size-[18px] shrink-0 items-center justify-center rounded-full ring-1 ring-inset transition-colors', modelValue === opt.value ? 'ring-2 ring-primary-600' : 'bg-white ring-slate-300 dark:bg-slate-900 dark:ring-slate-700']"
          @click="!opt.disabled && !disabled && emit('update:modelValue', opt.value)">
          <span v-if="modelValue === opt.value" class="size-2.5 rounded-full bg-primary-600" />
        </button>
        <span class="text-slate-700 dark:text-slate-300">{{ opt.label }}</span>
      </label>
    </div>
    <p v-if="error" class="mt-1 text-xs text-rose-600 dark:text-rose-400">{{ error }}</p>
    <p v-else-if="help" class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ help }}</p>
  </fieldset>
</template>
