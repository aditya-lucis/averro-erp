/**
 * DataTable system — interaction tests.
 * Covers: column visibility, sorting events, row selection & bulk bar,
 * loading skeletons, empty & error states, virtual scrolling windowing,
 * saved views persisted per viewKey.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import DataTable from '@/components/data/DataTable.vue'
import { i18n } from '@/i18n'
import type { ColumnDef } from '@/types'

const columns: ColumnDef[] = [
  { key: 'docNumber', label: { id: 'Nomor', en: 'Number' } },
  { key: 'amount', label: { id: 'Nilai', en: 'Amount' }, type: 'money', align: 'right' },
  { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
]

function rows(n: number) {
  return Array.from({ length: n }, (_, i) => ({
    id: `r${i}`,
    docNumber: `JV-2026-${String(i + 1).padStart(4, '0')}`,
    amount: 1000 * (i + 1),
    status: 'DRAFT',
  }))
}

function mountTable(props: Record<string, unknown> = {}) {
  return mount(DataTable, {
    props: { columns, rows: rows(20), ...props } as never,
    global: { plugins: [i18n, createPinia()] },
  })
}

describe('DataTable — render & kolom', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('merender header kolom dwibahasa', () => {
    const w = mountTable()
    expect(w.text()).toContain('Nomor')
    expect(w.text()).toContain('Nilai')
  })

  it('kolom dengan hidden awal tidak dirender', () => {
    const w = mountTable({ columns: [...columns, { key: 'note', label: { id: 'Catatan', en: 'Note' }, hidden: true }] })
    expect(w.text()).not.toContain('Catatan')
  })

  it('klik header sortable memicu event sort', async () => {
    const w = mountTable()
    const th = w.findAll('th').find((x) => x.text().includes('Nomor'))!
    await th.trigger('click')
    expect(w.emitted('sort')?.[0]).toEqual(['docNumber', 'asc'])
    await w.setProps({ sortKey: 'docNumber', sortOrder: 'asc' })
    await th.trigger('click')
    expect(w.emitted('sort')?.[1]).toEqual(['docNumber', 'desc'])
  })
})

describe('DataTable — seleksi & bulk bar', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('memicu event selection saat toggle baris', async () => {
    const w = mountTable({ selectable: true })
    const cb = w.find('tbody input[type="checkbox"]')
    await cb.setValue(true)
    expect(w.emitted('selection')?.[0]).toEqual([['r0']])
  })

  it('checkbox semua baris memilih seluruh id halaman', async () => {
    const w = mountTable({ selectable: true })
    const head = w.find('thead input[type="checkbox"]')
    await head.setValue(true)
    expect(w.emitted('selection')?.[0]).toEqual([[...rows(20).map((r) => r.id)]])
  })

  it('bulk bar muncul ketika ada baris terpilih', async () => {
    const w = mountTable({ selectable: true })
    await w.find('tbody input[type="checkbox"]').setValue(true)
    expect(w.text()).toContain('1 dipilih')
  })
})

describe('DataTable — state memuat/kosong/error', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('loading merender baris skeleton tanpa baris data', () => {
    const w = mountTable({ loading: true })
    expect(w.findAll('tbody tr').length).toBeGreaterThan(4)
    expect(w.text()).not.toContain('JV-2026-0001')
  })

  it('data kosong merender keadaan kosong', () => {
    const w = mountTable({ rows: [] })
    expect(w.text()).toContain('Tidak ada hasil')
  })

  it('error merender ErrorState dengan tombol coba lagi', async () => {
    const w = mountTable({ error: 'Koneksi gagal' })
    expect(w.text()).toContain('Koneksi gagal')
    const retry = w.findAll('button').find((b) => b.text().includes('Coba Lagi'))
    expect(retry).toBeTruthy()
    await retry!.trigger('click')
    expect(w.emitted('retry')).toBeTruthy()
  })
})

describe('DataTable — virtual scrolling & saved views', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('mode virtual merender subset dari 1000 baris', () => {
    const w = mountTable({ rows: rows(1000), virtual: true })
    const rendered = w.findAll('tbody tr').filter((tr) => tr.attributes('aria-hidden') !== 'true').length
    expect(rendered).toBeLessThan(1000)
    expect(rendered).toBeGreaterThan(10)
    expect(w.text()).toContain('mode virtual')
  })

  it('saved views dimuat dari localStorage per viewKey', () => {
    localStorage.setItem('averro.view.docs-x', JSON.stringify([{ name: 'Saya', hiddenKeys: ['amount'], widths: {} }]))
    const w = mountTable({ viewKey: 'docs-x' })
    // Saved views dropdown shows the count badge once a view exists.
    expect(w.html()).toContain('bookmark')
  })
})
