/** Global confirmation dialog composable (used for irreversible financial actions). */
import { reactive } from 'vue'

export interface ConfirmOptions {
  title: string
  body?: string
  danger?: boolean
  reason?: boolean
  reasonRequired?: boolean
  confirmLabel?: string
  cancelLabel?: string
}

interface ConfirmState {
  open: boolean
  options: ConfirmOptions
  resolve: ((v: { ok: boolean; reason?: string }) => void) | null
}

export const confirmState = reactive<ConfirmState>({
  open: false,
  options: {} as ConfirmOptions,
  resolve: null,
})

export function useConfirm() {
  function ask(options: ConfirmOptions): Promise<{ ok: boolean; reason?: string }> {
    confirmState.options = options
    confirmState.open = true
    return new Promise((resolve) => {
      confirmState.resolve = resolve
    })
  }
  return { ask }
}
