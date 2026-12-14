<script setup lang="ts">
/**
 * FinancialAmount — the canonical money display component.
 * IDR formatting (dot thousands, no decimals), signed tone (debit/credit),
 * accounting parentheses for negatives, em-dash for empty. All financial
 * tables/totals render through this component.
 */
import { computed } from 'vue'
import { formatIDR } from '@/utils/format'

const props = withDefaults(
  defineProps<{
    value: number | string | null | undefined
    /** Explicit tone overrides auto sign-detection. */
    tone?: 'auto' | 'positive' | 'negative' | 'neutral'
    accounting?: boolean
    /** Suffix like "IDR" or currency note. */
    suffix?: string
    bold?: boolean
    size?: 'sm' | 'md' | 'lg'
  }>(),
  { tone: 'auto', size: 'md' },
)

const text = computed(() => formatIDR(props.value, { accounting: props.accounting }))
const negative = computed(() => {
  if (props.tone !== 'auto') return props.tone === 'negative'
  const n = typeof props.value === 'string' ? Number(props.value) : props.value
  return Number.isFinite(n) && (n as number) < 0
})
const sizeClass = computed(() => (props.size === 'lg' ? 'text-lg' : props.size === 'sm' ? 'text-xs' : 'text-sm'))
</script>

<template>
  <span :class="['tnum font-medium', sizeClass, bold ? 'font-bold' : '', negative ? 'text-rose-600 dark:text-rose-400' : '']">
    {{ text }}<span v-if="suffix" class="ml-1 text-[10px] font-normal text-slate-400">{{ suffix }}</span>
  </span>
</template>
