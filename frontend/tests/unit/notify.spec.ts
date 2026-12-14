/**
 * Notification system — unit tests.
 * Covers: toast store kinds, dedup by key, sticky (duration 0),
 * auto-dismiss with fake timers, pause/resume, snackbar variant,
 * dismissAll, and the confirm-dialog integration via notify.confirm.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useToastStore } from '@/stores/toast'
import { confirmState } from '@/composables/useConfirm'

describe('Toast store — notifikasi global', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })

  it('menambah notifikasi sukses dengan durasi default', () => {
    const store = useToastStore()
    store.success('Draft tersimpan', 'JV-2026-0001')
    expect(store.toasts).toHaveLength(1)
    expect(store.toasts[0].kind).toBe('success')
    expect(store.toasts[0].duration).toBe(4200)
  })

  it('auto-dismiss setelah durasi berlalu', () => {
    const store = useToastStore()
    store.info('Memuat…')
    vi.advanceTimersByTime(4200 + 800)
    expect(store.toasts).toHaveLength(0)
  })

  it('duration 0 = sticky (tidak pernah auto-dismiss)', () => {
    const store = useToastStore()
    store.error('Sesi berakhir', undefined, { duration: 0 })
    vi.advanceTimersByTime(60_000)
    expect(store.toasts).toHaveLength(1)
  })

  it('dedup by key — dorongan kedua memperbarui, bukan menumpuk', () => {
    const store = useToastStore()
    store.error('Gagal memuat', 'Coba lagi', { key: 'load-x' })
    store.error('Gagal memuat data', 'Coba lagi nanti', { key: 'load-x' })
    expect(store.toasts).toHaveLength(1)
    expect(store.toasts[0].title).toBe('Gagal memuat data')
  })

  it('pause menahan auto-dismiss, resume melanjutkan', () => {
    const store = useToastStore()
    store.warning('Stok menipis')
    const id = store.toasts[0].id
    store.pause(id)
    vi.advanceTimersByTime(10_000)
    expect(store.toasts).toHaveLength(1)
    store.resume(id)
    vi.advanceTimersByTime(4200 + 800)
    expect(store.toasts).toHaveLength(0)
  })

  it('varian snackbar ter-render terpisah dari toast', () => {
    const store = useToastStore()
    store.push('info', 'Tersalin ke clipboard', undefined, { variant: 'snackbar' })
    expect(store.toasts[0].variant).toBe('snackbar')
  })

  it('dismissAll membersihkan semua notifikasi', () => {
    const store = useToastStore()
    store.success('A')
    store.error('B')
    store.dismissAll()
    expect(store.toasts).toHaveLength(0)
  })
})

describe('Confirm service — dialog konfirmasi destruktif', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('ask() membuka dialog dan resolve saat dikonfirmasi', async () => {
    const { useConfirm } = await import('@/composables/useConfirm')
    const confirm = useConfirm()
    const promise = confirm.ask({ title: 'Posting jurnal?', danger: true })
    expect(confirmState.open).toBe(true)
    expect(confirmState.options.danger).toBe(true)
    // Simulate ConfirmHost "confirm" click
    confirmState.resolve?.({ ok: true })
    confirmState.open = false
    await expect(promise).resolves.toEqual({ ok: true })
  })

  it('notify.confirm mewarisi kontrak useConfirm', async () => {
    const { notify } = await import('@/services/notify')
    const p = notify.confirm({ title: 'Void dokumen?' })
    expect(confirmState.open).toBe(true)
    confirmState.resolve?.({ ok: false })
    confirmState.open = false
    await expect(p).resolves.toEqual({ ok: false })
  })
})
