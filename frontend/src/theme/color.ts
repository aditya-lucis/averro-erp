/**
 * Color science utilities for the Averro theme engine.
 * Pure, dependency-free, deterministic — fully unit-testable.
 *
 * Used by the Custom Theme Builder to derive full 50–950 color ramps from a
 * single brand color and to guarantee WCAG contrast for critical pairs.
 */

/* ── Types ─────────────────────────────────────────────────────────── */

export interface RGB {
  r: number
  g: number
  b: number
}
export interface HSL {
  h: number
  s: number
  l: number
}

/* ── Parsing & conversion ──────────────────────────────────────────── */

const HEX_RE = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i

export function isValidHex(hex: string): boolean {
  return HEX_RE.test(hex.trim())
}

export function parseHex(hex: string): RGB {
  let h = hex.trim().replace(/^#/, '')
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  if (!/^[0-9a-f]{6}$/i.test(h)) return { r: 0, g: 0, b: 0 }
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) }
}

export function toHex({ r, g, b }: RGB): string {
  const c = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')
  return `#${c(r)}${c(g)}${c(b)}`
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  let h = 0
  let s = 0
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case rn: h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60; break
      case gn: h = ((bn - rn) / d + 2) * 60; break
      default: h = ((rn - gn) / d + 4) * 60
    }
  }
  return { h, s, l }
}

export function hslToRgb({ h, s, l }: HSL): RGB {
  const hh = ((h % 360) + 360) % 360
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1))
  const m = l - c / 2
  const seg = Math.floor(hh / 60)
  const t: [number, number, number] =
    seg === 0 ? [c, x, 0] : seg === 1 ? [x, c, 0] : seg === 2 ? [0, c, x] : seg === 3 ? [0, x, c] : seg === 4 ? [x, 0, c] : [c, 0, x]
  return { r: t[0] + m, g: t[1] + m, b: t[2] + m }
}

export function hexToHsl(hex: string): HSL {
  return rgbToHsl(parseHex(hex))
}
export function hslToHex(hsl: HSL): string {
  return toHex(hslToRgb(hsl))
}

/* ── Mixing ────────────────────────────────────────────────────────── */

/** Linear mix of two colors; t=0 → a, t=1 → b. */
export function mix(a: string, b: string, t: number): string {
  const ca = parseHex(a)
  const cb = parseHex(b)
  const k = Math.min(1, Math.max(0, t))
  // toHex takes 0..1 channel floats while parseHex yields 0..255 — normalize.
  return toHex({
    r: (ca.r + (cb.r - ca.r) * k) / 255,
    g: (ca.g + (cb.g - ca.g) * k) / 255,
    b: (ca.b + (cb.b - ca.b) * k) / 255,
  })
}

export function lighten(hex: string, t: number): string {
  return mix(hex, '#ffffff', t)
}
export function darken(hex: string, t: number): string {
  return mix(hex, '#000000', t)
}

/* ── WCAG contrast ─────────────────────────────────────────────────── */

/** WCAG 2.1 relative luminance (0..1). */
export function luminance(hex: string): number {
  const { r, g, b } = parseHex(hex)
  const f = (v: number) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}

/** WCAG 2.1 contrast ratio (1..21). */
export function contrast(a: string, b: string): number {
  const la = luminance(a)
  const lb = luminance(b)
  const hi = Math.max(la, lb)
  const lo = Math.min(la, lb)
  return (hi + 0.05) / (lo + 0.05)
}

/** AA for body text. */
export const AA = 4.5
/** AA for large text / UI components. */
export const AA_LARGE = 3

/**
 * Darken (or lighten) a color until it reaches the target contrast against
 * `against`. Returns the original when it already passes. Deterministic,
 * bounded (max 20 iterations).
 */
export function ensureContrast(hex: string, against: string, ratio: number, direction: 'darken' | 'lighten' = 'darken'): string {
  let out = hex
  for (let i = 0; i < 20; i++) {
    if (contrast(out, against) >= ratio) break
    out = direction === 'darken' ? darken(out, 0.06) : lighten(out, 0.06)
  }
  return out
}

/* ── Ramp generation ───────────────────────────────────────────────── */

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const

/**
 * Generate a 50–950 ramp (11 steps) anchored at the given base color (step 500).
 * Light steps desaturate slightly (like professional palettes); dark steps
 * keep saturation. Contrast guards ensure white text on 700 and a visible
 * focus ring on 500.
 */
