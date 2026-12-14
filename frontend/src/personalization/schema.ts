/**
 * Personalization schema — zod validation, application defaults and the
 * precedence merge. Every layer is defensive: invalid or outdated data must
 * degrade to defaults and NEVER break application startup.
 */
import { z } from 'zod'
import { PERSONALIZATION_SCHEMA_VERSION, type CustomTheme, type PanelWidgetId, type PersonalizationConfig, type WidgetPlacement } from './types'

const PANEL_WIDGET_IDS = ['notifications', 'approvals', 'activities', 'quick-actions', 'favorites', 'calendar', 'recent-docs'] as const
const panelWidgetFilter = (arr: string[]): PanelWidgetId[] =>
  arr.filter((id): id is PanelWidgetId => (PANEL_WIDGET_IDS as readonly string[]).includes(id))

/* ── Custom theme defaults (shared with the settings Color builder) ── */

export const DEFAULT_CUSTOM_THEME: CustomTheme = {
  name: 'Custom',
  kind: 'light',
  primary: '#1d3a72',
  secondary: '#b98e33',
  accent: '#cfa84b',
  background: '#f1f5f9',
  surface: '#ffffff',
  text: '#334155',
  border: '#e2e8f0',
  success: '#059669',
  warning: '#b45309',
  error: '#e11d48',
  info: '#0284c7',
}

/* ── Application defaults (lowest precedence) ────────────────────────── */

export const APP_DEFAULTS: PersonalizationConfig = {
  version: PERSONALIZATION_SCHEMA_VERSION,
  theme: { preset: 'system' },
  navigation: {
    layout: 'sidebar',
    collapsed: false,
    expandedGroups: [],
    customization: {
      order: [],
      hidden: [],
      pinned: [],
      groupMode: 'expandable',
      showIcons: true,
      personalGroups: [],
    },
  },
  navbar: { shortcuts: [] },
  rightPanel: {
    enabled: false,
    width: 352,
    widgets: ['notifications', 'approvals', 'quick-actions', 'favorites'],
  },
  dashboard: {
    views: [
      {
        id: 'default',
        name: 'Utama',
        widgets: [
          { id: 'financial-overview', w: 8, h: 'md' },
          { id: 'approval-tasks', w: 4, h: 'md' },
          { id: 'cash-flow', w: 8, h: 'lg' },
          { id: 'recent-activity', w: 4, h: 'lg' },
          { id: 'sales-performance', w: 6, h: 'md' },
          { id: 'inventory-summary', w: 6, h: 'md' },
        ],
      },
    ],
    activeViewId: 'default',
  },
  display: {
    fontScale: 1,
    density: 'comfortable',
    radius: 'standard',
    cardStyle: 'elevated',
    buttonStyle: 'standard',
    tableDensity: 'comfortable',
    sidebarWidth: 'default',
    contentWidth: 'wide',
    animations: 'full',
    reducedMotion: false,
    iconStyle: 'outline',
  },
  workspace: { profiles: [] },
}

/* ── Zod schemas (per-leaf .catch → graceful degradation) ──────────── */

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const hex = (fallback: string) => z.string().regex(HEX).catch(fallback)

const clampNum = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

const customThemeSchema = z.object({
  name: z.string().max(40).catch(DEFAULT_CUSTOM_THEME.name),
  kind: z.enum(['light', 'dark']).catch('light'),
  primary: hex(DEFAULT_CUSTOM_THEME.primary),
  secondary: hex(DEFAULT_CUSTOM_THEME.secondary),
  accent: hex(DEFAULT_CUSTOM_THEME.accent),
  background: hex(DEFAULT_CUSTOM_THEME.background),
  surface: hex(DEFAULT_CUSTOM_THEME.surface),
  text: hex(DEFAULT_CUSTOM_THEME.text),
  border: hex(DEFAULT_CUSTOM_THEME.border),
  success: hex(DEFAULT_CUSTOM_THEME.success),
  warning: hex(DEFAULT_CUSTOM_THEME.warning),
  error: hex(DEFAULT_CUSTOM_THEME.error),
  info: hex(DEFAULT_CUSTOM_THEME.info),
})

const themeSchema = z.object({
  preset: z
    .enum(['light', 'dark', 'system', 'midnight', 'ocean', 'forest', 'graphite', 'sandstone', 'tidal', 'custom'])
    .catch('system'),
  custom: customThemeSchema
    .nullish()
    .catch(undefined)
    .transform((v) => v ?? undefined),
})

const navCustomizationSchema = z.object({
  order: z.array(z.string()).catch([]),
  hidden: z.array(z.string()).catch([]),
  pinned: z.array(z.string()).catch([]),
  groupMode: z.enum(['expandable', 'always']).catch('expandable'),
  showIcons: z.boolean().catch(true),
  personalGroups: z
    .array(z.object({ key: z.string(), label: z.string().max(40).catch('Grup'), items: z.array(z.string()).catch([]) }))
    .catch([]),
})

const navigationSchema = z.object({
  layout: z.enum(['sidebar', 'topnav', 'topnav-sidebar', 'hybrid']).catch('sidebar'),
  collapsed: z.boolean().catch(false),
  expandedGroups: z.array(z.string()).catch([]),
  customization: navCustomizationSchema.catch(APP_DEFAULTS.navigation.customization),
})

const rightPanelSchema = z.object({
  enabled: z.boolean().catch(false),
  width: z.number().catch(352).transform((v) => clampNum(v, 300, 440)),
  widgets: z.array(z.string()).catch([]).transform(panelWidgetFilter),
})

const widgetPlacementSchema = z.object({
  id: z.string(),
  w: z.union([z.literal(3), z.literal(4), z.literal(6), z.literal(8), z.literal(12)]).catch(6),
  h: z.enum(['sm', 'md', 'lg']).catch('md'),
})

