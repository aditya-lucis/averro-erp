<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { STATUS_BADGE_CLASS, STATUS_LABELS } from '@/constants/statuses'

const props = defineProps<{ status: string; short?: boolean }>()
const { locale } = useI18n()
const cls = computed(() => STATUS_BADGE_CLASS[props.status] ?? STATUS_BADGE_CLASS.DRAFT)
const label = computed(() => {
  const l = STATUS_LABELS[props.status]
  return l ? (locale.value === 'id' ? l.id : l.en) : props.status
})
</script>

<template>
  <span :class="['inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap', cls]" :title="label">
    <span v-if="!short" class="size-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
    {{ label }}
  </span>
</template>
