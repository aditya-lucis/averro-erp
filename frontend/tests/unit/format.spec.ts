/** Unit tests — Indonesian-aware formatters (Stage 3 §10 conventions). */
import { describe, expect, it } from 'vitest'
import {
  formatIDR, formatNumber, formatQty, formatThousands, formatDate, formatMonth, formatMonthShort,
  parseIdNumber, isoDate, previousPeriod, currentPeriod,
} from '@/utils/format'

describe('formatThousands — pemisah ribuan titik (konvensi Indonesia)', () => {
  it('memformat 1234567 menjadi 1.234.567', () => {
    expect(formatThousands(1_234_567)).toBe('1.234.567')
  })
  it('mempertahankan angka kecil tanpa titik', () => {
    expect(formatThousands(999)).toBe('999')
  })
  it('menangani nilai negatif', () => {
    expect(formatThousands(-12_500)).toBe('-12.500')
  })
})

describe('formatIDR — "Rp x" tanpa desimal', () => {
  it('memformat nilai positif', () => {
    expect(formatIDR(15_000)).toBe('Rp 15.000')
  })
  it('nilai kosong/undefined menjadi —', () => {
    expect(formatIDR(null)).toBe('—')
    expect(formatIDR(undefined)).toBe('—')
    expect(formatIDR('')).toBe('—')
  })
  it('string numerik dikonversi', () => {
    expect(formatIDR('2500')).toBe('Rp 2.500')
  })
  it('mode accounting menampilkan tanda kurung untuk negatif', () => {
    expect(formatIDR(-75_000, { accounting: true })).toBe('(Rp 75.000)')
  })
})

describe('formatNumber / formatQty', () => {
  it('desimal dengan koma (id-ID)', () => {
    expect(formatNumber(1234.5, 2)).toBe('1.234,5')
  })
  it('qty dengan maksimal 3 desimal', () => {
    expect(formatQty(12.25)).toBe('12,25')
    expect(formatQty(null)).toBe('—')
  })
})

describe('formatDate — DD/MM/YYYY', () => {
  it('tanggal ISO ditampilkan lokal', () => {
    expect(formatDate('2026-12-13T00:00:00Z')).toMatch(/\d{2}\/\d{2}\/2026/)
  })
  it('tanggal Date dengan waktu', () => {
    const d = new Date(2026, 11, 13, 9, 5)
    expect(formatDate(d, true)).toBe('13/12/2026 09:05')
  })
})

describe('formatMonth / formatMonthShort', () => {
  it('periode 2026-12 → "Desember 2026"', () => {
    expect(formatMonth('2026-12')).toBe('Desember 2026')
  })
  it('locale en → "December 2026"', () => {
    expect(formatMonth('2026-12', 'en')).toBe('December 2026')
  })
  it('pendek → "Des 26"', () => {
    expect(formatMonthShort('2026-12')).toBe('Des 26')
  })
})

describe('parseIdNumber — input "1.234,5" → 1234.5', () => {
  it('mengurai format Indonesia', () => {
    expect(parseIdNumber('1.234,5')).toBe(1234.5)
  })
  it('mengembalikan 0 untuk non-numerik', () => {
    expect(parseIdNumber('abc')).toBe(0)
  })
})

describe('isoDate & periode fiskal', () => {
  it('isoDate untuk input date', () => {
    expect(isoDate(new Date(2026, 11, 13))).toBe('2026-12-13')
  })
  it('previousPeriod Januari turun ke Desember tahun sebelumnya', () => {
    expect(previousPeriod('2027-01')).toBe('2026-12')
  })
  it('currentPeriod berformat YYYY-MM', () => {
    expect(currentPeriod()).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/)
  })
})
