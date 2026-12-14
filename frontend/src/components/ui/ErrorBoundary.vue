<script setup lang="ts">
/**
 * ErrorBoundary — isolates a subtree so a render error inside it shows a
 * localized recovery state instead of blanking the whole application.
 * Retry re-renders the subtree (local recovery, full page reload not needed).
 */
import { onErrorCaptured, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import ErrorState from '@/components/ui/ErrorState.vue'

const props = defineProps<{ title?: string }>()
const { t } = useI18n()
const failed = ref(false)
const retryKey = ref(0)

onErrorCaptured((err) => {
  console.error('[averro] boundary caught', err)
  failed.value = true
  return false
})

function retry() {
  failed.value = false
  retryKey.value++
}
</script>

<template>
  <ErrorState v-if="failed" :title="props.title ?? t('common.error')" :detail="t('common.errorHint')" @retry="retry" />
  <slot v-else :key="retryKey" />
</template>
