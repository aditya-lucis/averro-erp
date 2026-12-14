/**
 * Theme preset registry — metadata consumed by the settings UI, the quick
 * switcher and the personalization store. The colors themselves live in
 * src/styles/themes.css (single source, see docs/THEME_ARCHITECTURE.md).
 */

export type ThemePresetId =
  | 'light'
  | 'dark'
  | 'system'
  | 'midnight'
  | 'ocean'
  | 'forest'
  | 'graphite'
  | 'sandstone'
  | 'tidal'
  | 'custom'

/** Visual kind of a concrete (resolved) theme — 'system' resolves before use. */
export type ThemeKind = 'light' | 'dark'

export interface ThemePresetMeta {
  id: Exclude<ThemePresetId, 'system' | 'custom'>
  /** Resolved kind (system resolves to one of these). */
  kind: ThemeKind
  label: { id: string; en: string }
  description: { id: string; en: string }
  /** Gallery swatch: page bg, card surface, primary, accent. */
  swatch: { bg: string; surface: string; primary: string; accent: string }
}

export const THEME_PRESETS: ThemePresetMeta[] = [
  {
    id: 'light',
    kind: 'light',
    label: { id: 'Terang', en: 'Light' },
    description: { id: 'Biru navy Averro di atas putih — default produk.', en: 'Averro navy on white — the product default.' },
    swatch: { bg: '#f1f5f9', surface: '#ffffff', primary: '#1d3a72', accent: '#cfa84b' },
  },
  {
    id: 'dark',
    kind: 'dark',
    label: { id: 'Gelap', en: 'Dark' },
    description: { id: 'Permukaan slate gelap dengan aksen navy.', en: 'Dark slate surfaces with navy accents.' },
    swatch: { bg: '#020617', surface: '#0f172a', primary: '#3a61a6', accent: '#e0c26a' },
  },
  {
    id: 'midnight',
    kind: 'dark',
    label: { id: 'Midnight', en: 'Midnight' },
    description: { id: 'Biru pekat kalem untuk sesi kerja malam.', en: 'Deep calm blue-black for late-night sessions.' },
    swatch: { bg: '#070b14', surface: '#0d1526', primary: '#3059b0', accent: '#e0c26a' },
  },
  {
    id: 'ocean',
    kind: 'light',
    label: { id: 'Ocean', en: 'Ocean' },
    description: { id: 'Nuansa biru laut yang sejuk dan bersih.', en: 'Cool, clean ocean-blue tint.' },
    swatch: { bg: '#e9f3f6', surface: '#ffffff', primary: '#185d7a', accent: '#cfa84b' },
  },
  {
    id: 'forest',
    kind: 'light',
    label: { id: 'Forest', en: 'Forest' },
    description: { id: 'Hijau hutan tenang, nyaman di mata.', en: 'Calm forest green, easy on the eyes.' },
    swatch: { bg: '#eaf2ea', surface: '#ffffff', primary: '#1d5c2f', accent: '#cfa84b' },
  },
  {
    id: 'graphite',
    kind: 'dark',
    label: { id: 'Graphite', en: 'Graphite' },
    description: { id: 'Abu netral tanpa rona warna, kontras tegas.', en: 'Neutral gray without hue cast, crisp contrast.' },
    swatch: { bg: '#0a0a0a', surface: '#161616', primary: '#3e658c', accent: '#e0c26a' },
  },
  {
    id: 'sandstone',
    kind: 'light',
    label: { id: 'Sandstone', en: 'Sandstone' },
    description: { id: 'Netral hangat dengan aksen perunggu.', en: 'Warm neutrals with bronze accents.' },
    swatch: { bg: '#f5f1e8', surface: '#ffffff', primary: '#744724', accent: '#cfa84b' },
  },
  {
    id: 'tidal',
    kind: 'dark',
    label: { id: 'Tidal', en: 'Tidal' },
    description: { id: 'Teal laut dalam yang kaya namun tetap gelap.', en: 'Rich deep-sea teal that stays dark.' },
    swatch: { bg: '#041014', surface: '#0a1b21', primary: '#17705f', accent: '#e0c26a' },
  },
]

export const THEME_PRESET_IDS: ThemePresetId[] = ['light', 'dark', 'system', ...THEME_PRESETS.filter((p) => !['light', 'dark'].includes(p.id)).map((p) => p.id as ThemePresetId), 'custom']

export function isThemePresetId(id: string): id is ThemePresetId {
  return id === 'system' || id === 'custom' || THEME_PRESETS.some((p) => p.id === id)
}

export function presetKind(id: ThemePresetId): ThemeKind {
  if (id === 'custom') return 'light' // resolved by the store from the custom theme def
  return THEME_PRESETS.find((p) => p.id === id)?.kind ?? 'light'
}
