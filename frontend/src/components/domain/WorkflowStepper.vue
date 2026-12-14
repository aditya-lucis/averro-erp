<script setup lang="ts">
/**
 * WorkflowStepper — document lifecycle visualization built on the canonical
 * status vocabulary (Stage 3 §7 / Stage 4 Doc 15). Shows the standard
 * DRAFT → … → terminal flow, marking where the document currently stands,
 * and which terminal states it may still reach.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { STATUS_LABELS } from '@/constants/statuses'
import { Check, ChevronRight, Dot } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    status: string
    /** Full lifecycle path (defaults to the standard flow). */
    steps?: string[]
  }>(),
  {},
)

const { locale } = useI18n()

const DEFAULT_FLOW = ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'POSTED']
const flow = computed(() => props.steps ?? DEFAULT_FLOW)

function label(status: string): string {
  const l = STATUS_LABELS[status]
  return l ? (locale.value === 'id' ? l.id : l.en) : status
}

const currentIndex = computed(() => {
  const i = flow.value.indexOf(props.status)
  return i === -1 && props.status === 'SUBMITTED' ? flow.value.indexOf('PENDING_APPROVAL') : i
})

function state(i: number): 'done' | 'current' | 'upcoming' {
  if (currentIndex.value === -1) return i === 0 ? 'current' : 'upcoming'
  if (i < currentIndex.value) return 'done'
  if (i === currentIndex.value) return 'current'
  return 'upcoming'
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-1.5">
    <template v-for="(step, i) in flow" :key="step">
      <span :class="['flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', state(i) === 'done' ? 'bg-primary-100 text-primary-800 dark:bg-primary-950/60 dark:text-primary-300' : state(i) === 'current' ? 'bg-gold-400/90 text-primary-950' : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500']"
        :aria-current="state(i) === 'current' ? 'step' : undefined">
        <Check v-if="state(i) === 'done'" :size="11" aria-hidden="true" />
        <Dot v-if="state(i) === 'current'" :size="12" aria-hidden="true" />
        {{ label(step) }}
      </span>
      <ChevronRight v-if="i < flow.length - 1" :size="11" class="text-slate-300 dark:text-slate-600" aria-hidden="true" />
    </template>
    <!-- Non-standard status shown as its own terminal chip -->
    <span v-if="currentIndex === -1" class="flex items-center gap-1.5 rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-800 dark:bg-violet-950 dark:text-violet-300">
      {{ label(status) }}
    </span>
  </div>
</template>
