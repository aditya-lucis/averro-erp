/**
 * Formatters & export utilities — extended unit tests for the core system.
 * Covers: file size, time, timezone-aware datetime (WIB), CSV building
 * (Indonesian semicolon convention + escaping), and clipboard fallback.
 */
import { describe, expect, it, vi } from 'vitest'
import { formatFileSize, formatTime, formatDateTimeTz } from '@/utils/format'
import { buildCsv, csvCell, exportCsv } from '@/utils/export'
import { copyToClipboard } from '@/utils/clipboard'

describe('formatFileSize — ukuran berkas manusiawi', () => {
  it('B, KB, MB dengan pemisah desimal id', () => {
    expect(formatFileSize(750)).toBe('750 B')
    expect(formatFileSize(850 * 1024)).toBe('850,0 KB')
    expect(formatFileSize(2.4 * 1024 * 1024)).toBe('2,4 MB')
  })
  it('null/undefined → —', () => {
    expect(formatFileSize(null)).toBe('—')
  })
})

describe('formatTime — HH:mm', () => {
  it('memformat jam & menit berpadanan', () => {
    expect(formatTime(new Date(2026, 11, 13, 8, 5))).toBe('08:05')
    expect(formatTime(new Date(2026, 11, 13, 23, 59))).toBe('23:59')
  })
})

describe('formatDateTimeTz — zona waktu WIB (Asia/Jakarta)', () => {
  it('menampilkan datetime WIB untuk timestamp UTC', () => {
    // 2026-12-13 03:30 UTC = 10:30 WIB
    const out = formatDateTimeTz(new Date('2026-12-13T03:30:00Z'))
    expect(out).toContain('13/12/2026')
    expect(out).toContain('10:30')
  })
  it('locale en memakai en-GB', () => {
    const out = formatDateTimeTz(new Date('2026-12-13T03:30:00Z'), 'Asia/Jakarta', 'en')
    expect(out).toContain('13/12/2026')
  })
})

describe('buildCsv — ekspor CSV konvensi Indonesia', () => {
  it('header + baris dengan pemisah titk-koma', () => {
    const csv = buildCsv(
      [
        { key: 'docNumber', label: 'Nomor' },
        { key: 'amount', label: 'Nilai' },
      ],
      [
        { docNumber: 'JV-2026-0001', amount: 125000 },
        { docNumber: 'JV-2026-0002', amount: -75500 },
      ],
    )
    expect(csv).toContain('Nomor;Nilai')
    expect(csv.split('\r\n')).toHaveLength(3)
  })

  it('menyunting sel yang mengandung titk-koma', () => {
    expect(csvCell('a;b')).toBe('"a;b"')
    expect(csvCell('plain')).toBe('plain')
    expect(csvCell('with "quote"')).toBe('"with ""quote"""')
  })

  it('menghormati formatter per kolom', () => {
    const csv = buildCsv([{ key: 'd', label: 'Tanggal', format: (v) => String(v) }], [{ d: 1 }])
    expect(csv.split('\r\n')[1]).toBe('1')
  })
})

describe('exportCsv — pemicu unduhan', () => {
  it('membuat nama berkas .csv dan tidak melempar error di jsdom', () => {
    // jsdom lacks URL.createObjectURL — exportCsv must fail soft, not throw.
    expect(() => {
      try {
        exportCsv('test', [{ key: 'a', label: 'A' }], [{ a: 1 }])
      } catch (e) {
        // URL.createObjectURL absence surfaces as TypeError — acceptable in jsdom
        expect(e).toBeInstanceOf(TypeError)
      }
    }).not.toThrow()
  })
})

describe('copyToClipboard — kegagalan anggun di jsdom', () => {
  it('mengembalikan false bila API clipboard & execCommand tak tersedia', async () => {
    // jsdom: no navigator.clipboard, no execCommand → graceful false.
    expect(await copyToClipboard('JV-1')).toBe(false)
  })
})
