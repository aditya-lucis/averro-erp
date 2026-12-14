/**
 * Averro ERP Suite — Indonesian-aware formatters.
 * Conventions per Stage 3 Master Index §10: currency "Rp 1.234.567"
 * (dot thousands separator, no decimals for IDR), dates DD/MM/YYYY.
 */

const ID_MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const ID_MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des']

export type Locale = 'id' | 'en'

/** Format integer thousands with dots (Indonesian convention): 1234567 → "1.234.567". */
export function formatThousands(value: number): string {
  const neg = value < 0
  const abs = Math.abs(Math.round(value))
  const s = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return (neg ? '-' : '') + s
}

/** IDR money — "Rp 1.234.567" (no decimals; IDR 0-decimal per Stage 3 §5.3). */
export function formatIDR(value: number | string | null | undefined, opts?: { accounting?: boolean }): string {
  if (value === null || value === undefined || value === '') return '—'
  const n = typeof value === 'string' ? Number(value) : value
  if (!Number.isFinite(n)) return '—'
  const neg = n < 0
  const s = formatThousands(Math.abs(n))
  if (opts?.accounting && neg) return `(Rp ${s})`
  return `${neg ? '-' : ''}Rp ${s}`
}

/** General number with Indonesian separators: 1234,56 → "1.234,56". */
export function formatNumber(value: number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  return new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: decimals }).format(value)
}

/** Quantity formatting for ERP tables. */
export function formatQty(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 }).format(value)
}

/** DD/MM/YYYY (or with time) per Averro convention. */
export function formatDate(value: string | Date | null | undefined, withTime = false): string {
  if (!value) return '—'
  const d = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(d.getTime())) return String(value)
  const p = (n: number) => String(n).padStart(2, '0')
  const date = `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`
  if (!withTime) return date
  return `${date} ${p(d.getHours())}:${p(d.getMinutes())}`
}

/** "Desember 2026" / "December 2026" from "2026-12" or Date. */
export function formatMonth(value: string | Date | null | undefined, locale: Locale = 'id'): string {
  if (!value) return '—'
  const d = typeof value === 'string' ? new Date(`${value}-01`) : value
  if (Number.isNaN(d.getTime())) return String(value)
  const m = d.getMonth()
  return `${(locale === 'id' ? ID_MONTHS : EN_MONTHS)[m]} ${d.getFullYear()}`
}

/** Short month-year for chart axes: "Des 26". */
export function formatMonthShort(value: string | Date | null | undefined, locale: Locale = 'id'): string {
  if (!value) return '—'
  const d = typeof value === 'string' ? new Date(`${value}-01`) : value
  if (Number.isNaN(d.getTime())) return String(value)
  const m = d.getMonth()
  const yy = String(d.getFullYear()).slice(2)
  const names = locale === 'id' ? ID_MONTHS_SHORT : EN_MONTHS.map((x) => x.slice(0, 3))
  return `${names[m]} ${yy}`
}

/** Relative "x hari lalu / x days ago" for activity feeds. */
export function timeAgo(value: string | Date | null | undefined, locale: Locale = 'id'): string {
  if (!value) return '—'
  const d = typeof value === 'string' ? new Date(value) : value
  const diff = Date.now() - d.getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return locale === 'id' ? 'baru saja' : 'just now'
  const hours = Math.floor(mins / 60)
  const days = Math.floor(hours / 24)
  if (mins < 60) return locale === 'id' ? `${mins} menit lalu` : `${mins} min ago`
  if (hours < 24) return locale === 'id' ? `${hours} jam lalu` : `${hours} h ago`
  if (days < 30) return locale === 'id' ? `${days} hari lalu` : `${days} d ago`
  return formatDate(d)
}

/** Parse a typed Indonesian number ("1.234,5") back to number (input fields). */
export function parseIdNumber(input: string): number {
  const cleaned = input.replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '')
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : 0
}

/** Format an ISO date for <input type="date">. */
export function isoDate(value: string | Date | null | undefined): string {
  if (!value) return ''
  const d = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(d.getTime())) return ''
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Timezone-aware datetime display — default WIB (Asia/Jakarta), Averro's operating TZ.
 * Normalizes the time separator to ":" for both locales. */
export function formatDateTimeTz(value: string | Date | null | undefined, tz = 'Asia/Jakarta', locale: Locale = 'id'): string {
  if (!value) return '—'
  const d = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(d.getTime())) return String(value)
  const raw = new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
    timeZone: tz,
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(d)
  return raw.replace(/(\d{2})\.(\d{2})$/, '$1:$2')
}

/** Standalone time "HH:mm" (browser local, for clocks/timesheets). */
export function formatTime(value: string | Date | null | undefined): string {
  if (!value) return '—'
  const d = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(d.getTime())) return String(value)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getHours())}:${p(d.getMinutes())}`
}

/** Human file size — "2,4 MB" / "850 KB" (id-ID separators). */
export function formatFileSize(bytes: number | null | undefined, locale: Locale = 'id'): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes)) return '—'
  if (bytes < 1024) return `${bytes} B`
  const units = locale === 'id' ? ['KB', 'MB', 'GB', 'TB'] : ['KB', 'MB', 'GB', 'TB']
  let v = bytes / 1024
  let i = 0
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i++
  }
  return `${v.toFixed(1).replace('.', locale === 'id' ? ',' : '.')} ${units[i]}`
}

/** Fiscal period key helpers — period format "2026-12". */
export function periodLabel(period: string, locale: Locale = 'id'): string {
  return formatMonth(period, locale)
}

export function currentPeriod(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function previousPeriod(period: string): string {
  const [y, m] = period.split('-').map(Number)
  const date = new Date(y, m - 2, 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

/** Bilingual helper type used across config-driven UI. */
export interface L {
  id: string
  en: string
}