export function brandRamp(baseHex: string): string[] {
  const { h, s, l } = hexToHsl(baseHex)
  const step = (l2: number, s2: number): string => hslToHex({ h, s: Math.min(1, Math.max(0.04, s2)), l: Math.min(0.97, Math.max(0.04, l2)) })
  const sat = (mult: number): number => Math.max(0.06, s * mult)

  const ramp: string[] = [
    step(0.965, sat(0.45)), // 50
    step(0.915, sat(0.6)), // 100
    step(0.83, sat(0.78)), // 200
    step(0.7, sat(0.9)), // 300
    step(Math.min(l + 0.1, 0.62), sat(0.97)), // 400
    step(l, s), // 500 — anchor
    step(l - 0.07, sat(1.02)), // 600
    step(l - 0.14, sat(1.02)), // 700
    step(l - 0.21, sat(0.98)), // 800
    step(l - 0.28, sat(0.94)), // 900
    step(l - 0.35, sat(0.88)), // 950
  ]
  // Contrast guards for critical brand pairs (ramp index = step − 50 / 100):
  //   500 → focus ring on white · 600 & 700 → solid buttons with white text.
  ramp[5] = ensureContrast(ramp[5], '#ffffff', AA_LARGE) // 500 — focus ring vs white
  ramp[6] = ensureContrast(ramp[6], '#ffffff', AA) // 600 — white text (dark-mode buttons, danger)
  ramp[7] = ensureContrast(ramp[7], '#ffffff', AA) // 700 — white text (light-mode buttons)
  return ramp
}

/**
 * Neutral (slate-like) ramp for a custom DARK theme, derived from the four
 * user-chosen anchors. Follows the role model verified against Tailwind's own
 * slate ramp:
 *   100–300 = light text on dark · 400/500 = muted text on dark ·
 *   600 = fine print · 700 = dark border · 800 = raised surface ·
 *   900 = card surface · 950 = page background.
 */
export function neutralRampDark(bg: string, surface: string, text: string, border: string): string[] {
  const subtle = mix(surface, '#ffffff', 0.05)
  return [
    mix(bg, '#ffffff', 0.02), // 50 — subtle fill
    mix(text, bg, 0.12), // 100 — strongest text on dark
    mix(text, bg, 0.28), // 200 — body text on dark
    mix(text, bg, 0.45), // 300 — soft text on dark
    mix(text, bg, 0.62), // 400 — muted text on dark
    mix(text, bg, 0.78), // 500 — medium text on dark
    ensureContrast(mix(text, bg, 0.9), surface, AA_LARGE), // 600 — fine print
    border, // 700 — border on dark
    subtle, // 800 — raised surface
    surface, // 900 — card surface
    bg, // 950 — page bg
  ]
}

/**
 * Neutral ramp for a custom LIGHT theme:
 *   50 = subtle fill · 100 = page bg · 200/300 = borders ·
 *   400 = muted text/icons · 500–800 = text ramp · 900 = strongest text.
 */
export function neutralRampLight(bg: string, _surface: string, text: string, border: string): string[] {
  return [
    mix(bg, '#ffffff', 0.55), // 50 — subtle fill
    bg, // 100 — page bg
    border, // 200 — border
    mix(border, text, 0.18), // 300 — strong border
    ensureContrast(mix(text, bg, 0.55), bg, AA), // 400 — muted text on bg
    ensureContrast(mix(text, bg, 0.35), bg, AA), // 500 — medium text
    mix(text, bg, 0.15), // 600
    text, // 700 — body text
    ensureContrast(text, '#ffffff', AA_LARGE), // 800 — strong text on white cards
    ensureContrast(mix(text, '#000000', 0.12), '#ffffff', AA), // 900 — strongest text
    mix(text, '#000000', 0.42), // 950 — deepest neutral
  ]
}

/* ── Custom theme variable map ─────────────────────────────────────── */

/** Inline CSS custom properties applied to <html> for a custom theme. */
export function customThemeVars(p: {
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
}): Record<string, string> {
  const slate = p.kind === 'dark'
    ? neutralRampDark(p.background, p.surface, p.text, p.border)
    : neutralRampLight(p.background, p.surface, p.text, p.border)
  const primary = brandRamp(p.primary)
  const gold = brandRamp(p.secondary)
  // Sidebar/dropdown guards: primary-900/950 host light text in every layout,
  // so they must stay dark regardless of the chosen brand color.
  primary[9] = ensureContrast(primary[9], '#ffffff', 7)
  primary[10] = ensureContrast(primary[10], '#ffffff', 9)
  // The gold/secondary accent appears as light text on primary-950 (sidebar).
  gold[3] = ensureContrast(gold[3], primary[10], AA, 'lighten')
  const emerald = brandRamp(p.success)
  const amber = brandRamp(p.warning)
  const rose = brandRamp(p.error)
  const sky = brandRamp(p.info)
  const out: Record<string, string> = {}
  slate.forEach((v, i) => { out[`--color-slate-${STEPS[i]}`] = v })
  primary.forEach((v, i) => { out[`--color-primary-${STEPS[i]}`] = v })
  gold.forEach((v, i) => { out[`--color-gold-${STEPS[i]}`] = v })
  emerald.forEach((v, i) => { out[`--color-emerald-${STEPS[i]}`] = v })
  amber.forEach((v, i) => { out[`--color-amber-${STEPS[i]}`] = v })
  rose.forEach((v, i) => { out[`--color-rose-${STEPS[i]}`] = v })
  sky.forEach((v, i) => { out[`--color-sky-${STEPS[i]}`] = v })
  out['--color-accent'] = p.accent
  // Surface override — safe because all `text-white` usages in the app were
  // migrated to the `text-onbrand` token (see docs/THEME_ARCHITECTURE.md).
  out['--color-white'] = p.surface
  out['--color-black'] = p.kind === 'dark' ? darken(p.background, 0.4) : '#000000'
  return out
}
