/**
 * Theme & display application — the ONLY module that mutates document-level
 * presentation state (data attributes, CSS variables, the `.dark` class).
 * The personalization store calls into it; components never touch this.
 */
import { ref } from 'vue'
import { customThemeVars } from './color'
import type { CustomTheme } from '@/personalization/types'
import type { ThemePresetId, ThemeKind } from './presets'
import { presetKind } from './presets'

export interface ResolvedTheme {
  /** Concrete preset to apply ('system' already resolved). */
  id: Exclude<ThemePresetId, 'system'>
  kind: ThemeKind
  custom?: CustomTheme
}

/* ── Icon style (reactive singleton — consumed by Icon.vue) ────────── */

export const iconStroke = ref<2 | 2.5>(2)

/* ── System color scheme ───────────────────────────────────────────── */

const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches

export function resolveSystemTheme(): 'light' | 'dark' {
  return systemDark() ? 'dark' : 'light'
}

/** Subscribe to OS color-scheme changes (returns an unsubscriber). */
export function onSystemThemeChange(handler: () => void): () => void {
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  mq.addEventListener('change', handler)
  return () => mq.removeEventListener('change', handler)
}

/* ── Theme application ─────────────────────────────────────────────── */

const CUSTOM_VAR_KEYS = [
  ...Array.from({ length: 11 }, (_, i) => `--color-slate-${[50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950][i]}`),
  ...Array.from({ length: 11 }, (_, i) => `--color-primary-${[50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950][i]}`),
  ...Array.from({ length: 11 }, (_, i) => `--color-gold-${[50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950][i]}`),
  '--color-accent',
  '--color-white',
  '--color-black',
]

function clearCustomThemeVars() {
  const el = document.documentElement
  for (const key of CUSTOM_VAR_KEYS) el.style.removeProperty(key)
}

export function applyTheme(theme: { preset: ThemePresetId; custom?: CustomTheme }): ResolvedTheme {
  const resolvedId = theme.preset === 'system' ? resolveSystemTheme() : theme.preset
  const isCustom = resolvedId === 'custom'
  const kind: ThemeKind = isCustom ? (theme.custom?.kind ?? 'light') : presetKind(resolvedId)
  const el = document.documentElement

  clearCustomThemeVars()
  el.dataset.theme = resolvedId
  el.classList.toggle('dark', kind === 'dark')

  if (isCustom && theme.custom) {
    const vars = customThemeVars(theme.custom)
    for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v)
  }
  return { id: resolvedId, kind, custom: theme.custom }
}

/* ── Display / density / accessibility application ──────────────────── */

export interface DisplayInput {
  fontScale: number
  density: 'compact' | 'comfortable' | 'spacious'
  radius: 'none' | 'sharp' | 'standard' | 'rounded'
  cardStyle: 'elevated' | 'outlined' | 'flat'
  buttonStyle: 'standard' | 'pill'
  tableDensity: 'compact' | 'comfortable' | 'spacious'
  sidebarWidth: 'narrow' | 'default' | 'wide'
  contentWidth: 'standard' | 'wide' | 'full'
  animations: 'full' | 'minimal' | 'off'
  reducedMotion: boolean
  iconStyle: 'outline' | 'solid'
}

const MOTION_QUERY = '(prefers-reduced-motion: reduce)'

export function applyDisplay(d: DisplayInput) {
  const el = document.documentElement
  el.dataset.density = d.density
  el.dataset.radius = d.radius
  el.dataset.card = d.cardStyle
  el.dataset.button = d.buttonStyle
  el.dataset.table = d.tableDensity
  el.dataset.sidebarWidth = d.sidebarWidth
  el.dataset.contentWidth = d.contentWidth
  el.dataset.icon = d.iconStyle
  el.style.setProperty('--av-font-scale', String(d.fontScale))

  const osReduced = window.matchMedia(MOTION_QUERY).matches
  const motionOff = d.animations === 'off' || d.reducedMotion || (osReduced && d.animations !== 'full')
  el.dataset.animations = motionOff ? 'off' : d.animations
  el.dataset.reducedMotion = String(motionOff)

  iconStroke.value = d.iconStyle === 'solid' ? 2.5 : 2
}

/* ── Focus mode ────────────────────────────────────────────────────── */

export function applyFocusMode(enabled: boolean) {
  document.documentElement.dataset.focus = String(enabled)
}

/* ── Full startup application (also used by tests) ────────────────── */

export function applyAllToDocument(input: {
  theme: { preset: ThemePresetId; custom?: CustomTheme }
  display: DisplayInput
  focusMode: boolean
}): ResolvedTheme {
  const resolved = applyTheme(input.theme)
  applyDisplay(input.display)
  applyFocusMode(input.focusMode)
  return resolved
}
