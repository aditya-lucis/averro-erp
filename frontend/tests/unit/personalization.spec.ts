/**
 * Adaptive UI & Personalization — unit tests.
 * Covers: theme color science (ramps, WCAG contrast), custom theme variable
 * generation, schema normalization & precedence, stored-payload migrations,
 * the localStorage adapter, and the Pinia store lifecycle (live preview,
 * dirty/save/discard, document application).
 */
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

/* jsdom lacks matchMedia — install a plain-function stub. (NOT vi.fn: the
   project vitest config runs `restoreMocks: true`, which would strip the
   mockImplementation before every test.) */
beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  })
})

import {
  parseHex, toHex, contrast, luminance, ensureContrast, brandRamp,
  neutralRampDark, neutralRampLight, customThemeVars, isValidHex, mix,
} from '@/theme/color'
import { APP_DEFAULTS, DEFAULT_CUSTOM_THEME, normalizeConfig, mergePrecedence, deepMerge } from '@/personalization/schema'
import { migrateStored, legacyLocalStoragePartial } from '@/personalization/migration'
import { LocalStorageAdapter } from '@/personalization/adapter'
import { usePersonalizationStore } from '@/personalization/store'
import type { CustomTheme, PersonalizationConfig } from '@/personalization/types'

/* ────────────────────────────────────────────────────────────────────
 * A. Color science
 * ──────────────────────────────────────────────────────────────────── */

describe('Warna — parsing & konversi', () => {
  it('parseHex menerima 3 dan 6 digit', () => {
    expect(parseHex('#fff')).toEqual({ r: 255, g: 255, b: 255 })
    expect(parseHex('#1d3a72')).toEqual({ r: 29, g: 58, b: 114 })
    expect(parseHex('1d3a72')).toEqual({ r: 29, g: 58, b: 114 })
  })
  it('parseHex mengembalikan hitam untuk input tidak valid (defensif)', () => {
    expect(parseHex('nope')).toEqual({ r: 0, g: 0, b: 0 })
  })
  it('toHex membatasi 0..1 dan menghasilkan 6 digit', () => {
    expect(toHex({ r: 0, g: 0.5, b: 1 })).toBe('#0080ff')
    expect(toHex({ r: -1, g: 2, b: 0.5 })).toBe('#00ff80')
  })
  it('isValidHex menerima bentuk valid saja', () => {
    expect(isValidHex('#abc')).toBe(true)
    expect(isValidHex('#A1B2C3')).toBe(true)
    expect(isValidHex('#12345')).toBe(false)
    expect(isValidHex('blue')).toBe(false)
  })
  it('mix mencampur linear (t=0 → a, t=1 → b)', () => {
    expect(mix('#000000', '#ffffff', 0)).toBe('#000000')
    expect(mix('#000000', '#ffffff', 1)).toBe('#ffffff')
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080')
  })
})

describe('Kontras WCAG', () => {
  it('hitam vs putih = 21:1', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 1)
  })
  it('warna identik = 1:1', () => {
    expect(contrast('#3a61a6', '#3a61a6')).toBe(1)
  })
  it('luminance putih = 1 dan hitam = 0', () => {
    expect(luminance('#ffffff')).toBeCloseTo(1, 5)
    expect(luminance('#000000')).toBeCloseTo(0, 5)
  })
  it('ensureContrast menggelapkan sampai memenuhi target', () => {
    const light = '#cccccc' // kontras ~1.6 vs putih
    const fixed = ensureContrast(light, '#ffffff', 4.5)
    expect(contrast(fixed, '#ffffff')).toBeGreaterThanOrEqual(4.4) // toleransi langkah 0.06
    expect(ensureContrast('#111111', '#ffffff', 4.5)).toBe('#111111') // sudah lolos → tak berubah
  })
})

describe('brandRamp — ramp 11 langkah dengan penjaga kontras', () => {
  it('menghasilkan tepat 11 warna valid', () => {
    const ramp = brandRamp('#1d3a72')
    expect(ramp).toHaveLength(11)
    for (const c of ramp) expect(isValidHex(c)).toBe(true)
  })
  it('tombol (600/700) memenuhi AA untuk teks putih', () => {
    const ramp = brandRamp('#1d3a72')
    expect(contrast(ramp[6]!, '#ffffff')).toBeGreaterThanOrEqual(4.5)
    expect(contrast(ramp[7]!, '#ffffff')).toBeGreaterThanOrEqual(4.5)
  })
  it('focus ring (500) terlihat di atas putih (≥3)', () => {
    expect(contrast(brandRamp('#1d3a72')[5]!, '#ffffff')).toBeGreaterThanOrEqual(3)
  })
  it('juga bekerja untuk warna dasar sangat terang', () => {
    const ramp = brandRamp('#7dd3fc') // sky-300 — sangat terang
    expect(contrast(ramp[6]!, '#ffffff')).toBeGreaterThanOrEqual(4.5)
  })
})