const DASHBOARD_WIDGET_IDS = [
  'financial-overview', 'cash-flow', 'revenue', 'receivable', 'payable', 'payments',
  'inventory-summary', 'purchase-overview', 'sales-performance', 'production-status',
  'hr-overview', 'project-progress', 'approval-tasks', 'recent-activity', 'quick-links',
] as const
const widgetFilter = (arr: { id: string; w: 3 | 4 | 6 | 8 | 12; h: 'sm' | 'md' | 'lg' }[]): WidgetPlacement[] =>
  arr.filter((p): p is WidgetPlacement => (DASHBOARD_WIDGET_IDS as readonly string[]).includes(p.id))

const dashboardSchema = z.object({
  views: z
    .array(
      z.object({
        id: z.string(),
        name: z.string().max(48).catch('View'),
        widgets: z.array(widgetPlacementSchema).catch([]).transform(widgetFilter),
      }),
    )
    .min(1)
    .catch(APP_DEFAULTS.dashboard.views),
  activeViewId: z.string().catch('default'),
})

const displaySchema = z.object({
  fontScale: z.number().catch(1).transform((v) => clampNum(Math.round(v * 16) / 16, 0.875, 1.125)),
  density: z.enum(['compact', 'comfortable', 'spacious']).catch('comfortable'),
  radius: z.enum(['none', 'sharp', 'standard', 'rounded']).catch('standard'),
  cardStyle: z.enum(['elevated', 'outlined', 'flat']).catch('elevated'),
  buttonStyle: z.enum(['standard', 'pill']).catch('standard'),
  tableDensity: z.enum(['compact', 'comfortable', 'spacious']).catch('comfortable'),
  sidebarWidth: z.enum(['narrow', 'default', 'wide']).catch('default'),
  contentWidth: z.enum(['standard', 'wide', 'full']).catch('wide'),
  animations: z.enum(['full', 'minimal', 'off']).catch('full'),
  reducedMotion: z.boolean().catch(false),
  iconStyle: z.enum(['outline', 'solid']).catch('outline'),
})

const workspaceSchema = z.object({
  profiles: z
    .array(
      z.object({
        id: z.string(),
        name: z.string().max(48).catch('Profile'),
        themePreset: z.enum(['light', 'dark', 'system', 'midnight', 'ocean', 'forest', 'graphite', 'sandstone', 'tidal', 'custom']).catch('system'),
        navLayout: z.enum(['sidebar', 'topnav', 'topnav-sidebar', 'hybrid']).catch('sidebar'),
        density: z.enum(['compact', 'comfortable', 'spacious']).catch('comfortable'),
        dashboardViewId: z.string().nullish().catch(undefined).transform((v) => v ?? undefined),
        rightPanel: z.boolean().catch(false),
      }),
    )
    .catch([]),
})

export const personalizationSchema = z.object({
  version: z.number().int().nonnegative().catch(0),
  theme: themeSchema.catch(APP_DEFAULTS.theme),
  navigation: navigationSchema.catch(APP_DEFAULTS.navigation),
  navbar: z.object({ shortcuts: z.array(z.string()).catch([]) }).catch(APP_DEFAULTS.navbar),
  rightPanel: rightPanelSchema.catch(APP_DEFAULTS.rightPanel),
  dashboard: dashboardSchema.catch(APP_DEFAULTS.dashboard),
  display: displaySchema.catch(APP_DEFAULTS.display),
  workspace: workspaceSchema.catch(APP_DEFAULTS.workspace),
})

/* ── Normalization & precedence ─────────────────────────────────────── */

/**
 * Validate & normalize any unknown payload into a safe config. Invalid
 * fields fall back per-leaf; a non-object yields full defaults. Corrupt
 * data can never crash startup.
 */
export function normalizeConfig(raw: unknown): PersonalizationConfig {
  const input = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
  const parsed = personalizationSchema.parse(input)
  // The active dashboard view must reference an existing view.
  if (!parsed.dashboard.views.some((v) => v.id === parsed.dashboard.activeViewId)) {
    parsed.dashboard.activeViewId = parsed.dashboard.views[0]?.id ?? 'default'
  }
  if (parsed.dashboard.views.length === 0) {
    parsed.dashboard = cloneJson(APP_DEFAULTS.dashboard)
  }
  return { ...parsed, version: PERSONALIZATION_SCHEMA_VERSION }
}

/**
 * Deep clone for personalization data. The config is always plain JSON-safe
 * data (zod-validated: strings/numbers/booleans/arrays/plain objects), so a
 * JSON round-trip is exact AND — unlike structuredClone — it also accepts the
 * reactive proxies produced by Pinia store views.
 */
export function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

/** Deep-merge plain objects (arrays and scalars are replaced; undefined skipped). */
export function deepMerge<T>(base: T, override: unknown): T {
  if (override === undefined || override === null) return base
  if (Array.isArray(base) || Array.isArray(override) || typeof base !== 'object' || typeof override !== 'object') {
    return override as T
  }
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) }
  for (const [k, v] of Object.entries(override as Record<string, unknown>)) {
    const b = out[k]
    out[k] = b !== undefined && typeof b === 'object' && b !== null && !Array.isArray(b) && typeof v === 'object' && v !== null && !Array.isArray(v)
      ? deepMerge(b, v)
      : v
  }
  return out as T
}

/**
 * Precedence merge: application defaults ← organization defaults ← user
 * preferences. Partial layers only override the fields they define.
 */
export function mergePrecedence(app: PersonalizationConfig, org: Partial<PersonalizationConfig> | null, user: Partial<PersonalizationConfig> | null): PersonalizationConfig {
  return normalizeConfig(deepMerge(deepMerge(app, org), user))
}
