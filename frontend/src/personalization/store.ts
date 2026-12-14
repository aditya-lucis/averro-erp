/**
 * Personalization store — the single source of truth for theme, navigation
 * layout, right panel, dashboard layout and display preferences.
 *
 * Lifecycle: AppShell calls load(userId, companyId) once after auth; every
 * mutation applies LIVE to the document (preview), Save persists, Discard
 * reverts to the last saved state. Navigation visibility changes NEVER
 * affect authorization — route guards and the backend remain authoritative.
 */
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { APP_DEFAULTS, cloneJson, deepMerge, mergePrecedence, normalizeConfig } from './schema'
import { createPersonalizationAdapter, type PersonalizationAdapter } from './adapter'
import type { DashboardViewConfig, PersonalizationConfig, PanelWidgetId, ThemePresetId, WorkspaceProfile, WidgetPlacement, NavLayoutId } from './types'
import { applyAllToDocument, applyFocusMode, onSystemThemeChange, type ResolvedTheme } from '@/theme/apply'
import { notify } from '@/services/notify'

export type ConfigPatch = Record<string, unknown>

export const usePersonalizationStore = defineStore('personalization', () => {
  /* ── State ───────────────────────────────────────────────────────── */
  const config = ref<PersonalizationConfig>(cloneJson(APP_DEFAULTS))
  const saved = ref<PersonalizationConfig>(cloneJson(APP_DEFAULTS))
  const resolvedTheme = ref<ResolvedTheme>({ id: 'light', kind: 'light' })
  const focusMode = ref(false)
  const scope = ref<'local' | 'server'>('local')
  const loaded = ref(false)
  const loading = ref(false)
  const userId = ref<string | null>(null)
  const companyId = ref<string | null>(null)

  let adapter: PersonalizationAdapter | null = null
  let unlistenSystem: (() => void) | null = null
  let orgPartial: Partial<PersonalizationConfig> | null = null

  const dirty = computed(() => JSON.stringify(config.value) !== JSON.stringify(saved.value))
  const activeDashboardView = computed<DashboardViewConfig>(
    () => config.value.dashboard.views.find((v) => v.id === config.value.dashboard.activeViewId) ?? config.value.dashboard.views[0],
  )

  /* ── Load / persist ──────────────────────────────────────────────── */

  /** Apply the current config to the document (live preview). */
  function apply() {
    resolvedTheme.value = applyAllToDocument({
      theme: { preset: config.value.theme.preset, custom: config.value.theme.custom },
      display: config.value.display,
      focusMode: focusMode.value,
    })
  }

  async function load(uid: string, cid: string | null) {
    if (loaded.value || loading.value) return
    loading.value = true
    userId.value = uid
    companyId.value = cid
    adapter ??= createPersonalizationAdapter()
    scope.value = adapter.scope
    try {
      const [userPartial, org] = await Promise.all([
        adapter.loadUser(uid).catch(() => null),
        cid ? adapter.loadOrgDefaults(cid).catch(() => null) : Promise.resolve(null),
      ])
      orgPartial = org
      const merged = mergePrecedence(APP_DEFAULTS, orgPartial, userPartial)
      // Preserve transient UI state that legitimate components (e.g. the Sidebar
      // accordion auto-expand watch, which fires immediately on mount) may have
      // written before this async load finished. Without this, `load()` would
      // replace the working config and silently collapse the expanded group.
      // Keeping config and the saved snapshot in sync also prevents the auto
      // expansion from surfacing as a phantom "unsaved changes" dirty state.
      merged.navigation.expandedGroups = Array.from(
        new Set([
          ...merged.navigation.expandedGroups,
          ...config.value.navigation.expandedGroups,
        ]),
      )
      config.value = merged
      saved.value = cloneJson(merged)
      apply()
      // Follow OS color-scheme changes while on the `system` preset.
      unlistenSystem?.()
      unlistenSystem = onSystemThemeChange(() => {
        if (config.value.theme.preset === 'system') apply()
      })
      loaded.value = true
    } finally {
      loading.value = false
    }
  }

  async function save() {
    if (!adapter || !userId.value) return
    try {
      await adapter.saveUser(userId.value, config.value)
      saved.value = cloneJson(config.value)
    } catch {
      notify.error('Gagal menyimpan preferensi', 'Preferensi tetap aktif di sesi ini; coba simpan ulang.', { key: 'prefs-save' })
    }
  }

  function discard() {
    config.value = cloneJson(saved.value)
    apply()
  }

  async function resetAll() {
    const fresh = normalizeConfig(deepMerge(cloneJson(APP_DEFAULTS), orgPartial))
    config.value = fresh
    apply()
    await save()
  }

  /* ── Generic mutation (live preview + dirty) ──────────────────────── */

  function patch(p: ConfigPatch) {
    config.value = normalizeConfig(deepMerge(config.value, p))
    apply()
  }

  /* ── Theme ────────────────────────────────────────────────────────── */

  function setTheme(preset: ThemePresetId, custom?: PersonalizationConfig['theme']['custom']) {
    patch({ theme: { preset, custom: custom ?? (preset === 'custom' ? config.value.theme.custom : undefined) } })
  }

  /* ── Navigation ──────────────────────────────────────────────────── */

  function setNavLayout(layout: NavLayoutId) {
    patch({ navigation: { layout } })
  }

  function toggleSidebarCollapsed() {
    patch({ navigation: { collapsed: !config.value.navigation.collapsed } })
  }

  function setSidebarCollapsed(v: boolean) {
    patch({ navigation: { collapsed: v } })
  }

  function togglePinned(itemKey: string) {
    const c = config.value.navigation.customization
    patch({ navigation: { customization: { pinned: c.pinned.includes(itemKey) ? c.pinned.filter((k) => k !== itemKey) : [...c.pinned, itemKey] } } })
  }

  function toggleHiddenNav(key: string) {
    const c = config.value.navigation.customization
    patch({ navigation: { customization: { hidden: c.hidden.includes(key) ? c.hidden.filter((k) => k !== key) : [...c.hidden, key] } } })
  }

  function setNavGroupOrder(order: string[]) {
    patch({ navigation: { customization: { order } } })
  }

  function setExpandedGroups(keys: string[]) {
    patch({ navigation: { expandedGroups: keys } })
  }

  function resetNavCustomization() {
    patch({
      navigation: {
        customization: cloneJson(APP_DEFAULTS.navigation.customization),
        layout: 'sidebar',
        collapsed: false,
      },
    })
  }

  function addPersonalGroup(label: string, items: string[]) {
    const c = config.value.navigation.customization
    const key = `pg-${Date.now().toString(36)}`
    patch({ navigation: { customization: { personalGroups: [...c.personalGroups, { key, label, items }] } } })
    return key
  }

  function removePersonalGroup(key: string) {
    const c = config.value.navigation.customization
    patch({ navigation: { customization: { personalGroups: c.personalGroups.filter((g) => g.key !== key) } } })
  }

  function renamePersonalGroup(key: string, label: string) {
    const c = config.value.navigation.customization
    patch({ navigation: { customization: { personalGroups: c.personalGroups.map((g) => (g.key === key ? { ...g, label } : g)) } } })
  }

  /* ── Navbar ──────────────────────────────────────────────────────── */

  function setNavbarShortcuts(keys: string[]) {
    patch({ navbar: { shortcuts: keys.slice(0, 5) } })
  }

  /* ── Right panel ─────────────────────────────────────────────────── */

  function setPanelEnabled(v: boolean) {
    patch({ rightPanel: { enabled: v } })
  }

  function setPanelWidth(w: number) {
    patch({ rightPanel: { width: Math.min(440, Math.max(300, Math.round(w))) } })
  }

  function setPanelWidgets(ids: PanelWidgetId[]) {
    patch({ rightPanel: { widgets: ids } })
  }

  /* ── Dashboard ───────────────────────────────────────────────────── */

  function setActiveDashboardView(id: string) {
    patch({ dashboard: { activeViewId: id } })
  }

  function patchDashboardWidgets(viewId: string, widgets: WidgetPlacement[]) {
    const views = config.value.dashboard.views.map((v) => (v.id === viewId ? { ...v, widgets } : v))
    patch({ dashboard: { views } })
  }

  function upsertDashboardView(view: DashboardViewConfig) {
    const exists = config.value.dashboard.views.some((v) => v.id === view.id)
    const views = exists
      ? config.value.dashboard.views.map((v) => (v.id === view.id ? view : v))
      : [...config.value.dashboard.views, view]
    patch({ dashboard: { views, activeViewId: view.id } })
  }

  function removeDashboardView(id: string) {
    if (config.value.dashboard.views.length <= 1) return
    const views = config.value.dashboard.views.filter((v) => v.id !== id)
    const activeViewId = config.value.dashboard.activeViewId === id ? views[0].id : config.value.dashboard.activeViewId
    patch({ dashboard: { views, activeViewId } })
  }

  function renameDashboardView(id: string, name: string) {
    const views = config.value.dashboard.views.map((v) => (v.id === id ? { ...v, name } : v))
    patch({ dashboard: { views } })
  }

  function resetDashboardView(id: string) {
    const def = APP_DEFAULTS.dashboard.views[0]
    const views = config.value.dashboard.views.map((v) => (v.id === id ? { ...v, widgets: cloneJson(def.widgets) } : v))
    patch({ dashboard: { views } })
  }

  /* ── Workspace profiles ──────────────────────────────────────────── */

  function applyWorkspaceProfile(p: WorkspaceProfile) {
    patch({
      theme: { preset: p.themePreset },
      navigation: { layout: p.navLayout },
      display: { density: p.density },
      rightPanel: { enabled: p.rightPanel },
      ...(p.dashboardViewId ? { dashboard: { activeViewId: p.dashboardViewId } } : {}),
    })
  }

  function saveCurrentAsProfile(name: string): WorkspaceProfile {
    const c = config.value
    const profile: WorkspaceProfile = {
      id: `wp-${Date.now().toString(36)}`,
      name,
      themePreset: c.theme.preset,
      navLayout: c.navigation.layout,
      density: c.display.density,
      dashboardViewId: c.dashboard.activeViewId,
      rightPanel: c.rightPanel.enabled,
    }
    patch({ workspace: { profiles: [...c.workspace.profiles, profile] } })
    return profile
  }

  function deleteWorkspaceProfile(id: string) {
    patch({ workspace: { profiles: config.value.workspace.profiles.filter((p) => p.id !== id) } })
  }

  /* ── Focus mode (ephemeral) ──────────────────────────────────────── */

  function toggleFocusMode() {
    focusMode.value = !focusMode.value
    applyFocusMode(focusMode.value)
  }

  return {
    config,
    saved,
    resolvedTheme,
    focusMode,
    scope,
    loaded,
    loading,
    dirty,
    activeDashboardView,
    load,
    save,
    discard,
    resetAll,
    patch,
    setTheme,
    setNavLayout,
    toggleSidebarCollapsed,
    setSidebarCollapsed,
    togglePinned,
    toggleHiddenNav,
    setNavGroupOrder,
    setExpandedGroups,
    resetNavCustomization,
    addPersonalGroup,
    removePersonalGroup,
    renamePersonalGroup,
    setNavbarShortcuts,
    setPanelEnabled,
    setPanelWidth,
    setPanelWidgets,
    setActiveDashboardView,
    patchDashboardWidgets,
    upsertDashboardView,
    removeDashboardView,
    renameDashboardView,
    resetDashboardView,
    applyWorkspaceProfile,
    saveCurrentAsProfile,
    deleteWorkspaceProfile,
    toggleFocusMode,
  }
})
