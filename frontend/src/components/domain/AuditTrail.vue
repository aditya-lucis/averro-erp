<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { formatDate } from '@/utils/format'
import type { AuditEvent } from '@/types'

defineProps<{ events: AuditEvent[] }>()
const { locale } = useI18n()
const actionLabels: Record<string, { id: string; en: string }> = {
  CREATE: { id: 'Dibuat', en: 'Created' },
  UPDATE: { id: 'Diubah', en: 'Updated' },
  SUBMIT: { id: 'Diajukan', en: 'Submitted' },
  APPROVE: { id: 'Disetujui', en: 'Approved' },
  REJECT: { id: 'Ditolak', en: 'Rejected' },
  POST: { id: 'Diposting', en: 'Posted' },
  VOID: { id: 'Dibatalkan (Void)', en: 'Voided' },
  REVERSE: { id: 'Dibalik', en: 'Reversed' },
  MATCH: { id: 'Matching', en: 'Matched' },
  CANCEL: { id: 'Dibatalkan', en: 'Cancelled' },
}
</script>

<template>
  <ul class="space-y-2.5">
    <li v-for="(ev, i) in events" :key="i" class="flex gap-3 text-sm">
      <span class="w-24 shrink-0 text-xs text-slate-400 dark:text-slate-500">{{ formatDate(ev.at, true) }}</span>
      <span class="w-24 shrink-0 font-medium text-slate-600 dark:text-slate-300">
        {{ actionLabels[ev.action] ? (locale === 'id' ? actionLabels[ev.action].id : actionLabels[ev.action].en) : ev.action }}
      </span>
      <span class="w-32 shrink-0 truncate text-slate-500 dark:text-slate-400" :title="ev.actor">{{ ev.actor }}</span>
      <span v-if="ev.detail" class="min-w-0 flex-1 truncate text-xs italic text-slate-400">{{ ev.detail }}</span>
    </li>
    <li v-if="events.length === 0" class="text-sm text-slate-400">—</li>
  </ul>
</template>
