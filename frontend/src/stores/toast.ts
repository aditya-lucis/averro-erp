/**
 * Global notification store — single source for toasts & snackbars.
 * Features: success/error/warning/info kinds, dedup via `key`, sticky
 * notifications (duration 0), snackbar variant, optional action, pause on
 * hover, dismiss-all. Hosted globally by ToastHost in App.vue; every
 * module and the HTTP layer go through this one service.
 */
import { defineStore } from 'pinia'
import { ref } from 'vue'

export type ToastKind = 'success' | 'error' | 'info' | 'warning'
export type ToastVariant = 'toast' | 'snackbar'

export interface ToastAction {
  label: string
  /** In-app route to open when the action is clicked. */
  to?: string
  /** Arbitrary callback (used when `to` is not a route). */
  onClick?: () => void
}

export interface ToastItem {
  id: number
  kind: ToastKind
  title: string
  detail?: string
  /** Auto-dismiss after ms; 0 = sticky until closed. */
  duration: number
  variant: ToastVariant
  /** Dedup key — pushing again with the same key refreshes instead of stacking. */
  key?: string
  action?: ToastAction
}

export interface PushOptions {
  duration?: number
  variant?: ToastVariant
  key?: string
  action?: ToastAction
}

let seq = 0
const internals = new Map<number, { remaining: number; paused: boolean }>()

export const useToastStore = defineStore('toast', () => {
  const toasts = ref<ToastItem[]>([])
  let ticker: ReturnType<typeof setInterval> | null = null
  let last = Date.now()

  function ensureTicker() {
    if (ticker || toasts.value.length === 0) return
    last = Date.now()
    ticker = setInterval(() => {
      const now = Date.now()
      const delta = now - last
      last = now
      for (const t of [...toasts.value]) {
        if (t.duration <= 0) continue // sticky
        const st = internals.get(t.id)
        if (!st || st.paused) continue
        st.remaining -= delta
        if (st.remaining <= 0) dismiss(t.id)
      }
    }, 400)
  }

  function stopTicker() {
    if (ticker && toasts.value.length === 0) {
      clearInterval(ticker)
      ticker = null
    }
  }

  function push(kind: ToastKind, title: string, detail?: string, opts?: PushOptions): number {
    const duration = opts?.duration ?? (kind === 'error' ? 6000 : 4200)
    // Dedup: same key refreshes the existing notification instead of stacking.
    if (opts?.key) {
      const existing = toasts.value.find((t) => t.key === opts.key)
      if (existing) {
        existing.title = title
        existing.detail = detail
        existing.kind = kind
        existing.action = opts.action
        internals.set(existing.id, { remaining: duration, paused: false })
        return existing.id
      }
    }
    const id = ++seq
    toasts.value.push({ id, kind, title, detail, duration, variant: opts?.variant ?? 'toast', key: opts?.key, action: opts?.action })
    internals.set(id, { remaining: duration, paused: false })
    ensureTicker()
    return id
  }

  function dismiss(id: number) {
    toasts.value = toasts.value.filter((t) => t.id !== id)
    internals.delete(id)
    stopTicker()
  }

  function dismissAll() {
    toasts.value = []
    internals.clear()
    stopTicker()
  }

  function pause(id: number) {
    const st = internals.get(id)
    if (st) st.paused = true
  }

  function resume(id: number) {
    const st = internals.get(id)
    if (st) st.paused = false
  }

  return {
    toasts,
    push,
    dismiss,
    dismissAll,
    pause,
    resume,
    success: (t: string, d?: string, o?: PushOptions) => push('success', t, d, o),
    error: (t: string, d?: string, o?: PushOptions) => push('error', t, d, o),
    info: (t: string, d?: string, o?: PushOptions) => push('info', t, d, o),
    warning: (t: string, d?: string, o?: PushOptions) => push('warning', t, d, o),
  }
})
