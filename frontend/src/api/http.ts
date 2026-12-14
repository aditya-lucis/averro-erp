/**
 * HTTP adapter — axios client against the real Averro FastAPI backend.
 * Conventions (Stage 4 Doc 05): /v1 prefix, Bearer JWT, RFC 7807 errors,
 * Idempotency-Key on business POSTs, token refresh with single retry,
 * request cancellation via AbortSignal.
 */
import axios, { AxiosError, type AxiosInstance, type AxiosRequestConfig } from 'axios'
import { ApiError, uuid, type ApiAdapter, type RequestOptions } from './types'
import { backoffDelay, isRetryable } from '@/utils/errors'

const TOKEN_KEY = 'averro.accessToken'
const REFRESH_KEY = 'averro.refreshToken'

function buildInstance(): AxiosInstance {
  const baseURL = `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'}/${import.meta.env.VITE_API_VERSION || 'v1'}`
  const instance = axios.create({
    baseURL,
    timeout: Number(import.meta.env.VITE_API_TIMEOUT || 30000),
    headers: { 'Content-Type': 'application/json' },
  })

  // Attach access token + correlation ID on every request.
  instance.interceptors.request.use((config) => {
    const token = localStorage.getItem(TOKEN_KEY)
    if (token) config.headers.Authorization = `Bearer ${token}`
    // X-Request-ID correlation — echoed by the backend on errors; safe to
    // surface to users for support lookup (never a token or secret).
    config.headers['X-Request-ID'] = uuid()
    if (config.method === 'post') {
      // Idempotency-Key mandatory for mutations (ADR-025, TTL 72h server-side).
      config.headers['Idempotency-Key'] = uuid()
    }
    return config
  })

  // 401 → single refresh attempt, then forced re-login.
  instance.interceptors.response.use(
    (r) => r,
    async (error: AxiosError) => {
      const original = error.config as (AxiosRequestConfig & { _retried?: boolean }) | undefined
      if (error.response?.status === 401 && original && !original._retried) {
        original._retried = true
        const refresh = localStorage.getItem(REFRESH_KEY)
        if (refresh) {
          try {
            const res = await axios.post(`${baseURL}/iam/auth/refresh`, { refresh_token: refresh })
            const { access_token } = res.data as { access_token: string }
            localStorage.setItem(TOKEN_KEY, access_token)
            return instance.request(original)
          } catch {
            /* fall through to logout */
          }
        }
        localStorage.removeItem(TOKEN_KEY)
        localStorage.removeItem(REFRESH_KEY)
        localStorage.removeItem('averro.session')
        window.dispatchEvent(new CustomEvent('averro:session-expired'))
      }
      return Promise.reject(error)
    },
  )

  return instance
}

const client = buildInstance()

function normalizeError(err: unknown): ApiError {
  if (axios.isAxiosError(err)) {
    const status = err.response?.status ?? 0
    const correlationId = (err.response?.headers?.['x-request-id'] ?? err.config?.headers?.['X-Request-ID'] ?? undefined) as string | undefined
    if (!err.response) {
      // Network / timeout / cancellation
      if (err.code === 'ECONNABORTED') return new ApiError({ status: 0, code: 'AVG-NET-0001', title: 'Request timeout', detail: 'The request timed out.', correlationId })
      if (err.code === 'ERR_CANCELED') return new ApiError({ status: 0, code: 'AVG-NET-0002', title: 'Request cancelled', detail: 'The request was cancelled.', correlationId })
      return new ApiError({ status: 0, code: 'AVG-NET-0003', title: 'Network error', detail: 'The backend is unreachable.', correlationId })
    }
    const data = err.response.data as Record<string, unknown> | undefined
    const fieldErrors = parseFieldErrors(data)
    return new ApiError({
      status,
      code: String(data?.code ?? `AVG-SYS-${status}`),
      title: String(data?.title ?? (err.response.statusText || 'Request failed')),
      detail: String(data?.detail ?? ''),
      fieldErrors,
      correlationId,
    })
  }
  return err instanceof ApiError ? err : new ApiError({ detail: String(err) })
}

/** Field errors: RFC 7807 `errors[]` or FastAPI `detail: [{loc, msg}]` style. */
function parseFieldErrors(data: Record<string, unknown> | undefined): { field: string; message: string }[] {
  if (Array.isArray(data?.errors)) {
    return (data.errors as { field: string; message: string }[]).map((e) => ({ field: String(e.field), message: String(e.message) }))
  }
  if (Array.isArray(data?.detail)) {
    return (data.detail as { loc?: (string | number)[]; msg?: string }[])
      .filter((d) => Array.isArray(d.loc) && d.loc.length > 0)
      .map((d) => ({ field: d.loc!.filter((x) => typeof x === 'string').join('.'), message: String(d.msg ?? 'Invalid value') }))
  }
  return []
}

export const httpAdapter: ApiAdapter = {
  /** GET is idempotent → bounded auto-retry for network/5xx/429 (never mutations). */
  async get<T>(path: string, opts: RequestOptions = {}): Promise<T> {
    const attempts = opts.retry === false ? 1 : 3
    return withBoundedRetry(async () => {
      try {
        const res = await client.get<T>(path, { params: opts.params, signal: opts.signal })
        return res.data
      } catch (e) {
        throw normalizeError(e)
      }
    }, attempts)
  },
  async post<T>(path: string, opts: RequestOptions = {}): Promise<T> {
    try {
      const res = await client.post<T>(path, opts.body, { params: opts.params, signal: opts.signal })
      return res.data
    } catch (e) {
      throw normalizeError(e)
    }
  },
  async patch<T>(path: string, opts: RequestOptions = {}): Promise<T> {
    try {
      const res = await client.patch<T>(path, opts.body, { params: opts.params, signal: opts.signal })
      return res.data
    } catch (e) {
      throw normalizeError(e)
    }
  },
  async put<T>(path: string, opts: RequestOptions = {}): Promise<T> {
    try {
      const res = await client.put<T>(path, opts.body, { params: opts.params, signal: opts.signal })
      return res.data
    } catch (e) {
      throw normalizeError(e)
    }
  },
  async delete<T>(path: string, opts: RequestOptions = {}): Promise<T> {
    try {
      const res = await client.delete<T>(path, { params: opts.params, signal: opts.signal })
      return res.data
    } catch (e) {
      throw normalizeError(e)
    }
  },
}

/** Bounded retry wrapper — only for idempotent reads (network/5xx/429). */
async function withBoundedRetry<T>(fn: () => Promise<T>, attempts: number): Promise<T> {
  let lastErr: unknown
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn()
    } catch (err) {
      lastErr = err
      if (i === attempts - 1 || !isRetryable(err)) throw err
      await new Promise((r) => setTimeout(r, backoffDelay(i)))
    }
  }
  throw lastErr
}

export function storeTokens(access: string, refresh: string) {
  localStorage.setItem(TOKEN_KEY, access)
  localStorage.setItem(REFRESH_KEY, refresh)
}

export function clearTokens() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_KEY)
}