describe('Neutral ramps + customThemeVars', () => {
  const bg = '#020617', surface = '#0f172a', text = '#e2e8f0', border = '#334155'

  it('neutralRampDark memetakan peran: 900=surface, 950=bg, 700=border', () => {
    const ramp = neutralRampDark(bg, surface, text, border)
    expect(ramp).toHaveLength(11)
    expect(ramp[9]).toBe(surface)
    expect(ramp[10]).toBe(bg)
    expect(ramp[7]).toBe(border) // step 700 — border
  })
  it('neutralRampLight memetakan peran: 100=bg, 200=border, 700=text', () => {
    const lightBg = '#f1f5f9', lightText = '#334155', lightBorder = '#e2e8f0'
    const ramp = neutralRampLight(lightBg, '#ffffff', lightText, lightBorder)
    expect(ramp).toHaveLength(11)
    expect(ramp[1]).toBe(lightBg)
    expect(ramp[2]).toBe(lightBorder)
    expect(ramp[7]).toBe(lightText)
  })
  it('customThemeVars menghasilkan variabel CSS per ramp + aksen', () => {
    const vars = customThemeVars(DEFAULT_CUSTOM_THEME)
    expect(vars['--color-primary-500']).toBeTruthy()
    // Tema default bertipe light → 100 = background, 950 = netral tergelap.
    expect(vars['--color-slate-100']).toBe(DEFAULT_CUSTOM_THEME.background)
    expect(vars['--color-gold-100']).toBeTruthy()
    expect(vars['--color-accent']).toBe(DEFAULT_CUSTOM_THEME.accent)
    expect(vars['--color-white']).toBe(DEFAULT_CUSTOM_THEME.surface)
  })
  it('sidebar custom tetap gelap: primary-950 kontras kuat vs teks putih', () => {
    const vars = customThemeVars(DEFAULT_CUSTOM_THEME)
    expect(contrast(vars['--color-primary-950']!, '#ffffff')).toBeGreaterThanOrEqual(9)
  })
})

/* ────────────────────────────────────────────────────────────────────
 * B. Schema — normalization & precedence
 * ──────────────────────────────────────────────────────────────────── */

describe('normalizeConfig — data korup tidak boleh merusak startup', () => {
  it('null/undefined/string/array → default penuh', () => {
    for (const garbage of [null, undefined, 'x', 42, [], [1, 2]]) {
      const cfg = normalizeConfig(garbage)
      expect(cfg.theme.preset).toBe(APP_DEFAULTS.theme.preset)
      expect(cfg.version).toBe(1)
    }
  })
  it('objek kosong → default penuh', () => {
    const cfg = normalizeConfig({})
    expect(cfg.navigation.layout).toBe('sidebar')
    expect(cfg.rightPanel.enabled).toBe(false)
  })
  it('fallback per-leaf: field rusak dilupakan, field sehat dipertahankan', () => {
    const cfg = normalizeConfig({
      theme: { preset: 'midnight' },
      navigation: { layout: 'topnav', collapsed: 'bukan boolean' },
      display: { fontScale: 'tinggi' },
    })
    expect(cfg.theme.preset).toBe('midnight')
    expect(cfg.navigation.layout).toBe('topnav')
    expect(cfg.navigation.collapsed).toBe(false) // field rusak → default
    expect(cfg.display.fontScale).toBe(1)
  })
  it('nilai di luar rentang dijepit (clamp)', () => {
    const cfg = normalizeConfig({ rightPanel: { width: 9999 }, display: { fontScale: 3 } })
    expect(cfg.rightPanel.width).toBe(440)
    expect(cfg.display.fontScale).toBeLessThanOrEqual(1.125)
    expect(cfg.display.fontScale).toBeGreaterThanOrEqual(0.875)
  })
  it('id widget panel tidak dikenal disaring', () => {
    const cfg = normalizeConfig({ rightPanel: { widgets: ['notifications', 'hack', 'calendar'] } })
    expect(cfg.rightPanel.widgets).toEqual(['notifications', 'calendar'])
  })
  it('activeViewId yang menggantung diarahkan ke tampilan pertama', () => {
    const cfg = normalizeConfig({ dashboard: { views: [{ id: 'v2', name: 'Ops', widgets: [] }], activeViewId: 'hilang' } })
    expect(cfg.dashboard.activeViewId).toBe('v2')
  })
  it('daftar tampilan kosong → default', () => {
    const cfg = normalizeConfig({ dashboard: { views: [], activeViewId: 'default' } })
    expect(cfg.dashboard.views.length).toBeGreaterThan(0)
  })
})

