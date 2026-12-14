/**
 * Online/offline awareness with proper listener cleanup.
 * Used by OfflineState and available to any page that needs the flag.
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'

export function useOnline() {
  const online = ref(typeof navigator !== 'undefined' ? navigator.onLine : true)

  function wentOnline() {
    online.value = true
  }
  function wentOffline() {
    online.value = false
  }

  onMounted(() => {
    window.addEventListener('online', wentOnline)
    window.addEventListener('offline', wentOffline)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('online', wentOnline)
    window.removeEventListener('offline', wentOffline)
  })

  return { online }
}
