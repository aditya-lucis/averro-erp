/**
 * Export utilities — CSV (semicolon-separated for Indonesian Excel) and
 * JSON downloads. Replaces per-page inline implementations.
 */
export interface ExportColumn {
  key: string
  label: string
  /** Optional value formatter (dates, money…). */
  format?: (value: unknown) => string
}

/** Escape one CSV cell (semicolons and quotes). */
export function csvCell(value: unknown, format?: (v: unknown) => string): string {
  let v = format ? format(value) : value
  if (v === null || v === undefined) v = ''
  let s = String(v)
  if (s.includes('"')) s = s.replaceAll('"', '""')
  if (s.includes(';') || s.includes('"') || s.includes('\n')) s = `"${s}"`
  return s
}

export function buildCsv(columns: ExportColumn[], rows: Record<string, unknown>[]): string {
  const header = columns.map((c) => csvCell(c.label)).join(';')
  const body = rows.map((r) => columns.map((c) => csvCell(c.key.split('.').reduce<unknown>((acc, k) => (acc as Record<string, unknown>)?.[k], r), c.format)).join(';'))
  return [header, ...body].join('\r\n')
}

/** Download any text payload as a file (UTF-8 BOM so Excel reads UTF-8). */
export function downloadTextFile(filename: string, content: string, mime = 'text/csv;charset=utf-8'): void {
  const blob = new Blob(['\ufeff' + content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/** Export rows to CSV — visible columns, current dataset, labeled honestly. */
export function exportCsv(filename: string, columns: ExportColumn[], rows: Record<string, unknown>[]): void {
  downloadTextFile(filename.endsWith('.csv') ? filename : `${filename}.csv`, buildCsv(columns, rows))
}

/** Export rows to pretty-printed JSON. */
export function exportJson(filename: string, data: unknown): void {
  downloadTextFile(filename.endsWith('.json') ? filename : `${filename}.json`, JSON.stringify(data, null, 2), 'application/json')
}
