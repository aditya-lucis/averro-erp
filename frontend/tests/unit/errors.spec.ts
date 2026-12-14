/**
 * Centralized error handling — unit tests.
 * Covers: describeError for every HTTP status class, field error mapping,
 * correlation IDs, retry policy (idempotent only) and the bounded retry.
 */
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/types'
import { describeError, mapFieldErrors, isRetryable, withRetry, statusMessageKey } from '@/utils/errors'

const t = (key: string) => `⟨${key}⟩`

describe('statusMessageKey — pemetaan status HTTP → kunci i18n', () => {
  it.each([
    [400, 'errors.status400'], [401, 'errors.status401'], [403, 'errors.status403'],
    [404, 'errors.status404'], [409, 'errors.status409'], [422, 'errors.status422'],
    [429, 'errors.status429'], [500, 'errors.status500'], [502, 'errors.status502'],
    [503, 'errors.status503'], [504, 'errors.status504'],
  ])('status %d → %s', (status, key) => {
    expect(statusMessageKey(status)).toBe(key)
  })
  it('status tak dikenal → unexpected', () => {
    expect(statusMessageKey(418)).toBe('errors.unexpected')
  })
})

describe('describeError — normalisasi pusat', () => {
  it('memetakan ApiError 403 ke pesan terlokalisasi + korelasi', () => {
    const err = new ApiError({ status: 403, code: 'AVG-AUTH-0101', title: 'Forbidden', detail: 'insufficient scope', correlationId: 'req-123' })
    const d = describeError(err, t)
    expect(d.title).toBe('⟨errors.status403⟩')
    expect(d.detail).toContain('insufficient scope')
    expect(d.detail).toContain('⟨errors.correlation⟩')
    expect(d.correlationId).toBe('req-123')
    expect(d.status).toBe(403)
  })

  it('ApiError 422 membawa fieldErrors untuk form', () => {
    const err = new ApiError({
      status: 422,
      fieldErrors: [
        { field: 'amount', message: 'must be positive' },
        { field: 'lines.qty', message: 'greater than 0' },
      ],
    })
    const d = describeError(err, t)
    expect(d.fieldErrors).toHaveLength(2)
    expect(mapFieldErrors(err)).toEqual({ amount: 'must be positive', 'lines.qty': 'greater than 0' })
  })

  it('network error (status 0) ditandai offline', () => {
    const d = describeError(new ApiError({ status: 0, title: 'Network error' }), t)
    expect(d.offline).toBe(true)
  })

  it('Error JS generik tidak membocorkan pesan internal', () => {
    const d = describeError(new Error('SQLSTATE[23505] duplicate key'), t)
    expect(d.title).toBe('⟨errors.unexpected⟩')
    expect(d.detail).not.toContain('SQLSTATE')
  })
})

describe('isRetryable — hanya operasi aman diulang', () => {
  it('network/timeout (status 0) dapat diulang', () => {
    expect(isRetryable(new ApiError({ status: 0 }))).toBe(true)
  })
  it('429 dan 5xx dapat diulang', () => {
    expect(isRetryable(new ApiError({ status: 429 }))).toBe(true)
    expect(isRetryable(new ApiError({ status: 503 }))).toBe(true)
  })
  it('4xx domain (403/409/422) tidak diulang', () => {
    expect(isRetryable(new ApiError({ status: 403 }))).toBe(false)
    expect(isRetryable(new ApiError({ status: 409 }))).toBe(false)
    expect(isRetryable(new ApiError({ status: 422 }))).toBe(false)
  })
})

describe('withRetry — retry terbatas untuk operasi idempotent', () => {
  it('berhasil setelah kegagalan jaringan pertama', async () => {
    vi.useFakeTimers()
    let calls = 0
    const fn = async () => {
      calls++
      if (calls === 1) throw new ApiError({ status: 0 })
      return 'ok'
    }
    const p = withRetry(fn)
    await vi.advanceTimersByTimeAsync(1000)
    await expect(p).resolves.toBe('ok')
    expect(calls).toBe(2)
    vi.useRealTimers()
  })

  it('tidak mengulang untuk error 409 (konflik domain)', async () => {
    let calls = 0
    const fn = async () => {
      calls++
      throw new ApiError({ status: 409 })
    }
    await expect(withRetry(fn)).rejects.toMatchObject({ status: 409 })
    expect(calls).toBe(1)
  })

  it('menyerah setelah upaya maksimal', async () => {
    vi.useFakeTimers()
    let calls = 0
    const fn = async () => {
      calls++
      throw new ApiError({ status: 503 })
    }
    const p = withRetry(fn, 2)
    // attach the rejection handler BEFORE advancing timers to avoid a
    // transient unhandled rejection
    const expectation = expect(p).rejects.toMatchObject({ status: 503 })
    await vi.advanceTimersByTimeAsync(3000)
    await expectation
    expect(calls).toBe(3)
    vi.useRealTimers()
  })
})
