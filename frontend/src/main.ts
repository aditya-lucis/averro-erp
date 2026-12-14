import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { VueQueryPlugin } from '@tanstack/vue-query'
import App from './App.vue'
import router from './router'
import { i18n } from './i18n'
import './styles/app.css'
import { notify } from './services/notify'
import { uuid } from './api/types'

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.use(i18n)
app.use(VueQueryPlugin, {
  queryClientConfig: {
    defaultOptions: {
      queries: {
        retry: 1,
        staleTime: 30_000,
        refetchOnWindowFocus: false,
      },
    },
  },
})

/* ── Global error handling ──────────────────────────────────────────
   Unexpected Vue component errors surface as ONE localized notification
   with a safe correlation ID. Stack traces / internals go to the
   console (developer) — never to the user. */
app.config.errorHandler = (err, _instance, info) => {
  const correlationId = uuid().slice(0, 8)
  console.error(`[averro] unhandled error (${correlationId}) [${info}]`, err)
  try {
    notify.error('Terjadi kesalahan tak terduga', `Kode referensi: ${correlationId}`, { key: 'global-error' })
  } catch {
    /* error handler itself must never throw */
  }
}

window.addEventListener('unhandledrejection', (event) => {
  // Quieten unhandled promise rejections that were already normalized
  // into user-facing notifications elsewhere; log for diagnostics only.
  console.error('[averro] unhandled rejection', event.reason)
})

app.mount('#app')
