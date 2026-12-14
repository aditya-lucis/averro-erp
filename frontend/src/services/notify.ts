/**
 * Programmatic notification service — the single entry point for
 * success / error / warning / info notifications, snackbars, sticky
 * alerts and confirmation dialogs. Usable from components, composables,
 * the HTTP adapter and the global error handler alike.
 */
import { useToastStore, type PushOptions, type ToastKind } from '@/stores/toast'
import { useConfirm, type ConfirmOptions } from '@/composables/useConfirm'

function store() {
  return useToastStore()
}

export interface NotifyParams {
  kind: ToastKind
  title: string
  detail?: string
  variant?: 'toast' | 'snackbar'
  /** 0 = sticky (never auto-dismiss). */
  duration?: number
  /** Dedup key — repeated pushes with the same key refresh one notification. */
  key?: string
  action?: { label: string; to?: string; onClick?: () => void }
}

export const notify = {
  /** Fire a notification (kind taken from params). */
  push(p: NotifyParams): void {
    store().push(p.kind, p.title, p.detail, { variant: p.variant, duration: p.duration, key: p.key, action: p.action })
  },
  success(title: string, detail?: string, opts?: PushOptions): void {
    store().success(title, detail, opts)
  },
  error(title: string, detail?: string, opts?: PushOptions): void {
    store().error(title, detail, opts)
  },
  warning(title: string, detail?: string, opts?: PushOptions): void {
    store().warning(title, detail, opts)
  },
  info(title: string, detail?: string, opts?: PushOptions): void {
    store().info(title, detail, opts)
  },
  dismissAll(): void {
    store().dismissAll()
  },
  /** Destructive-action confirmation (used for irreversible financial operations). */
  confirm(options: ConfirmOptions): Promise<{ ok: boolean; reason?: string }> {
    return useConfirm().ask(options)
  },
}
