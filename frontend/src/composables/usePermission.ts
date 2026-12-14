/**
 * usePermission — reactive RBAC checks on top of the auth store.
 * (UX affordance only — the FastAPI backend remains the security boundary.)
 */
import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'

export function usePermission() {
  const auth = useAuthStore()

  /** Single permission check (reactive on the session). */
  const can = (permission: string | string[]): boolean => auth.can(permission)

  /** All listed permissions required. */
  function canAll(permissions: string[]): boolean {
    return permissions.every((p) => auth.can(p))
  }

  /** Any of the listed permissions suffices. */
  function canAny(permissions: string[]): boolean {
    return permissions.some((p) => auth.can(p))
  }

  /** Computed for template usage. */
  function computedCan(permission: string | string[]) {
    return computed(() => auth.can(permission))
  }

  return { can, canAll, canAny, computedCan, permissions: auth.permissions }
}
