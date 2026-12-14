<script setup lang="ts">
/**
 * FormField — consistent wrapper for every form control: label, required
 * marker, help text, error message, and (via attrs) id wiring so labels
 * associate with slotted controls.
 */
import { computed, useId } from 'vue'
import { useI18n } from 'vue-i18n'

const props = withDefaults(
  defineProps<{
    label?: string
    required?: boolean
    help?: string
    error?: string
    disabled?: boolean
    /** Renders the control read-only presentation. */
    hint?: string
  }>(),
  {},
)
const { t } = useI18n()
const uid = useId()

const describedBy = computed(() => (props.error ? `${uid}-err` : props.help ? `${uid}-help` : undefined))
</script>

<template>
  <div class="w-full" :data-error="!!error">
    <label v-if="label" :for="uid" class="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
      {{ label }} <span v-if="required" class="text-rose-500" :title="t('common.required')">*</span>
      <span v-else-if="hint" class="text-xs font-normal text-slate-400">({{ hint }})</span>
    </label>
    <div :class="disabled ? 'pointer-events-none opacity-60' : ''">
      <slot :id="uid" :described-by="describedBy" :invalid="!!error" />
    </div>
    <p v-if="error" :id="`${uid}-err`" class="mt-1 text-xs text-rose-600 dark:text-rose-400" role="alert">{{ error }}</p>
    <p v-else-if="help" :id="`${uid}-help`" class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ help }}</p>
  </div>
</template>
