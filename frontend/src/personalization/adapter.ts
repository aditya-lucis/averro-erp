/**
 * Personalization persistence adapters.
 *
 * Contract (interface PersonalizationAdapter): load/save user preferences
 * plus organization defaults. Two implementations:
 *
 * · LocalStorageAdapter — per-user and per-company keys in localStorage.
 *   HONEST SCOPE: preferences persist on THIS DEVICE ONLY. The UI reflects
 *   this via `scope === 'local'`; nothing claims cross-device sync.
 *   No secrets or sensitive data are stored — only presentation choices.
 *
 * · HttpAdapter — the FastAPI contract (VITE_API_MODE=http):
 *     GET  iam/users/me/preferences   → { preferences: object | null }
 *     PUT  iam/users/me/preferences   ← { preferences: object }
 *     GET  iam/companies/:id/preferences → { preferences: object | null }
 *   The backend endpoints are documented in docs/PERSISTENCE_ADAPTER.md;
 *   until they ship, mock mode routes to the local adapter.
 */
import { api } from '@/api'
import { isMockMode } from '@/api'
import type { PersonalizationConfig } from './types'
import { legacyLocalStoragePartial, migrateStored } from './migration'

export interface PersonalizationAdapter {
  /** 'local' = device-only persistence, 'server' = synced per account. */
  readonly scope: 'local' | 'server'
  loadUser(userId: string): Promise<Partial<PersonalizationConfig> | null>
  saveUser(userId: string, config: PersonalizationConfig): Promise<void>
  clearUser(userId: string): Promise<void>
  loadOrgDefaults(companyId: string): Promise<Partial<PersonalizationConfig> | null>
}

const userKey = (userId: string) => `averro.prefs.u.${userId}`
const orgKey = (companyId: string) => `averro.prefs.org.${companyId}`

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function readPartial(key: string): Partial<PersonalizationConfig> | null {
  const migrated = migrateStored(readJson(key))
  return migrated
}

/* ── Local (device) adapter ─────────────────────────────────────────── */

export class LocalStorageAdapter implements PersonalizationAdapter {
  readonly scope = 'local' as const

  async loadUser(userId: string): Promise<Partial<PersonalizationConfig> | null> {
    const stored = readPartial(userKey(userId))
    if (stored) return stored
    // One-time adoption of the pre-personalization keys (averro.theme / .sidebar).
    const legacy = legacyLocalStoragePartial()
    if (legacy) {
      try {
        localStorage.removeItem('averro.theme')
        localStorage.removeItem('averro.sidebar')
      } catch {
        /* storage may be unavailable — defaults still work */
      }
    }
    return legacy
  }

  async saveUser(userId: string, config: PersonalizationConfig): Promise<void> {
    localStorage.setItem(userKey(userId), JSON.stringify(config))
  }

  async clearUser(userId: string): Promise<void> {
    localStorage.removeItem(userKey(userId))
  }

  async loadOrgDefaults(companyId: string): Promise<Partial<PersonalizationConfig> | null> {
    if (!companyId) return null
    return readPartial(orgKey(companyId))
  }
}

/* ── HTTP (FastAPI) adapter — active only when VITE_API_MODE=http ────── */

export class HttpAdapter implements PersonalizationAdapter {
  readonly scope = 'server' as const

  async loadUser(_userId: string): Promise<Partial<PersonalizationConfig> | null> {
    const res = await api.get<{ preferences: Record<string, unknown> | null }>('iam/users/me/preferences')
    return migrateStored(res.preferences)
  }

  async saveUser(_userId: string, config: PersonalizationConfig): Promise<void> {
    await api.put('iam/users/me/preferences', { body: { preferences: config } })
  }

  async clearUser(_userId: string): Promise<void> {
    await api.put('iam/users/me/preferences', { body: { preferences: null } })
  }

  async loadOrgDefaults(companyId: string): Promise<Partial<PersonalizationConfig> | null> {
    if (!companyId) return null
    const res = await api.get<{ preferences: Record<string, unknown> | null }>(`iam/companies/${companyId}/preferences`)
    return migrateStored(res.preferences)
  }
}

/** Select the adapter for the current API mode. */
export function createPersonalizationAdapter(): PersonalizationAdapter {
  return isMockMode ? new LocalStorageAdapter() : new HttpAdapter()
}
