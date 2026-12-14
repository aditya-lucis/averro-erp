<script setup lang="ts">
import { onErrorCaptured, onMounted, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import ToastHost from '@/components/ui/ToastHost.vue'
import ConfirmHost from '@/components/ui/ConfirmHost.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import { useAuthStore } from '@/stores/auth'

const { t } = useI18n()
const auth = useAuthStore()
const router = useRouter()

/* Session-expired event raised by the HTTP adapter (401 after refresh).
   Listener registered/unregistered with proper lifecycle (no leak). */
function onSessionExpired() {
  router.push({ name: 'login', query: { expired: '1' } })
}
onMounted(() => window.addEventListener('averro:session-expired', onSessionExpired))
onBeforeUnmount(() => window.removeEventListener('averro:session-expired', onSessionExpired))

/* Global render-error fallback: when a component tree throws during
   render, show a recoverable full-page error state instead of a blank
   screen. The Vue errorHandler in main.ts already notified the user. */
const fatal = ref<unknown>(null)
const renderKey = ref(0)
onErrorCaptured((err) => {
  fatal.value = err
  console.error('[averro] render error captured', err)
  return false // stop propagation — we render the fallback below
})
function recover() {
  fatal.value = null
  renderKey.value++
}
</script>

<template>
  <div class="min-h-screen">
    <ErrorState v-if="fatal" :title="t('common.error')" :detail="t('common.errorHint')" @retry="recover" />
    <template v-else>
      <RouterView :key="renderKey" />
      <ToastHost />
      <ConfirmHost />
      <p v-if="auth.isAuthenticated && $route.path !== '/login'" class="sr-only" aria-live="polite">{{ t('app.demoMode') }}</p>
    </template>
  </div>
</template>
