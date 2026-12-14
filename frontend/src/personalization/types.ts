/**
 * Personalization configuration types — the typed contract for the entire
 * Adaptive UI engine. See docs/PERSONALIZATION_TYPES.md for the reference.
 *
 * Precedence (highest wins) when resolving the effective config:
 *   1. Explicit user preferences   (per-user persistence)
 *   2. Organization defaults       (per-company persistence)
 *   3. Application defaults        (APP_DEFAULTS in schema.ts)
 */
import type { ThemePresetId } from '@/theme/presets'
export type { ThemePresetId }

/* ── Theme ─────────────────────────────────────────────────────────── */

/** User-authored theme. All colors are hex strings (#rgb or #rrggbb). */
export interface CustomTheme {
  name: string
  kind: 'light' | 'dark'
  primary: string
  secondary: string
  accent: string
  background: string
  surface: string
  text: string
  border: string
  success: string
  warning: string
  error: string
  info: string
}

export interface ThemeConfig {
  preset: ThemePresetId
  custom?: CustomTheme
}

/* ── Navigation ────────────────────────────────────────────────────── */

export type NavLayoutId = 'sidebar' | 'topnav' | 'topnav-sidebar' | 'hybrid'

/** A user-created menu group. `items` references nav item keys. */
export interface PersonalNavGroup {
  key: string
  label: string
  items: string[]
}

export interface NavCustomization {
  /** Group order (keys); groups missing from the list keep registry order after these. */
  order: string[]
  /** Hidden group/item keys (within the user's permission set — never a security boundary). */
  hidden: string[]
  /** Pinned favorites (item keys) rendered in a dedicated section. */
  pinned: string[]
  /** expandable = accordion groups; always = all groups expanded. */
  groupMode: 'expandable' | 'always'
  showIcons: boolean
  personalGroups: PersonalNavGroup[]
}

export interface NavigationConfig {
  layout: NavLayoutId
  collapsed: boolean
  expandedGroups: string[]
  customization: NavCustomization
}

/* ── Navbar ────────────────────────────────────────────────────────── */

export interface NavbarConfig {
  /** Quick-access nav item keys shown in the navbar (max 5). */
  shortcuts: string[]
}

/* ── Right contextual panel ─────────────────────────────────────────── */

export type PanelWidgetId =
  | 'notifications'
  | 'approvals'
  | 'activities'
  | 'quick-actions'
  | 'favorites'
  | 'calendar'
  | 'recent-docs'

export interface RightPanelConfig {
  enabled: boolean
  /** Width in px, clamped to 300–440 at apply time. */
  width: number
  /** Visible widgets in render order; absent ids are hidden. */
  widgets: PanelWidgetId[]
}

/* ── Dashboard ─────────────────────────────────────────────────────── */

export type DashboardWidgetId =
  | 'financial-overview'
  | 'cash-flow'
  | 'revenue'
  | 'receivable'
  | 'payable'
  | 'payments'
  | 'inventory-summary'
  | 'purchase-overview'
  | 'sales-performance'
  | 'production-status'
  | 'hr-overview'
  | 'project-progress'
  | 'approval-tasks'
  | 'recent-activity'
  | 'quick-links'

export type WidgetSpan = 3 | 4 | 6 | 8 | 12
export type WidgetHeight = 'sm' | 'md' | 'lg'

export interface WidgetPlacement {
  id: DashboardWidgetId
  w: WidgetSpan
  h: WidgetHeight
}

export interface DashboardViewConfig {
  id: string
  name: string
  widgets: WidgetPlacement[]
}

export interface DashboardConfig {
  views: DashboardViewConfig[]
  activeViewId: string
}

/* ── Display & accessibility ────────────────────────────────────────── */

export type Density = 'compact' | 'comfortable' | 'spacious'
export type RadiusLevel = 'none' | 'sharp' | 'standard' | 'rounded'
export type CardStyle = 'elevated' | 'outlined' | 'flat'
export type ButtonStyle = 'standard' | 'pill'
export type SidebarWidth = 'narrow' | 'default' | 'wide'
export type ContentWidth = 'standard' | 'wide' | 'full'
export type AnimationLevel = 'full' | 'minimal' | 'off'
export type IconStyle = 'outline' | 'solid'

export interface DisplayConfig {
  /** 0.875 … 1.125 in 0.0625 steps (scales all rem-based UI). */
  fontScale: number
  density: Density
  radius: RadiusLevel
  cardStyle: CardStyle
  buttonStyle: ButtonStyle
  tableDensity: Density
  sidebarWidth: SidebarWidth
  contentWidth: ContentWidth
  animations: AnimationLevel
  /** Explicit reduced-motion override (in addition to the OS preference). */
  reducedMotion: boolean
  iconStyle: IconStyle
}

/* ── Workspace profiles ────────────────────────────────────────────── */

/** A named bundle of layout choices for quick switching. */
export interface WorkspaceProfile {
  id: string
  name: string
  themePreset: ThemePresetId
  navLayout: NavLayoutId
  density: Density
  dashboardViewId?: string
  rightPanel: boolean
}

/* ── Root ──────────────────────────────────────────────────────────── */

export interface PersonalizationConfig {
  /** Schema version — migrations live in migration.ts. */
  version: number
  theme: ThemeConfig
  navigation: NavigationConfig
  navbar: NavbarConfig
  rightPanel: RightPanelConfig
  dashboard: DashboardConfig
  display: DisplayConfig
  workspace: { profiles: WorkspaceProfile[] }
}

export const PERSONALIZATION_SCHEMA_VERSION = 1
