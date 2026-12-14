/**
 * API facade — single entry point for all services.
 * VITE_API_MODE=mock (default) routes to the in-browser development adapter
 * with clearly-labeled demo data; VITE_API_MODE=http routes to the real
 * Averro FastAPI backend following the Stage 4 Doc 05 contract.
 */
import { ApiError, type ApiAdapter, type RequestOptions } from './types'
import { httpAdapter } from './http'

let mockAdapter: ApiAdapter | null = null
async function loadMock(): Promise<ApiAdapter> {
  const mod = await import('./mock/handlers')
  // Late-bind the document registry to avoid circular imports.
  const reg = await import('@/modules/registry')
  mod.bindRegistry({ list: reg.docRegistryList, get: reg.docRegistryGet })
  return mod.mockAdapter
}

const mode = (import.meta.env.VITE_API_MODE as string) || 'mock'

/** True when running on the development mock adapter. */
export const isMockMode = mode !== 'http'

/**
 * Proxy so the mock adapter is lazily loaded (keeps initial bundle lean).
 * Each method resolves the adapter first, then delegates the call — the
 * returned callable matches the ApiAdapter signature.
 */
export const api = new Proxy({} as ApiAdapter, {
  get(_target, prop: string) {
    return async (path: string, opts?: RequestOptions) => {
      const impl: ApiAdapter = isMockMode
        ? ((mockAdapter ??= await loadMock()))
        : httpAdapter
      const fn = (impl as unknown as Record<string, unknown>)[prop] as
        | ((p: string, o?: RequestOptions) => unknown)
        | undefined
      if (typeof fn !== 'function') {
        throw new ApiError({ status: 500, code: 'AVG-SYS-0500', title: 'Unknown API method', detail: String(prop) })
      }
      return fn(path, opts)
    }
  },
}) as ApiAdapter

export { ApiError }
export type { Paginated } from './types'
