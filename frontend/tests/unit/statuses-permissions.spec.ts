/** Unit tests — status vocabulary & permission matching invariants. */
import { describe, expect, it } from 'vitest'
import { EDITABLE_STATUSES, STATUS_TRANSITIONS } from '@/constants/statuses'
import { BUILTIN_ROLES, PERMISSION_CATALOG, hasPermission } from '@/constants/permissions'
import { docRegistryList } from '@/modules/registry'
import { db as mockDb } from '@/api/mock/db'

describe('STATUS_TRANSITIONS — siklus dokumen (Stage 3 §7)', () => {
  it('DRAFT dapat diajukan dan dibatalkan', () => {
    expect(STATUS_TRANSITIONS.DRAFT).toContain('PENDING_APPROVAL')
    expect(STATUS_TRANSITIONS.DRAFT).toContain('CANCELLED')
  })
  it('PENDING_APPROVAL dapat disetujui/ditolak', () => {
    expect(STATUS_TRANSITIONS.PENDING_APPROVAL).toContain('APPROVED')
    expect(STATUS_TRANSITIONS.PENDING_APPROVAL).toContain('REJECTED')
  })
  it('status terminal tidak punya transisi keluar', () => {
    for (const terminal of ['CLOSED', 'CANCELLED', 'VOID', 'REVERSED']) {
      expect(STATUS_TRANSITIONS[terminal]).toEqual([])
    }
  })
  it('dokumen posted tidak pernah editable (BR-AE-14)', () => {
    expect(EDITABLE_STATUSES).not.toContain('POSTED')
    expect(EDITABLE_STATUSES).not.toContain('APPROVED')
  })
})

describe('hasPermission — wildcard ** dan *', () => {
  it('kecocokan persis', () => {
    expect(hasPermission(['finance.journal.read'], 'finance.journal.read')).toBe(true)
  })
  it('wildcard dua segmen ** mencakup semua turunan', () => {
    expect(hasPermission(['finance.**'], 'finance.journal.read')).toBe(true)
    expect(hasPermission(['finance.**'], 'finance.tax.rate.update')).toBe(true)
  })
  it('tanpa izin → ditolak', () => {
    expect(hasPermission(['finance.gl.read'], 'finance.journal.approve')).toBe(false)
    expect(hasPermission([], 'finance.gl.read')).toBe(false)
  })
})

describe('RBAC — peran bawaan', () => {
  it('setiap izin peran terdaftar pada katalog', () => {
    for (const role of Object.values(BUILTIN_ROLES)) {
      for (const perm of role.permissions) {
        if (perm === '**') continue
        if (perm.endsWith('.**')) {
          const base = perm.slice(0, -3)
          const hasAny = Object.keys(PERMISSION_CATALOG).some((k) => k.startsWith(`${base}.`))
          expect(hasAny, `wildcard ${perm} tanpa izin terkait di katalog`).toBe(true)
        } else {
          expect(PERMISSION_CATALOG[perm], `izin peran tidak terdaftar: ${perm}`).toBeDefined()
        }
      }
    }
  })
  it('tenant.admin memiliki wildcard penuh', () => {
    expect(BUILTIN_ROLES['tenant.admin'].permissions).toContain('**')
    expect(hasPermission(BUILTIN_ROLES['tenant.admin'].permissions, 'any.thing.here')).toBe(true)
  })
})

describe('Registry dokumen — integritas konfigurasi', () => {
  const docs = docRegistryList()

  it('semua modul 8 inti terwakili', () => {
    const modules = new Set(docs.map((d) => d.module))
    for (const m of ['finance', 'procurement', 'inventory', 'sales', 'production', 'hcm', 'project']) {
      expect(modules.has(m)).toBe(true)
    }
  })

  it('aksi hanya bertransisi pada status yang diizinkan peta status', () => {
    for (const def of docs) {
      for (const action of def.actions ?? []) {
        for (const from of action.fromStatuses) {
          const allowed = STATUS_TRANSITIONS[from] ?? []
          const ok = allowed.includes(action.toStatus) || from === action.toStatus
          expect(ok, `${def.key}.${action.key}: ${from} → ${action.toStatus}`).toBe(true)
        }
      }
    }
  })

  it('aksi tidak pernah berangkat dari status terminal', () => {
    const terminals = ['CLOSED', 'CANCELLED', 'VOID', 'REVERSED']
    for (const def of docs) {
      for (const action of def.actions ?? []) {
        for (const from of action.fromStatuses) {
          expect(terminals.includes(from), `${def.key}.${action.key} berangkat dari terminal ${from}`).toBe(false)
        }
      }
    }
  })

  it('setiap dokumen punya kolom, izin dasar, dan resource unik', () => {
    const resources = new Set<string>()
    for (const def of docs) {
      expect(def.columns.length).toBeGreaterThan(0)
      expect(def.permissionBase).toMatch(/^[a-z]+\.[a-z_]+$/)
      expect(resources.has(def.resource), `resource duplikat: ${def.resource}`).toBe(false)
      resources.add(def.resource)
    }
  })

  it('seed deterministik menghasilkan baris bermeta lengkap', () => {
    for (const def of docs) {
      const mk = () => {
        const mod = 2147483647
        let a = 12345
        const rand = () => {
          a = (a * 48271) % mod
          return a / mod
        }
        const ctx = {
          rng: rand,
          pick: <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)],
          int: (min: number, max: number) => min + Math.floor(rand() * (max - min + 1)),
          intStep: (min: number, max: number, step: number) => min + step * Math.floor(rand() * (Math.floor((max - min) / step) + 1)),
          weighted: <T,>(pairs: [T, number][]): T => {
            const total = pairs.reduce((s, [, w]) => s + w, 0)
            let r = rand() * total
            for (const [v, w] of pairs) {
              r -= w
              if (r <= 0) return v
            }
            return pairs[0][0]
          },
          db: mockDb,
        }
        return def.seed(ctx)
      }
      const rows1 = mk()
      const rows2 = mk()
      expect(rows1.length, `${def.key} seed kosong`).toBeGreaterThan(0)
      expect(rows1.length).toBe(rows2.length)
      for (const row of rows1) {
        expect(row.docNumber).toBeTruthy()
        expect(row.status).toBeTruthy()
        expect(row.companyId).toBeTruthy()
      }
    }
  })
})
