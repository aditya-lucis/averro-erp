<script setup lang="ts">
/**
 * LifecycleTracker — shows a document's current status plus the transitions
 * the canonical vocabulary allows from here (STATUS_TRANSITIONS, Stage 3 §7).
 * Read-only informational (the backend enforces the real state machine).
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowRight } from 'lucide-vue-next'
import { STATUS_LABELS, STATUS_TRANSITIONS } from '@/constants/statuses'
import StatusBadge from '@/components/ui/StatusBadge.vue'

const props = defineProps<{ status: string }>()
const { locale } = useI18n()

const nexts = computed(() => STATUS_TRANSITIONS[props.status] ?? [])
function label(status: string): string {
  const l = STATUS_LABELS[status]
  return l ? (locale.value === 'id' ? l.id : l.en) : status
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <StatusBadge :status="status" />
    <template v-if="nexts.length">
      <span class="flex items-center gap-2 text-xs text-slate-400">
        <ArrowRight :size="13" aria-hidden="true" />
        {{ $t('common.next') }}:
      </span>
      <span v-for="n in nexts" :key="n"
        class="rounded-full bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-500 ring-1 ring-inset ring-slate-200 dark:bg-slate-800/60 dark:text-slate-400 dark:ring-slate-700">
        {{ label(n) }}
      </span>
    </template>
    <p v-else class="text-[11px] italic text-slate-400 dark:text-slate-500">{{ $t('approval.noApprovals') }}</p>
  </div>
</template>
