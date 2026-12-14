<script setup lang="ts">
/**
 * TimePicker — HH:MM (24h) picker with quick-preset grid + free entry.
 * Model "HH:MM" (or null). Keyboard: type directly, or arrow keys in the list.
 */
import { computed, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/vue'
import { Clock } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    modelValue: string | null
    label?: string
    required?: boolean
    disabled?: boolean
    error?: string
    help?: string
    /** Minutes between quick presets (default 30). */
    stepMinutes?: number
  }>(),
  { stepMinutes: 30 },
)
const emit = defineEmits<{ (e: 'update:modelValue', v: string | null): void }>()
const { t } = useI18n()
const uid = useId()

const PRESETS = computed(() => {
  const out: string[] = []
  for (let m = 0; m < 24 * 60; m += props.stepMinutes) {
    const h = String(Math.floor(m / 60)).padStart(2, '0')
    const mm = String(m % 60).padStart(2, '0')
    out.push(`${h}:${mm}`)
  }
  return out
})

const isValid = computed(() => !props.modelValue || /^([01]\d|2[0-3]):[0-5]\d$/.test(props.modelValue))

function pick(v: string) {
  emit('update:modelValue', v)
}

function onManual(e: Event) {
  const raw = (e.target as HTMLInputElement).value
  emit('update:modelValue', raw || null)
}
</script>

<template>
  <div class="w-full">
    <label v-if="label" :for="uid" class="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
      {{ label }} <span v-if="required" class="text-rose-500">*</span>
    </label>
    <Popover v-slot="{ open }" class="relative">
      <div class="flex items-center">
        <input :id="uid" type="text" :value="modelValue ?? ''" :disabled="disabled" placeholder="HH:MM" inputmode="numeric"
          :class="['tnum w-full rounded-lg border-0 bg-white py-2 pl-3 pr-9 text-sm text-slate-900 ring-1 ring-inset placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-primary-600 disabled:bg-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700 dark:disabled:bg-slate-800', error || !isValid ? 'ring-rose-400' : 'ring-slate-300']"
          @input="onManual" />
        <PopoverButton class="absolute right-2 text-slate-400" :aria-label="t('common.open')">
          <Clock :size="15" />
        </PopoverButton>
      </div>
      <PopoverPanel v-if="open" class="absolute z-30 mt-1 w-56 rounded-xl bg-white p-2 shadow-pop ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
        <p class="px-1 pb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{{ t('common.open') }}</p>
        <div class="grid max-h-48 grid-cols-4 gap-1 overflow-y-auto">
          <button v-for="p in PRESETS" :key="p" type="button"
            :class="['tnum rounded-md px-1.5 py-1.5 text-xs font-medium', modelValue === p ? 'bg-primary-600 text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800']"
            @click="pick(p)">
            {{ p }}
          </button>
        </div>
      </PopoverPanel>
    </Popover>
    <p v-if="error" class="mt-1 text-xs text-rose-600 dark:text-rose-400">{{ error }}</p>
    <p v-else-if="!isValid" class="mt-1 text-xs text-rose-600 dark:text-rose-400">{{ t('form.invalidTime') }}</p>
    <p v-else-if="help" class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ help }}</p>
  </div>
</template>
