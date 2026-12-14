/**
 * Print utilities — print an HTML fragment through a hidden iframe so
 * the printed sheet does not include the app shell.
 */
import { useI18n } from 'vue-i18n'
import { useToastStore } from '@/stores/toast'

export function printHtml(title: string, bodyHtml: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const iframe = document.createElement('iframe')
    iframe.style.position = 'fixed'
    iframe.style.right = '0'
    iframe.style.bottom = '0'
    iframe.style.width = '0'
    iframe.style.height = '0'
    iframe.style.border = '0'
    document.body.appendChild(iframe)
    const doc = iframe.contentDocument
    if (!doc) {
      iframe.remove()
      reject(new Error('no document'))
      return
    }
    doc.open()
    doc.write(`<html><head><title>${title.replace(/[<>&]/g, '')}</title>
      <style>
        body { font-family: 'Inter', system-ui, sans-serif; color: #0f1e3f; margin: 24px; font-size: 12px; }
        h1 { font-size: 16px; margin: 0 0 4px; }
        table { border-collapse: collapse; width: 100%; margin-top: 12px; }
        th, td { border: 1px solid #cbd5e1; padding: 4px 8px; text-align: left; }
        th { background: #f1f5f9; font-size: 10px; text-transform: uppercase; }
        .num { text-align: right; font-variant-numeric: tabular-nums; }
        header { display: flex; justify-content: space-between; border-bottom: 2px solid #1d3a72; padding-bottom: 8px; }
        header span { font-size: 10px; color: #64748b; }
      </style></head><body>${bodyHtml}</body></html>`)
    doc.close()
    iframe.contentWindow?.focus()
    iframe.contentWindow?.print()
    setTimeout(() => {
      iframe.remove()
      resolve()
    }, 800)
  })
}

/** Print with localized toasts for success/failure. */
export async function printWithToast(title: string, bodyHtml: string): Promise<void> {
  const { t } = useI18n()
  const toast = useToastStore()
  try {
    await printHtml(title, bodyHtml)
  } catch {
    toast.error(t('print.failed'))
  }
}
