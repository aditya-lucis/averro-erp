<script setup lang="ts">
/**
 * DocumentNumber — monospace document number with one-click copy
 * (localized toast) and an optional prefix label.
 */
import { computed } from 'vue'
import { Copy } from 'lucide-vue-next'
import { copyWithToast } from '@/utils/clipboard'

const props = withDefaults(
  defineProps<{
    number: string
    /** Optional prefix, e.g. "JV-2026-0001" already includes it. */
    label?: string
    clickable?: boolean
  }>(),
  {},
)
const shown = computed(() => props.number || '—')
</script>

<template>
  <button type="button" class="group inline-flex max-w-full items-center gap-1.5"
    :class="clickable === false ? 'cursor-default' : 'cursor-pointer'"
    :title="number ? $t('common.copy') : undefined"
    @click="number && copyWithToast(number)">
    <span v-if="label" class="text-xs text-slate-400">{{ label }}</span>
    <span class="truncate font-mono text-sm font-semibold text-primary-800 group-hover:text-primary-600 dark:text-primary-300 dark:group-hover:text-primary-200">{{ shown }}</span>
    <Copy v-if="number" :size="13" class="shrink-0 text-slate-300 opacity-0 transition-opacity group-hover:opacity-100 dark:text-slate-600" aria-hidden="true" />
  </button>
</template>
