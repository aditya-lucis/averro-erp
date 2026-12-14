<script setup lang="ts">
/**
 * Stepper — numbered workflow steps with done / current / upcoming states.
 * Optional clickable steps (for wizard-style forms and WBS trackers).
 */
import { Check } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    steps: string[]
    current: number
    /** Allow clicking completed/pending steps (emits `jump`). */
    clickable?: boolean
  }>(),
  {},
)
const emit = defineEmits<{ (e: 'jump', index: number): void }>()

function state(i: number): 'done' | 'current' | 'upcoming' {
  if (i < props.current) return 'done'
  if (i === props.current) return 'current'
  return 'upcoming'
}
function canClick(i: number): boolean {
  return props.clickable === true && i <= props.current
}
</script>

<template>
  <ol class="flex flex-wrap items-center gap-x-2 gap-y-2" :aria-label="`workflow: ${current + 1}/${steps.length}`">
    <template v-for="(step, i) in steps" :key="step">
      <li class="flex items-center gap-2">
        <button type="button" :disabled="!canClick(i)"
          :class="['flex size-6 items-center justify-center rounded-full text-[11px] font-bold transition-colors', state(i) === 'done' ? 'bg-primary-600 text-white' : state(i) === 'current' ? 'bg-gold-400 text-primary-950 ring-2 ring-gold-200' : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500', canClick(i) ? 'cursor-pointer hover:opacity-80' : 'cursor-default']"
          :aria-current="state(i) === 'current' ? 'step' : undefined"
          @click="canClick(i) && emit('jump', i)">
          <Check v-if="state(i) === 'done'" :size="12" />
          <span v-else>{{ i + 1 }}</span>
        </button>
        <span :class="['text-xs', state(i) === 'current' ? 'font-semibold text-slate-800 dark:text-slate-200' : state(i) === 'done' ? 'text-slate-500 dark:text-slate-400' : 'text-slate-400 dark:text-slate-500']">
          {{ step }}
        </span>
      </li>
      <li v-if="i < steps.length - 1" class="hidden h-px w-6 bg-slate-200 sm:block dark:bg-slate-700" aria-hidden="true" />
    </template>
  </ol>
</template>
