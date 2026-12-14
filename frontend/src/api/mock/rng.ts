/** Deterministic PRNG + helpers for stable mock data (mulberry32). */

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function makeRng(seed = 20261213) {
  const rng = mulberry32(seed)
  const pick = <T>(arr: T[]): T => arr[Math.floor(rng() * arr.length)]
  const int = (min: number, max: number): number => min + Math.floor(rng() * (max - min + 1))
  const intStep = (min: number, max: number, step: number): number => {
    const steps = Math.floor((max - min) / step) + 1
    return min + step * Math.floor(rng() * steps)
  }
  const weighted = <T>(pairs: [T, number][]): T => {
    const total = pairs.reduce((s, [, w]) => s + w, 0)
    let r = rng() * total
    for (const [v, w] of pairs) {
      r -= w
      if (r <= 0) return v
    }
    return pairs[0][0]
  }
  return { rng, pick, int, intStep, weighted }
}

/** Business-day dates in the past `days` from today at 09:00 WIB (UTC+7). */
export function pastDate(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(9, 12, 0, 0)
  return d.toISOString()
}

export function daysAgoIso(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString()
}

/** Number formatting helpers used by seeds. */
export function pad4(n: number): string {
  return String(n).padStart(4, '0')
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

/** Indonesian id-like strings. */
export function slugId(prefix: string, n: number): string {
  return `${prefix}-${String(n).padStart(4, '0')}`
}

/** Random-but-stable phone. */
export function phone(rng: () => number): string {
  return `08${Math.floor(rng() * 9) + 1}${String(Math.floor(rng() * 90000000) + 10000000)}`
}

/** NPWP-like (15 digits, canonical Indonesian format). */
export function npwp(rng: () => number): string {
  const digits = Array.from({ length: 15 }, () => String(Math.floor(rng() * 10))).join('')
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}.${digits.slice(8, 9)}-${digits.slice(9, 12)}.${digits.slice(12, 15)}`
}
