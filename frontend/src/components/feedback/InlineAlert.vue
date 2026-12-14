<script setup lang="ts">
/**
 * InlineAlert — contextual alert for use INSIDE forms / cards
 * (success / warning / error / info), with an optional title & dismiss.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    kind: 'success' | 'warning' | 'error' | 'info'
    title?: string
    detail?: string
    dismissible?: boolean
  }>(),
  {},
)
const emit = defineEmits<{ (e: 'dismiss'): void }>()
const { t } = useI18n()

const icons = { success: CheckCircle2, warning: AlertTriangle, error: XCircle, info: Info }
const styles = {
  success: 'bg-emerald-50 text-emerald-900 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:ring-emerald-900',
  warning: 'bg-amber-50 text-amber-900 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-900',
  error: 'bg-rose-50 text-rose-900 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-200 dark:ring-rose-900',
  info: 'bg-primary-50 text-primary-900 ring-primary-200 dark:bg-primary-950/40 dark:text-primary-200 dark:ring-primary-900',
}
const icon = computed(() => icons[props.kind])
</script>

<template>
  <div :class="['flex items-start gap-3 rounded-xl p-3 ring-1 ring-inset text-sm', styles[kind]]" role="alert">
    <component :is="icon" class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
    <div class="min-w-0 flex-1">
      <p v-if="title" class="font-semibold">{{ title }}</p>
      <p v-if="detail" class="font-normal">{{ detail }}</p>
      <slot />
    </div>
    <button v-if="dismissible" type="button" class="shrink-0 rounded p-0.5 opacity-60 hover:opacity-100" :aria-label="t('common.close')" @click="emit('dismiss')">
      <X :size="14" />
    </button>
  </div>
</template>
