/**
 * useHotkeys — declarative keyboard shortcuts with automatic cleanup.
 * Keys: 'mod' = Ctrl on Windows/Linux / Cmd on macOS (meta).
 * Usage:
 *   const { register } = useHotkeys()
 *   register({ 'mod+k': openPalette, 'mod+/': () => help() })
 */
import { onBeforeUnmount, onMounted } from 'vue'

export type HotkeyMap = Record<string, (e: KeyboardEvent) => void>

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)

function matches(binding: string, e: KeyboardEvent): boolean {
  const parts = binding.toLowerCase().split('+').map((p) => p.trim())
  const key = parts[parts.length - 1]
  const needMod = parts.includes('mod')
  const needShift = parts.includes('shift')
  const needAlt = parts.includes('alt')
  const mod = isMac ? e.metaKey : e.ctrlKey
  if (Boolean(needMod) !== Boolean(mod)) return false
  if (Boolean(needShift) !== Boolean(e.shiftKey)) return false
  if (Boolean(needAlt) !== Boolean(e.altKey)) return false
  if (['shift', 'alt', 'mod', 'ctrl', 'meta'].includes(key)) return false
  return e.key.toLowerCase() === key
}

export function useHotkeys() {
  const bindings: HotkeyMap = {}

  function register(map: HotkeyMap) {
    Object.assign(bindings, map)
  }

  function unregister(keys: string[]) {
    for (const k of keys) delete bindings[k]
  }

  function onKeydown(e: KeyboardEvent) {
    for (const [binding, handler] of Object.entries(bindings)) {
      if (matches(binding, e)) {
        e.preventDefault()
        handler(e)
        return
      }
    }
  }

  onMounted(() => window.addEventListener('keydown', onKeydown))
  onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))

  return { register, unregister }
}
