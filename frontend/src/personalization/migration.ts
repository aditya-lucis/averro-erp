/**
 * Personalization migrations — version folding and legacy-key adoption.
 * Rule: an unknown/corrupt payload never breaks startup; it normalizes to
 * defaults via schema.ts.
 */
import type { PersonalizationConfig } from './types'
import { PERSONALIZATION_SCHEMA_VERSION } from './types'

/** Latest schema version handled by this build. */
export const CURRENT_PREFS_VERSION = PERSONALIZATION_SCHEMA_VERSION

/**
 * Migrate a stored payload to the current version. v1 is the first schema,
 * so anything recognizable as v1 passes through; everything else is dropped
 * (schema normalization restores defaults).
 */
export function migrateStored(raw: unknown): Partial<PersonalizationConfig> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const obj = raw as Record<string, unknown>
  const version = typeof obj.version === 'number' ? obj.version : 0

  // Future versions downgraded by an older build: ignore (defaults win).
  if (version > CURRENT_PREFS_VERSION) return null
  // v1 (current) — use as-is; per-leaf normalization happens in schema.
  if (version === 1) return obj as Partial<PersonalizationConfig>
  // Unknown historical shape — drop to defaults.
  return null
}

/**
 * Fold the legacy pre-personalization localStorage keys (averro.theme,
 * averro.sidebar) into a v1 partial. Returns null when nothing to adopt.
 * One-time: the caller removes the legacy keys after adopting.
 */
export function legacyLocalStoragePartial(): Partial<PersonalizationConfig> | null {
  let theme: string | null = null
  let collapsed: boolean | null = null
  try {
    theme = localStorage.getItem('averro.theme')
    collapsed = localStorage.getItem('averro.sidebar') === 'collapsed'
  } catch {
    return null
  }
  const legacyTheme = localStorage.getItem('averro.theme')
  const legacySidebar = localStorage.getItem('averro.sidebar')
  if (!legacyTheme && !legacySidebar) return null

  const validThemes = new Set(['light', 'dark', 'system'])
  const partial: Partial<PersonalizationConfig> = {}
  if (theme && validThemes.has(theme)) {
    partial.theme = { preset: theme as 'light' | 'dark' | 'system' }
  }
  if (legacySidebar !== null) {
    partial.navigation = { layout: 'sidebar', collapsed, expandedGroups: [], customization: { order: [], hidden: [], pinned: [], groupMode: 'expandable', showIcons: true, personalGroups: [] } }
  }
  return Object.keys(partial).length ? partial : null
}
