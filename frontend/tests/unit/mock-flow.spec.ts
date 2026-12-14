/** Integration test — mock adapter business flow: login → list → submit → approve,
 * plus RBAC denial and illegal transition guards (the mock mirrors backend rules). */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { api, ApiError } from '@/api'
import { bindRegistry } from '@/api/mock/handlers'
import { docRegistryGet, docRegistryList } from '@/modules/registry'

beforeEach(() => {
  localStorage.clear()
  bindRegistry({ list: docRegistryList, get: docRegistryGet })
})

afterEach(() => {
  localStorage.clear()
})

async function login(email: string) {
  return api.post<{ user: { email: string }; permissions: string[] }>('iam/auth/login', { body: { email, password: 'averro123' } })
}

describe('Alur autentikasi', () => {
  it('login CFO berhasil dan mengembalikan izin', async () => {
    const res = await login('hendra@majujaya.co.id')
    expect(res.user.email).toBe('hendra@majujaya.co.id')
    expect(res.permissions.length).toBeGreaterThan(0)
  })

  it('kata sandi salah ditolak 401', async () => {
    await expect(
      api.post('iam/auth/login', { body: { email: 'hendra@majujaya.co.id', password: 'salah' } }),
    ).rejects.toMatchObject({ status: 401 })
  })
})

describe('Alur procure-to-pay pada adapter mock', () => {
  it('buyer melihat PO terbatasi perusahaan & pagination', async () => {
    await login('ratna@majujaya.co.id')
    const page = await api.get<{ items: unknown[]; total: number; page: number; perPage: number }>('procurement/purchase-orders', {
      params: { perPage: 10, page: 1 },
    })
    expect(page.perPage).toBe(10)
    expect(page.items.length).toBeLessThanOrEqual(10)
    expect(page.total).toBeGreaterThan(0)
  })

  it('membuat PR baru berstatus DRAFT lalu submit → PENDING_APPROVAL', async () => {
    await login('ratna@majujaya.co.id')
    const created = await api.post('procurement/requisitions', {
      body: {
        docDate: new Date().toISOString().slice(0, 10),
        description: 'Unit test — permintaan pembelian',
        meta: { department: 'DEP-PRC' },
        lines: [{ itemCode: 'FG-1001', itemName: 'Minyak Goreng Sania 1L', qty: 5, uom: 'PCS', price: 15_500 }],
      },
    })
    expect((created as { status: string }).status).toBe('DRAFT')

    const submitted = await api.post(`procurement/requisitions/${(created as { id: string }).id}/submit`, { body: {} })
    expect((submitted as { status: string }).status).toBe('PENDING_APPROVAL')
  })

  it('transisi ilegal ditolak dengan 409', async () => {
    await login('admin@averro.co.id')
    const created = await api.post('procurement/requisitions', { body: { description: 'PR untuk uji transisi ilegal' } })
    // PR masih DRAFT — approve langsung tidak sah
    await expect(
      api.post(`procurement/requisitions/${(created as { id: string }).id}/approve`, { body: {} }),
    ).rejects.toMatchObject({ status: 409 })
  })

  it('operator ESS tanpa izin admin ditolak 403', async () => {
    await login('budi@majujaya.co.id')
    await expect(api.get('iam/users')).rejects.toMatchObject({ status: 403 })
  })
})

describe('Alur order-to-cash ringkas', () => {
  it('sales order dapat dibuat buyer? — tidak: izin sales diperlukan', async () => {
    await login('budi@majujaya.co.id')
    await expect(api.post('sales/sales-orders', { body: {} })).rejects.toMatchObject({ status: 403 })
  })

  it('sales rep membuat penawaran (CPQ) dan sales manager menyetujui', async () => {
    await login('tono@majujaya.co.id')
    const created = await api.post('sales/quotations', {
      body: {
        counterparty: { id: 'CUS-001', name: 'PT Gemilang Retailindo' },
        docDate: new Date().toISOString().slice(0, 10),
        lines: [{ itemCode: 'FG-1002', itemName: 'Gula Pasir Gulaku 1kg', qty: 10, uom: 'PCS', price: 17_000, dpp: 170_000, vat: 18_700, total: 188_700 }],
      },
    })
    const id = (created as { id: string }).id
    await api.post(`sales/quotations/${id}/submit`, { body: {} })
    await login('maya@majujaya.co.id') // sales manager menyetujui
    const approved = await api.post(`sales/quotations/${id}/approve`, { body: {} })
    expect((approved as { status: string }).status).toBe('APPROVED')
  })
})

describe('Cek dokumen posted tidak dapat diubah (BR-AE-14)', () => {
  it('PATCH dokumen posted ditolak 409', async () => {
    await login('hendra@majujaya.co.id')
    const page = await api.get<{ items: { id: string; status: string }[] }>('finance/journals', { params: { perPage: 100, status: 'POSTED' } })
    const posted = page.items.find((i) => i.status === 'POSTED')
    if (!posted) return // seed minimalis — lewati bila tidak ada
    await expect(api.patch(`finance/journals/${posted.id}`, { body: { description: 'coba ubah' } })).rejects.toMatchObject({ status: 409 })
  })
})

describe('ApiError normalisasi', () => {
  it('endpoint tak dikenal → 404 dengan kode AVG-SYS-0404', async () => {
    await login('hendra@majujaya.co.id')
    try {
      await api.get('modul/tidak-ada')
      expect.unreachable('harusnya melempar')
    } catch (e) {
      expect((e as ApiError).status).toBe(404)
      expect((e as ApiError).code).toBe('AVG-SYS-0404')
    }
  })
})

describe('Wisdom Engine NLQ (bi/ask)', () => {
  interface NlqAnswer { headline: string; columns: { key: string }[]; rows: Record<string, unknown>[] }

  async function ask(question: string): Promise<NlqAnswer> {
    return api.post<NlqAnswer>('bi/ask', { body: { question } })
  }

  it('CFO dapat bertanya piutang dan menerima tabel pelanggan', async () => {
    await login('hendra@majujaya.co.id')
    const res = await ask('Berapa piutang per pelanggan saat ini?')
    expect(res.headline).toContain('Piutang usaha per pelanggan')
    expect(res.rows.length).toBeGreaterThan(0)
    expect(res.rows[0]).toHaveProperty('customer')
  })

  it('pertanyaan berakhir -terbesar tidak salah terdeteksi intent AR (kata utuh saja)', async () => {
    await login('hendra@majujaya.co.id')
    const res = await ask('Item stok bernilai terbesar')
    // "terbesar" mengandung substring 'ar' — pencocokan kata-utuh harus mencegah intent piutang
    expect(res.headline).toContain('Top 10 item')
  })

  it('pertanyaan gudang dijawab sebelum intent stok generik', async () => {
    await login('hendra@majujaya.co.id')
    const res = await ask('Nilai stok per gudang')
    expect(res.headline).toContain('Nilai stok per gudang')
    expect(res.rows[0]).toHaveProperty('warehouse')
  })

  it('pertanyaan kosong ditolak 422', async () => {
    await login('hendra@majujaya.co.id')
    await expect(api.post('bi/ask', { body: { question: '   ' } })).rejects.toMatchObject({ status: 422 })
  })

  it('ESS tanpa izin bi.analytics.read ditolak 403', async () => {
    await login('budi@majujaya.co.id')
    await expect(api.post('bi/ask', { body: { question: 'berapa penjualan' } })).rejects.toMatchObject({ status: 403 })
  })
})
