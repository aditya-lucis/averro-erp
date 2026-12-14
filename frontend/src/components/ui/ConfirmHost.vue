<script setup lang="ts">
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Modal from './Modal.vue'
import Button from './Button.vue'
import Input from './Input.vue'
import { confirmState } from '@/composables/useConfirm'

const { t } = useI18n()
const reason = ref('')
const error = ref('')

watch(() => confirmState.open, (v) => {
  if (v) reason.value = ''
  error.value = ''
})

function close(ok: boolean) {
  const opts = confirmState.options
  if (ok && opts.reason && opts.reasonRequired && !reason.value.trim()) {
    error.value = t('approval.reasonRequired')
    return
  }
  confirmState.open = false
  confirmState.resolve?.({ ok, reason: reason.value.trim() || undefined })
  confirmState.resolve = null
}
</script>

<template>
  <Modal :open="confirmState.open" :title="confirmState.options.title" :description="confirmState.options.body"
    size="md" @close="close(false)">
    <div class="space-y-4">
      <p v-if="confirmState.options.danger" class="flex items-start gap-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-800 dark:bg-rose-950 dark:text-rose-200">
        <svg class="mt-0.5 size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
        </svg>
        <span>{{ $t('confirm.danger') }}</span>
      </p>
      <Input v-if="confirmState.options.reason" v-model="reason" type="textarea"
        :label="$t('approval.reason')" :placeholder="$t('approval.commentPlaceholder')"
        :required="confirmState.options.reasonRequired" :error="error" />
      <div class="flex justify-end gap-3">
        <Button variant="secondary" @click="close(false)">{{ confirmState.options.cancelLabel ?? $t('common.cancel') }}</Button>
        <Button :variant="confirmState.options.danger ? 'danger' : 'primary'" @click="close(true)">
          {{ confirmState.options.confirmLabel ?? $t('common.confirm') }}
        </Button>
      </div>
    </div>
  </Modal>
</template>