describe('mergePrecedence — pengguna > organisasi > aplikasi', () => {
  it('partial organisasi mengalahkan default aplikasi', () => {
    const merged = mergePrecedence(APP_DEFAULTS, { rightPanel: { enabled: true } }, null)
    expect(merged.rightPanel.enabled).toBe(true)
    expect(merged.navigation.layout).toBe('sidebar') // tak tersentuh
  })
  it('preferensi pengguna mengalahkan organisasi', () => {
    const merged = mergePrecedence(
      APP_DEFAULTS,
      { theme: { preset: 'dark' }, rightPanel: { enabled: true } },
      { theme: { preset: 'forest' } },
    )
    expect(merged.theme.preset).toBe('forest') // user menang
    expect(merged.rightPanel.enabled).toBe(true) // org tetap berlaku untuk field lain
  })
  it('deepMerge mengganti array (bukan digabung)', () => {
    expect(deepMerge({ a: [1, 2] }, { a: [3] })).toEqual({ a: [3] })
    expect(deepMerge({ x: { y: 1 } }, { x: { z: 2 } })).toEqual({ x: { y: 1, z: 2 } })
  })
  it('DEFAULT_CUSTOM_THEME berisi 11 warna valid + nama + mode', () => {
    const keys = Object.keys(DEFAULT_CUSTOM_THEME)
    expect(keys).toHaveLength(13) // name + kind + 11 warna
    for (const [k, v] of Object.entries(DEFAULT_CUSTOM_THEME)) {
      if (k === 'name') expect(typeof v).toBe('string')
      else if (k === 'kind') expect(['light', 'dark']).toContain(v)
      else expect(isValidHex(v as string)).toBe(true)
    }
  })
})

/* ────────────────────────────────────────────────────────────────────
 * C. Migration & adapter
 * ──────────────────────────────────────────────────────────────────── */

describe('migrateStored — pelipatan versi', () => {
  it('payload bukan objek → null', () => {
    expect(migrateStored(null)).toBeNull()
    expect(migrateStored('x')).toBeNull()
    expect(migrateStored([1])).toBeNull()
  })
  it('versi 1 (current) diteruskan', () => {
    const p = { version: 1, theme: { preset: 'dark' } }
    expect(migrateStored(p)).toEqual(p)
  })
  it('versi masa depan dari build lebih baru diabaikan (default menang)', () => {
    expect(migrateStored({ version: 99, theme: { preset: 'dark' } })).toBeNull()
  })
  it('versi tidak dikenal → null', () => {
    expect(migrateStored({ version: 0 })).toBeNull()
    expect(migrateStored({ theme: { preset: 'dark' } })).toBeNull()
  })
})

describe('legacyLocalStoragePartial — adopsi kunci lama sekali jalan', () => {
  beforeEach(() => localStorage.clear())

  it('tanpa kunci lama → null', () => {
    expect(legacyLocalStoragePartial()).toBeNull()
  })
  it('tema lama valid diadopsi', () => {
    localStorage.setItem('averro.theme', 'dark')
    const partial = legacyLocalStoragePartial()
    expect(partial?.theme?.preset).toBe('dark')
  })
  it('tema lama tidak dikenal diabaikan', () => {
    localStorage.setItem('averro.theme', 'neon-pink')
    expect(legacyLocalStoragePartial()?.theme).toBeUndefined()
  })
  it('sidebar lama terlipat diadopsi', () => {
    localStorage.setItem('averro.sidebar', 'collapsed')
    const partial = legacyLocalStoragePartial()
    expect(partial?.navigation?.collapsed).toBe(true)
  })
})

describe('LocalStorageAdapter — persistensi per perangkat (jujur, lokal)', () => {
  beforeEach(() => localStorage.clear())

  it('roundtrip save → load', async () => {
    const adapter = new LocalStorageAdapter()
    const cfg = normalizeConfig({ theme: { preset: 'ocean' } })
    await adapter.saveUser('u1', cfg)
    const loaded = await adapter.loadUser('u1')
    expect(loaded?.theme?.preset).toBe('ocean')
  })

  it('JSON korup → null (degradasi ke default)', async () => {
    const adapter = new LocalStorageAdapter()
    localStorage.setItem('averro.prefs.u.u1', '{corrupt json')
    expect(await adapter.loadUser('u1')).toBeNull()
  })

  it('adopsi kunci lama sekali jalan lalu kunci lama dihapus', async () => {
    const adapter = new LocalStorageAdapter()
    localStorage.setItem('averro.theme', 'dark')
    const adopted = await adapter.loadUser('u2')
    expect(adopted?.theme?.preset).toBe('dark')
    expect(localStorage.getItem('averro.theme')).toBeNull() // dihapus
    expect(await adapter.loadUser('u2')).toBeNull() // tidak diadopsi dua kali
  })

  it('org defaults tanpa companyId → null', async () => {
    const adapter = new LocalStorageAdapter()
    expect(await adapter.loadOrgDefaults('')).toBeNull()
  })
})

