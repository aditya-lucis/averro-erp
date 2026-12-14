/**
 * Clipboard operations with graceful fallback and localized feedback.
 */
import { useI18n } from 'vue-i18n'
import { useToastStore } from '@/stores/toast'

/** Copy text; resolves true on success. No credentials ever pass here. */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fall through to legacy path */
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  } catch {
    return false
  }
}

/** Copy + toast confirmation (used by DocumentNumber etc.). */
export async function copyWithToast(text: string): Promise<void> {
  const { t } = useI18n()
  const toast = useToastStore()
  const ok = await copyToClipboard(text)
  if (ok) toast.success(t('common.copied'), text.length > 60 ? `${text.slice(0, 60)}…` : text)
  else toast.error(t('common.error'))
}
