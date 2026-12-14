<script setup lang="ts">
/**
 * ActivityFeed — vertical timeline of audit/activity events with actor,
 * action, detail and relative time. Used on document details & profiles.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { timeAgo } from '@/utils/format'
import type { AuditEvent } from '@/types'

const props = withDefaults(
  defineProps<{
    events: AuditEvent[]
    /** Show the timestamp column even when `at` is missing. */
    dense?: boolean
  }>(),
  {},
)
const { locale } = useI18n()

const sorted = computed(() => [...props.events].sort((a, b) => (a.at < b.at ? 1 : -1)))

function initials(actor: string): string {
  return actor
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
}
</script>

<template>
  <ol class="relative space-y-4 pl-2">
    <li v-for="(ev, i) in sorted" :key="`${ev.at}-${i}`" class="relative flex gap-3">
      <span v-if="i !== sorted.length - 1" class="absolute left-[13px] top-7 h-[calc(100%)] w-px bg-slate-100 dark:bg-slate-800" aria-hidden="true" />
      <span class="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-50 text-[10px] font-bold text-primary-700 dark:bg-primary-950/60 dark:text-primary-300">
        {{ initials(ev.actor) }}
      </span>
      <div class="min-w-0 flex-1 pb-1">
        <p class="text-sm text-slate-700 dark:text-slate-300">
          <span class="font-semibold">{{ ev.actor }}</span>
          <span class="text-slate-400"> · </span><span>{{ ev.action }}</span>
        </p>
        <p v-if="ev.detail" class="mt-0.5 truncate text-xs text-slate-400 dark:text-slate-500">{{ ev.detail }}</p>
        <p class="mt-0.5 text-[10px] text-slate-300 dark:text-slate-600">{{ timeAgo(ev.at, locale as 'id' | 'en') }}</p>
      </div>
    </li>
    <p v-if="sorted.length === 0" class="pl-2 text-sm text-slate-400">{{ $t('audit.noHistory') }}</p>
  </ol>
</template>
