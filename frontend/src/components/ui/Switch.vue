<script setup lang="ts">
/** Switch — boolean toggle (Headless UI, keyboard + a11y ready). */
import { Switch } from '@headlessui/vue'

withDefaults(
  defineProps<{
    modelValue: boolean
    label?: string
    help?: string
    error?: string
    disabled?: boolean
    srLabel?: string
  }>(),
  {},
)
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void }>()
</script>

<template>
  <div class="w-full">
    <div class="flex items-center justify-between gap-3">
      <span v-if="label" class="text-sm text-slate-700 dark:text-slate-300">{{ label }}</span>
      <Switch :model-value="modelValue" :disabled="disabled"
        :class="['relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors disabled:cursor-not-allowed disabled:opacity-50', modelValue ? 'bg-primary-600' : 'bg-slate-200 dark:bg-slate-700']"
        :aria-label="srLabel ?? label"
        @update:model-value="emit('update:modelValue', $event)">
        <span :class="['pointer-events-none inline-block size-4 transform rounded-full bg-white shadow transition-transform', modelValue ? 'translate-x-4' : 'translate-x-0']" />
      </Switch>
    </div>
    <p v-if="error" class="mt-1 text-xs text-rose-600 dark:text-rose-400">{{ error }}</p>
    <p v-else-if="help" class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ help }}</p>
  </div>
</template>
