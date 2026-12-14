<script setup lang="ts">
/** OfflineState — shown when the browser drops connectivity. */
import { useI18n } from 'vue-i18n'
import { WifiOff } from 'lucide-vue-next'
import { useOnline } from '@/composables/useOnline'
import { useToastStore } from '@/stores/toast'
import Button from '@/components/ui/Button.vue'

const { t } = useI18n()
const emit = defineEmits<{ (e: 'retry'): void }>()
const { online } = useOnline()
const toast = useToastStore()

function onBack() {
  toast.info(t('offline.reconnected'))
  emit('retry')
}
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-amber-200 bg-amber-50/60 px-6 py-10 text-center dark:border-amber-900 dark:bg-amber-950/30">
    <span class="flex size-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300">
      <WifiOff class="size-6" aria-hidden="true" />
    </span>
    <p class="font-medium text-slate-700 dark:text-slate-200">{{ t('offline.title') }}</p>
    <p class="max-w-md text-sm text-slate-500 dark:text-slate-400">{{ t('offline.body') }}</p>
    <Button v-if="online" variant="outline" size="sm" @click="onBack">{{ t('common.retry') }}</Button>
  </div>
</template>
