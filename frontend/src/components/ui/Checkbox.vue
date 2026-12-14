<script setup lang="ts">
/** Checkbox — single boolean control with label / error / disabled / readonly. */
import { useId } from 'vue'
import { Check } from 'lucide-vue-next'

withDefaults(
  defineProps<{
    modelValue: boolean
    label?: string
    help?: string
    error?: string
    disabled?: boolean
    readonly?: boolean
  }>(),
  {},
)
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void }>()
const uid = useId()
</script>

<template>
  <div :class="disabled ? 'opacity-60' : ''">
    <label :for="uid" class="flex cursor-pointer items-start gap-2.5" :class="disabled || readonly ? 'cursor-not-allowed' : ''">
      <button :id="uid" type="button" role="checkbox" :aria-checked="modelValue" :disabled="disabled"
        :class="['mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded border-0 ring-1 ring-inset transition-colors', modelValue ? 'bg-primary-600 ring-primary-600' : 'bg-white ring-slate-300 dark:bg-slate-900 dark:ring-slate-700', error ? 'ring-rose-400' : '']"
        @click="!disabled && !readonly && emit('update:modelValue', !modelValue)">
        <Check v-if="modelValue" :size="12" class="text-white" />
      </button>
      <span class="min-w-0">
        <span class="block text-sm text-slate-700 dark:text-slate-300">{{ label }} <span v-if="error" class="text-rose-500">*</span></span>
        <span v-if="help" class="block text-xs text-slate-400">{{ help }}</span>
      </span>
    </label>
    <p v-if="error" class="mt-1 text-xs text-rose-600 dark:text-rose-400">{{ error }}</p>
  </div>
</template>