/* ────────────────────────────────────────────────────────────────────
 * D. Store lifecycle — live preview, dirty, save/discard, document
 * ──────────────────────────────────────────────────────────────────── */

describe('Personalization store — siklus hidup & pratinjau langsung', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    document.documentElement.className = ''
    document.documentElement.style.cssText = ''
    delete document.documentElement.dataset.theme
  })

  it('load menghasilkan konfigurasi ter-merge + tema diterapkan ke dokumen', async () => {
    const store = usePersonalizationStore()
    localStorage.setItem('averro.prefs.u.u1', JSON.stringify({ version: 1, theme: { preset: 'midnight' } }))
    await store.load('u1', null)
    expect(store.loaded).toBe(true)
    expect(store.scope).toBe('local')
    expect(document.documentElement.dataset.theme).toBe('midnight')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(store.dirty).toBe(false)
  })

  it('patch = pratinjau langsung + dirty; discard memulihkan', async () => {
    const store = usePersonalizationStore()
    await store.load('u1', null)
    store.patch({ navigation: { layout: 'hybrid' } })
    expect(store.config.navigation.layout).toBe('hybrid')
    expect(store.dirty).toBe(true)
    store.discard()
    expect(store.config.navigation.layout).toBe('sidebar')
    expect(store.dirty).toBe(false)
  })

  it('save menulis ke adapter dan dirty menjadi false', async () => {
    const store = usePersonalizationStore()
    await store.load('u1', null)
    store.setTheme('forest')
    expect(store.dirty).toBe(true)
    await store.save()
    expect(store.dirty).toBe(false)
    expect(localStorage.getItem('averro.prefs.u.u1')).toContain('forest')
  })

  it('tema kustom menghasilkan variabel CSS di <html>, kembali ke preset membersihkannya', async () => {
    const store = usePersonalizationStore()
    await store.load('u1', null)
    const custom: CustomTheme = { ...DEFAULT_CUSTOM_THEME, accent: '#ff00aa' }
    store.setTheme('custom', custom)
    expect(store.config.theme.preset).toBe('custom')
    expect(document.documentElement.dataset.theme).toBe('custom')
    expect(document.documentElement.style.getPropertyValue('--color-accent')).toBe('#ff00aa')
    store.setTheme('light')
    expect(document.documentElement.style.getPropertyValue('--color-accent')).toBe('')
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('display diterapkan sebagai atribut data + font scale', async () => {
    const store = usePersonalizationStore()
    await store.load('u1', null)
    store.patch({ display: { density: 'compact', fontScale: 1.125, radius: 'rounded' } })
    expect(document.documentElement.dataset.density).toBe('compact')
    expect(document.documentElement.dataset.radius).toBe('rounded')
    expect(document.documentElement.style.getPropertyValue('--av-font-scale')).toBe('1.125')
  })

  it('kustomisasi navigasi: pin, sembunyikan, urutan grup', async () => {
    const store = usePersonalizationStore()
    await store.load('u1', null)
    store.togglePinned('finance')
    store.togglePinned('finance')
    store.togglePinned('sales')
    expect(store.config.navigation.customization.pinned).toEqual(['sales'])
    store.toggleHiddenNav('finance')
    expect(store.config.navigation.customization.hidden).toEqual(['finance'])
    store.setNavGroupOrder(['sales', 'inventory'])
    expect(store.config.navigation.customization.order).toEqual(['sales', 'inventory'])
    store.resetNavCustomization()
    expect(store.config.navigation.customization.order).toEqual([])
    expect(store.config.navigation.layout).toBe('sidebar')
  })

  it('grup pribadi: buat / ganti nama / hapus', async () => {
    const store = usePersonalizationStore()
    await store.load('u1', null)
    const key = store.addPersonalGroup('Favorit Saya', ['finance', 'sales'])
    expect(store.config.navigation.customization.personalGroups).toHaveLength(1)
    store.renamePersonalGroup(key, 'Pintasan')
    expect(store.config.navigation.customization.personalGroups[0]!.label).toBe('Pintasan')
    store.removePersonalGroup(key)
    expect(store.config.navigation.customization.personalGroups).toHaveLength(0)
  })

  it('navbar shortcuts dibatasi 5 item', async () => {
    const store = usePersonalizationStore()
    await store.load('u1', null)
    store.setNavbarShortcuts(['a', 'b', 'c', 'd', 'e', 'f', 'g'])
    expect(store.config.navbar.shortcuts).toHaveLength(5)
  })

  it('panel kanan: lebar dijepit 300–440, widget disaring', async () => {
    const store = usePersonalizationStore()
    await store.load('u1', null)
    store.setPanelWidth(2000)
    expect(store.config.rightPanel.width).toBe(440)
    store.setPanelWidth(100)
    expect(store.config.rightPanel.width).toBe(300)
    store.setPanelWidgets(['notifications', 'unknown-widget'])
    expect(store.config.rightPanel.widgets).toEqual(['notifications'])
    store.setPanelEnabled(true)
    expect(store.config.rightPanel.enabled).toBe(true)
  })

  it('dasbor: tampilan baru aktif, tampilan terakhir tak bisa dihapus, reset memulihkan', async () => {
    const store = usePersonalizationStore()
    await store.load('u1', null)
    store.upsertDashboardView({ id: 'v-ops', name: 'Operasional', widgets: [] })
    expect(store.config.dashboard.activeViewId).toBe('v-ops')
    store.removeDashboardView('v-ops')
    expect(store.config.dashboard.views.some((v) => v.id === 'v-ops')).toBe(false)
    // tampilan terakhir tidak boleh bisa dihapus
    const lastId = store.config.dashboard.views[0]!.id
    store.removeDashboardView(lastId)
    expect(store.config.dashboard.views).toHaveLength(1)
    store.patchDashboardWidgets(lastId, [{ id: 'cash-flow', w: 12, h: 'lg' }])
    store.resetDashboardView(lastId)
    expect(store.config.dashboard.views[0]!.widgets).toEqual(APP_DEFAULTS.dashboard.views[0]!.widgets)
  })

  it('profil ruang kerja: simpan / terapkan / hapus', async () => {
    const store = usePersonalizationStore()
    await store.load('u1', null)
    store.setTheme('graphite')
    store.setNavLayout('hybrid')
    const profile = store.saveCurrentAsProfile('Malam')
    expect(store.config.workspace.profiles).toHaveLength(1)
    store.setTheme('light')
    store.setNavLayout('topnav')
    store.applyWorkspaceProfile(profile)
    expect(store.config.theme.preset).toBe('graphite')
    expect(store.config.navigation.layout).toBe('hybrid')
    store.deleteWorkspaceProfile(profile.id)
    expect(store.config.workspace.profiles).toHaveLength(0)
  })

  it('resetAll mengembalikan default dan menyimpan', async () => {
    const store = usePersonalizationStore()
    await store.load('u1', null)
    store.setTheme('tidal')
    store.setPanelEnabled(true)
    await store.resetAll()
    expect(store.config.theme.preset).toBe('system')
    expect(store.config.rightPanel.enabled).toBe(false)
    expect(store.dirty).toBe(false)
  })
})

