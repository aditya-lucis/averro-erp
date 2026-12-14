/** API contract types — RFC 7807-style errors (ADR-024), pagination (Stage 4 Doc 05). */

export interface Paginated<T> {
  items: T[]
  page: number
  perPage: number
  total: number
}

export interface ApiFieldError {
  field: string
  message: string
}

export class ApiError extends Error {
  status: number
  code: string
  title: string
  detail: string
  fieldErrors: ApiFieldError[]
  /** Correlation ID (X-Request-ID) — safe to show users for support lookup. */
  correlationId?: string

  constructor(opts: { status?: number; code?: string; title?: string; detail?: string; fieldErrors?: ApiFieldError[]; correlationId?: string }) {
    super(opts.detail || opts.title || 'API error')
    this.name = 'ApiError'
    this.status = opts.status ?? 500
    this.code = opts.code ?? `AVG-SYS-${String(this.status).padStart(4, '0')}`
    this.title = opts.title ?? 'Request failed'
    this.detail = opts.detail ?? ''
    this.fieldErrors = opts.fieldErrors ?? []
    this.correlationId = opts.correlationId
  }

  toJSON() {
    return { status: this.status, code: this.code, title: this.title, detail: this.detail, fieldErrors: this.fieldErrors, correlationId: this.correlationId }
  }
}

export interface RequestOptions {
  params?: Record<string, unknown>
  body?: unknown
  /** Generate Idempotency-Key (mandatory for business-effecting POST — Stage 4 Doc 05 §10). */
  idempotency?: boolean
  signal?: AbortSignal
  /** For GET only: set false to disable the bounded auto-retry (default: enabled). */
  retry?: boolean
}

export interface ApiAdapter {
  get<T>(path: string, opts?: RequestOptions): Promise<T>
  post<T>(path: string, opts?: RequestOptions): Promise<T>
  patch<T>(path: string, opts?: RequestOptions): Promise<T>
  put<T>(path: string, opts?: RequestOptions): Promise<T>
  delete<T>(path: string, opts?: RequestOptions): Promise<T>
}

/** Generate a v4 UUID for Idempotency-Key headers. */
export function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}
