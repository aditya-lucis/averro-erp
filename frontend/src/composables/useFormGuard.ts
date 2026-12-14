/**
 * useFormGuard — centralized unsaved-changes protection:
 *  - window `beforeunload` when dirty (browser-native dialog);
 *  - router-leave interception with the global confirmation dialog
 *    (replaces ad-hoc window.confirm calls in module pages);
 *  - `markClean()` after successful save; auto-disarm on unmount.
 */
import { onBeforeUnmount, watch, type Ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useConfirm } from '@/composables/useConfirm'

export interface FormGuardOptions {
  /** Reactive dirty flag or getter. */
  dirty: Ref<boolean> | (() => boolean)
  /** Confirm dialog copy overrides. */
  title?: string
  body?: string
}

export function useFormGuard(opts: FormGuardOptions) {
  const { t } = useI18n()
  const confirm = useConfirm()

  const isDirty = (): boolean => (typeof opts.dirty === 'function' ? opts.dirty() : opts.dirty.value)

  let bypass = false
  /** Allow the next navigation without prompting (post-save redirect). */
  function markClean() {
    bypass = true
  }

  function onBeforeUnload(e: BeforeUnloadEvent) {
    if (isDirty()) e.preventDefault()
  }
  window.addEventListener('beforeunload', onBeforeUnload)
  onBeforeUnmount(() => window.removeEventListener('beforeunload', onBeforeUnload))

  onBeforeRouteLeave(async () => {
    if (bypass || !isDirty()) return true
    const res = await confirm.ask({
      title: opts.title ?? t('form.unsavedTitle'),
      body: opts.body ?? t('form.unsavedBody'),
      confirmLabel: t('form.discard'),
      cancelLabel: t('form.keepEditing'),
      danger: true,
    })
    if (res.ok) bypass = true
    return res.ok
  })

  /* Reset the bypass so the NEXT edit is guarded again after this leave. */
  watch(
    () => (typeof opts.dirty === 'function' ? opts.dirty() : opts.dirty.value),
    (v) => {
      if (v) bypass = false
    },
  )

  return { markClean, isDirty }
}