/* ────────────────────────────────────────────────────────────────────
 * E. End-to-end mini: persistensi lintas "login"
 * ──────────────────────────────────────────────────────────────────── */

describe('Preferensi bertahan antar sesi (localStorage)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('sesi 1 menyimpan → sesi 2 memuat preferensi yang sama', async () => {
    const s1 = usePersonalizationStore()
    await s1.load('u-persist', null)
    s1.setTheme('ocean')
    s1.patch({ navigation: { customization: { pinned: ['sales'] } } })
    await s1.save()

    const s2 = usePersonalizationStore()
    await s2.load('u-persist', null)
    expect(s2.config.theme.preset).toBe('ocean')
    expect(s2.config.navigation.customization.pinned).toEqual(['sales'])
    expect(document.documentElement.dataset.theme).toBe('ocean')
  })

  it('org defaults diterapkan saat pengguna belum punya preferensi', async () => {
    localStorage.setItem('averro.prefs.org.c1', JSON.stringify({ version: 1, rightPanel: { enabled: true } }))
    const store = usePersonalizationStore()
    await store.load('u-org', 'c1')
    expect(store.config.rightPanel.enabled).toBe(true)
    // pengguna override
    store.setPanelEnabled(false)
    await store.save()
    const next = usePersonalizationStore()
    await next.load('u-org', 'c1')
    expect(next.config.rightPanel.enabled).toBe(false)
  })
})
