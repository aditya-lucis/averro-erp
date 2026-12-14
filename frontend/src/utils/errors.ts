/**
 * Centralized error normalization — every UI surface (toasts, forms,
 * ErrorState, global fallback) renders errors through describeError().
 *
 * Rules (Stage 4 Doc 05 + security review):
 *  - Human-readable, localized messages per HTTP status.
 *  - Field errors from 422 responses mapped for form display.
 *  - Correlation IDs are safe to show; stack traces, SQL, tokens and
 *    backend internals are NEVER exposed to users.
 */
import { ApiError, type ApiFieldError } from '@/api/types'

export interface ErrorDescriptor {
  title: string
  detail: string
  status: number
  fieldErrors: ApiFieldError[]
  correlationId?: string
  /** True for network / timeout / offline failures. */
  offline: boolean
}

type Translate = (key: string, values?: Record<string, unknown>) => string

/** Map an HTTP status to its i18n key (falls back to unexpected). */
export function statusMessageKey(status: number): string {
  switch (status) {
    case 400: return 'errors.status400'
    case 401: return 'errors.status401'
    case 403: return 'errors.status403'
    case 404: return 'errors.status404'
    case 409: return 'errors.status409'
    case 422: return 'errors.status422'
    case 429: return 'errors.status429'
    case 500: return 'errors.status500'
    case 502: return 'errors.status502'
    case 503: return 'errors.status503'
    case 504: return 'errors.status504'
    default: return 'errors.unexpected'
  }
}

/** Map an ApiError to the localized title key. */
export function errorTitleKey(err: ApiError): string {
  if (err.status === 0) {
    if (err.code === 'AVG-NET-0001') return 'errors.timeout'
    if (err.code === 'AVG-NET-0002') return 'errors.cancelled'
    return 'errors.network'
  }
  return statusMessageKey(err.status)
}

/**
 * Normalize any thrown value into a user-presentable descriptor.
 * `t` comes from the caller's i18n scope; when absent the raw (already
 * human-oriented) ApiError title/detail is used.
 */
export function describeError(err: unknown, t?: Translate): ErrorDescriptor {
  if (err instanceof ApiError) {
    const offline = err.status === 0
    const key = errorTitleKey(err)
    const title = t ? t(key) : err.title || err.detail || 'Request failed'
    const parts: string[] = []
    if (err.detail) parts.push(err.detail)
    else if (t) parts.push(t(key))
    if (err.correlationId && t) parts.push(t('errors.correlation', { id: err.correlationId }))
    return {
      title,
      detail: parts.join(' — '),
      status: err.status,
      fieldErrors: err.fieldErrors,
      correlationId: err.correlationId,
      offline,
    }
  }
  if (err instanceof Error) {
    // Generic JS error — never expose the message (may contain internals).
    return { title: t ? t('errors.unexpected') : 'Unexpected error', detail: '', status: 0, fieldErrors: [], offline: false }
  }
  return { title: t ? t('errors.unexpected') : 'Unexpected error', detail: '', status: 0, fieldErrors: [], offline: false }
}

/** Map 422-style field errors into `Record<field, message>` for form models. */
export function mapFieldErrors(err: unknown): Record<string, string> {
  if (!(err instanceof ApiError)) return {}
  const out: Record<string, string> = {}
  for (const fe of err.fieldErrors) out[fe.field] = fe.message
  return out
}

/** Safe correlation ID for support tickets (never other internals). */
export function correlationOf(err: unknown): string | undefined {
  return err instanceof ApiError ? err.correlationId : undefined
}

/** Should this request be auto-retried? Only safe/idempotent failures. */
export function isRetryable(err: unknown): boolean {
  if (!(err instanceof ApiError)) return false
  if (err.status === 0) return true // network / timeout / cancelled-by-system
  return err.status === 429 || err.status >= 500
}

/** Backoff helper: delay for attempt n (0-based) — 400ms, 900ms. */
export function backoffDelay(attempt: number): number {
  return 400 * Math.pow(1.5, attempt) + Math.random() * 150
}

/**
 * Execute a safe (idempotent) operation with bounded retries.
 * NEVER used for POST/PATCH/PUT business mutations — financial writes
 * must not auto-repeat.
 */
export async function withRetry<T>(fn: (attempt: number) => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastErr: unknown
  for (let attempt = 0; attempt <= maxAttempts; attempt++) {
    try {
      return await fn(attempt)
    } catch (err) {
      lastErr = err
      if (attempt === maxAttempts || !isRetryable(err)) throw err
      await new Promise((r) => setTimeout(r, backoffDelay(attempt)))
    }
  }
  throw lastErr
}
