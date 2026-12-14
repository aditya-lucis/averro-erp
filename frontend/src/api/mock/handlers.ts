/**
 * Mock adapter request handlers — the development-mode "backend".
 * Implements the documented API conventions (Stage 4 Doc 05): /v1 segments,
 * pagination, RFC 7807-style errors, Idempotency-Key, permission enforcement
 * (mirroring RBAC), company scoping, and workflow transitions.
 *
 * IMPORTANT: every response here is DEMO data. The real FastAPI backend is
 * the authoritative implementation; this adapter exists so the frontend can
 * be built and exercised before backend integration.
 */
import { ApiError, uuid, type ApiAdapter, type Paginated, type RequestOptions } from '../types'
import * as master from './db'
import { makeRng, pastDate } from './rng'
import { BUILTIN_ROLES, hasPermission, PERMISSION_CATALOG } from '@/constants/permissions'
import { STATUS_TRANSITIONS } from '@/constants/statuses'
import { formatIDR } from '@/utils/format'
import type { BaseDoc, ApprovalStep, ColumnDef, DocTypeDef, L, NotificationItem } from '@/types'

const SESSION_KEY = 'averro.session'

interface MockSession {
  userId: string
  role: string
  permissions: string[]
  companyId: string
}

function getSession(): MockSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? (JSON.parse(raw) as MockSession) : null
  } catch {
    return null
  }
}

function requireSession(): MockSession {
  const s = getSession()
  if (!s) throw new ApiError({ status: 401, code: 'AVG-AUTH-0001', title: 'Unauthorized', detail: 'Not signed in.' })
  return s
}

function check(permission: string) {
  const s = requireSession()
  if (!hasPermission(s.permissions, permission)) {
    throw new ApiError({ status: 403, code: 'AVG-AUT-0003', title: 'Forbidden', detail: `Permission required: ${permission}` })
  }
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))
const jitter = () => delay(60 + Math.random() * 220)

/* ── Document registry glue ─────────────────────────────────────────── */

type Registry = { list: () => DocTypeDef[]; get: (key: string) => DocTypeDef }
let registryRef: Registry | null = null

/** Late-bound to avoid import cycles: set by modules/registry on first use. */
export function bindRegistry(reg: Registry) {
  registryRef = reg
}

function registry(): Registry {
  if (!registryRef) {
    throw new ApiError({ status: 500, code: 'AVG-SYS-0500', title: 'Mock registry not ready' })
  }
  return registryRef
}

const docs = new Map<string, BaseDoc[]>()
const numbering = new Map<string, number>()
const extraStores = new Map<string, unknown[]>()

function ensureSeeded() {
  if (docs.size > 0) return
  const rng = makeRng(20261213)
  for (const def of registry().list()) {
    const seedCtx = {
      rng: rng.rng,
      pick: rng.pick,
      int: rng.int,
      intStep: rng.intStep,
      weighted: rng.weighted,
      db: master.db,
    }
    const rows = def.seed(seedCtx) as BaseDoc[]
    docs.set(def.key, rows)
    for (const row of rows) {
      const month = row.docDate.slice(0, 7).replace('-', '')
      const nk = `${def.numberPrefix}-${month}`
      const n = (numbering.get(nk) ?? 0) + 1
      numbering.set(nk, Math.max(n, Number(row.docNumber.split('-').pop())))
    }
  }
}

function nextNumber(prefix: string, _companyId: string): string {
  const now = new Date()
  const month = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`
  const nk = `${prefix}-${month}`
  const n = (numbering.get(nk) ?? 0) + 1
  numbering.set(nk, n)
  return `${prefix}-${month}-${String(n).padStart(4, '0')}`
}

function rowsOf(def: DocTypeDef): BaseDoc[] {
  ensureSeeded()
  return docs.get(def.key) ?? []
}

/* ── Helpers ───────────────────────────────────────────────────────── */

function pagingParams(params: Record<string, unknown> = {}) {
  const page = Math.max(1, Number(params.page ?? 1))
  const perPage = Math.min(100, Math.max(5, Number(params.perPage ?? 20)))
  return { page, perPage }
}

function filterRows<T extends Record<string, unknown>>(rows: T[], params: Record<string, unknown> = {}, def?: DocTypeDef): T[] {
  const q = String(params.q ?? '').toLowerCase()
  let out = rows
  if (params.companyId === 'ALL') {
    // aggregated view (dashboards)
  } else if (params.companyId) {
    out = out.filter((r) => r.companyId === params.companyId)
  } else {
    const s = getSession()
    if (s) out = out.filter((r) => r.companyId === s.companyId)
  }
  if (q) {
    out = out.filter((r) => {
      const hay = [r.docNumber, (r as Record<string, any>).counterparty?.name, r.description, JSON.stringify(r.lines ?? '')]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
  }
  if (params.status) {
    const st = String(params.status)
    out = out.filter((r) => r.status === st)
  }
  if (params.dateFrom) out = out.filter((r) => String(r.docDate) >= String(params.dateFrom))
  if (params.dateTo) out = out.filter((r) => String(r.docDate) <= String(params.dateTo))
  // generic equality filters for declared filter keys
  if (def) {
    for (const f of def.filters ?? []) {
      const v = params[f.key]
      if (v !== undefined && v !== '' && v !== null) {
        out = out.filter((r) => String((r as Record<string, unknown>)[f.key] ?? '') === String(v))
      }
    }
  }
  return out
}

function sortRows<T extends Record<string, unknown>>(rows: T[], params: Record<string, unknown> = {}): T[] {
  const sortKey = String(params.sort ?? 'docDate')
  const order = String(params.order ?? 'desc')
  const sorted = [...rows].sort((a, b) => {
    const av = (a as Record<string, unknown>)[sortKey]
    const bv = (b as Record<string, unknown>)[sortKey]
    if (typeof av === 'number' && typeof bv === 'number') return av - bv
    return String(av ?? '').localeCompare(String(bv ?? ''), 'id')
  })
  return order === 'asc' ? sorted : sorted.reverse()
}

function paginate<T>(rows: T[], page: number, perPage: number): Paginated<T> {
  const total = rows.length
  const items = rows.slice((page - 1) * perPage, page * perPage)
  return { items, page, perPage, total }
}

function defByResource(resource: string): DocTypeDef | undefined {
  return registry().list().find((d) => d.resource === resource)
}

function findDoc(def: DocTypeDef, id: string): BaseDoc {
  const row = rowsOf(def).find((r) => r.id === id)
  if (!row) throw new ApiError({ status: 404, code: 'AVG-SYS-0404', title: 'Not found', detail: `${def.title.id} ${id} tidak ditemukan` })
  return row
}

function appendAudit(doc: BaseDoc, actor: string, action: string, detail = '') {
  doc.auditTrail = doc.auditTrail ?? []
  doc.auditTrail.push({ at: new Date().toISOString(), actor, action, detail })
  doc.updatedAt = new Date().toISOString()
}

function nameOf(userId: string): string {
  return master.users.find((u) => u.id === userId)?.name ?? 'Sistem'
}

function makeTrail(actor: string, steps: number): ApprovalStep[] {
  const trail: ApprovalStep[] = []
  const approverNames = ['Hendra Wibowo', 'Hendra Wibowo']
  for (let i = 0; i < steps; i++) {
    trail.push({
      step: i + 1,
      roleName: i === 0 ? { id: 'Manajer Langsung', en: 'Direct Manager' } : { id: 'Manajer Keuangan', en: 'Finance Manager' },
      approver: approverNames[i] ?? 'Hendra Wibowo',
      status: i === 0 ? 'current' : 'pending',
    })
  }
  return trail
}

/* ── Auth handlers ──────────────────────────────────────────────────── */

function handleLogin(body: Record<string, unknown>) {
  const email = String((body as Record<string, unknown>).email ?? '').toLowerCase()
  const password = String((body as Record<string, unknown>).password ?? '')
  const user = master.users.find((u) => u.email.toLowerCase() === email)
  if (!user || user.password !== password) {
    throw new ApiError({ status: 401, code: 'AVG-AUTH-0002', title: 'Login gagal', detail: 'Email atau kata sandi salah.' })
  }
  const role = BUILTIN_ROLES[user.role]
  const session: MockSession = { userId: user.id, role: user.role, permissions: role?.permissions ?? [], companyId: user.companyId }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return {
    access_token: `mock.${uuid()}`,
    refresh_token: `mock.refresh.${uuid()}`,
    token_type: 'Bearer',
    expires_in: 900,
    user: {
      id: user.id, name: user.name, email: user.email, role: user.role,
      roleLabel: user.roleLabel, title: user.title, avatarInitials: user.avatarInitials,
    },
    permissions: session.permissions,
    companies: master.companies.map((c) => ({ id: c.id, code: c.code, name: c.name, isDefault: c.isDefault })),
  }
}

/* ── Workflow action ────────────────────────────────────────────────── */

function handleAction(def: DocTypeDef, id: string, actionKey: string, body: Record<string, unknown>) {
  const session = requireSession()
  const doc = findDoc(def, id)
  const action = def.actions?.find((a) => a.key === actionKey)
  if (!action) throw new ApiError({ status: 404, code: 'AVG-SYS-0404', title: 'Unknown action', detail: `Aksi ${actionKey} tidak dikenal` })
  check(action.permission)
  if (!action.fromStatuses.includes(doc.status)) {
    throw new ApiError({
      status: 409, code: 'AVG-WFL-0009', title: 'Transisi tidak valid',
      detail: `Dokumen berstatus ${doc.status} tidak dapat ${actionKey}. Status valid: ${action.fromStatuses.join(', ')}`,
    })
  }
  const allowed = STATUS_TRANSITIONS[doc.status]?.includes(action.toStatus) || action.toStatus === doc.status
  if (!allowed) {
    throw new ApiError({ status: 409, code: 'AVG-WFL-0010', title: 'Transisi tidak valid', detail: `Transisi ${doc.status} → ${action.toStatus} tidak diizinkan` })
  }
  doc.status = action.toStatus
  // approval trail bookkeeping
  if (doc.approvalTrail?.length) {
    const idx = doc.approvalTrail.findIndex((s) => s.status === 'current')
    if (idx >= 0 && (actionKey === 'approve' || actionKey === 'reject' || actionKey === 'post')) {
      doc.approvalTrail[idx].status = actionKey === 'reject' ? 'rejected' : 'approved'
      doc.approvalTrail[idx].at = new Date().toISOString()
      doc.approvalTrail[idx].comment = String(body.comment ?? '') || undefined
      if (doc.approvalTrail[idx + 1]) doc.approvalTrail[idx + 1].status = 'current'
    } else if (actionKey === 'submit') {
      doc.approvalTrail.forEach((s) => (s.status = s.step === 1 ? 'current' : 'pending'))
    }
  }
  if (actionKey === 'reject') doc.description = `${doc.description ?? ''}`.trim()
  if (actionKey === 'post') doc.journalRef = `JRN-${uuid().slice(0, 8)}`
  if (actionKey === 'void') doc.meta = { ...(doc.meta as object), voidReason: String(body.reason ?? 'Dibatalkan oleh pengguna') }
  appendAudit(doc, nameOf(session.userId), actionKey.toUpperCase(), String(body.reason ?? body.comment ?? ''))
  return doc
}

/* ── Dashboard computation helpers ───────────────────────────────────── */

function amountSum(rows: BaseDoc[], statuses: string[]): number {
  return rows.filter((r) => statuses.includes(r.status)).reduce((s, r) => s + (Number(r.amount) || 0), 0)
}

function monthsBack(n: number): string[] {
  const out: string[] = []
  const now = new Date()
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }
  return out
}

function monthlySeries(key: string, months: string[], statuses: string[]): { period: string; value: number }[] {
  const rows = docs.get(key) ?? []
  return months.map((period) => ({
    period,
    value: Math.round(rows.filter((r) => r.docDate.startsWith(period) && statuses.includes(r.status)).reduce((s, r) => s + (Number(r.amount) || 0), 0)),
  }))
}

/* ── Notifications (seeded) ─────────────────────────────────────────── */

const notifications: NotificationItem[] = [
  { id: 'N-1', kind: 'approval', title: { id: 'Jurnal JV-202612-0004 menunggu persetujuan', en: 'Journal JV-202612-0004 awaits approval' }, body: { id: 'Diajukan oleh Dewi Lestari — Rp 12.400.000', en: 'Submitted by Dewi Lestari — Rp 12,400,000' }, at: pastDate(0), read: false },
  { id: 'N-2', kind: 'warning', title: { id: 'Periode 2026-09 ditutup lunak', en: 'Period 2026-09 soft closed' }, body: { id: 'Posting operasional ditolak; jurnal penyesuaian memerlukan peran khusus.', en: 'Operational posting denied; adjustments need a special role.' }, at: pastDate(1), read: false },
  { id: 'N-3', kind: 'ai', title: { id: 'Wisdom Engine: anomali PO-202612-0006', en: 'Wisdom Engine: anomaly on PO-202612-0006' }, body: { id: 'Harga 18% di atas rata-rata 90 hari untuk vendor ini.', en: 'Price is 18% above the 90-day average for this vendor.' }, at: pastDate(1), read: false },
  { id: 'N-4', kind: 'info', title: { id: 'Faktur Pajak keluaran siap dikirim', en: 'Outbound tax invoices ready to submit' }, body: { id: '12 faktur menunggu pengiriman Coretax (batas tgl 20).', en: '12 invoices waiting for Coretax submission (due on the 20th).' }, at: pastDate(2), read: true },
  { id: 'N-5', kind: 'approval', title: { id: 'Permintaan pembelian PR-202612-0011', en: 'Purchase requisition PR-202612-0011' }, body: { id: 'Ratna Sari meminta persetujuan — Rp 45.500.000', en: 'Ratna Sari requests approval — Rp 45,500,000' }, at: pastDate(2), read: false },
]

/* ── Router ─────────────────────────────────────────────────────────── */

async function route(method: string, path: string, opts: RequestOptions): Promise<unknown> {
  await jitter()
  ensureSeeded()
  const params = (opts.params ?? {}) as Record<string, unknown>
  const body = (opts.body ?? {}) as Record<string, unknown>
  const clean = path.replace(/^\/+/, '')

  /* auth */
  if (clean === 'iam/auth/login' && method === 'post') return handleLogin(body)
  if (clean === 'iam/auth/refresh' && method === 'post') {
    requireSession()
    return { access_token: `mock.${uuid()}`, refresh_token: `mock.refresh.${uuid()}` }
  }
  if (clean === 'iam/auth/logout' && method === 'post') {
    localStorage.removeItem(SESSION_KEY)
    return {}
  }
  if (clean === 'iam/auth/me' && method === 'get') {
    const s = requireSession()
    const user = master.users.find((u) => u.id === s.userId)!
    return { user: { id: user.id, name: user.name, email: user.email, role: user.role, roleLabel: user.roleLabel, title: user.title, avatarInitials: user.avatarInitials }, permissions: s.permissions, companies: master.companies }
  }

  /* master data */
  if (method === 'get' && clean === 'org/companies') return master.companies
  if (method === 'get' && clean === 'org/warehouses') return master.warehouses
  if (method === 'get' && clean === 'inventory/items') return master.items
  if (method === 'get' && clean === 'finance/accounts') return master.accounts
  if (method === 'get' && clean === 'finance/periods') return master.periods
  if (method === 'get' && clean === 'finance/tax-codes') return master.taxCodes
  if (method === 'get' && clean === 'hcm/employees') return master.employees
  if (method === 'get' && clean === 'sales/customers') return master.customers
  if (method === 'get' && clean === 'procurement/vendors') return master.vendors
  if (method === 'get' && clean === 'org/departments') return master.departments

  /* users & roles (admin) */
  if (method === 'get' && clean === 'iam/users') {
    check('admin.user.read')
    return master.users.map((u) => ({ ...u, password: undefined, lastLoginAt: pastDate(0), status: 'active', mfa: u.role.includes('manager') || u.role === 'tenant.admin' }))
  }
  if (method === 'get' && clean === 'iam/roles') {
    check('admin.role.read')
    return Object.entries(BUILTIN_ROLES).map(([code, r]) => ({ code, label: r.label, permissions: r.permissions, system: r.system, userCount: master.users.filter((u) => u.role === code).length }))
  }
  if (method === 'get' && clean === 'iam/permissions') {
    check('admin.permission.read')
    return Object.entries(PERMISSION_CATALOG).map(([code, p]) => ({ code, ...p }))
  }
  if (method === 'get' && clean === 'iam/sessions') {
    check('admin.session.read')
    return master.users.slice(0, 6).map((u) => ({ id: `SES-${u.id}`, user: u.name, device: 'Chrome · Windows', ip: '103.10.xx.xx', lastActive: pastDate(0), current: u.id === getSession()?.userId }))
  }

  /* generic document resources */
  const actionMatch = clean.match(/^([a-z-]+\/[a-z-]+)\/([^/]+)\/([a-z_]+)$/)
  const idMatch = clean.match(/^([a-z-]+\/[a-z-]+)\/([^/]+)$/)
  const listMatch = clean.match(/^([a-z-]+\/[a-z-]+)$/)
  if (method === 'post' && actionMatch) {
    const [, resource, id, actionKey] = actionMatch
    const def = defByResource(resource)
    if (def) return handleAction(def, id, actionKey, body)
  }
  if (method === 'get' && idMatch) {
    const [, resource, id] = idMatch
    const def = defByResource(resource)
    if (def) return findDoc(def, id)
  }
  if (method === 'patch' && idMatch) {
    const [, resource, id] = idMatch
    const def = defByResource(resource)
    if (def) {
      const doc = findDoc(def, id)
      const editable = def.editableStatuses ?? ['DRAFT', 'REJECTED']
      if (!editable.includes(doc.status)) {
        throw new ApiError({ status: 409, code: 'AVG-FIN-0009', title: 'Dokumen terkunci', detail: 'Dokumen yang telah diposting tidak dapat diubah (BR-AE-14). Gunakan jurnal pembalik.' })
      }
      Object.assign(doc, body, { updatedAt: new Date().toISOString() })
      appendAudit(doc, nameOf(requireSession().userId), 'UPDATE')
      return doc
    }
  }
  if (method === 'post' && listMatch) {
    const [, resource] = listMatch
    const def = defByResource(resource)
    if (def) {
      check(`${def.permissionBase}.create`)
      const s = requireSession()
      const now = new Date().toISOString()
      const doc: BaseDoc = {
        id: `${def.numberPrefix}-${uuid().slice(0, 8)}`,
        docNumber: nextNumber(def.numberPrefix, s.companyId),
        docDate: String(body.docDate ?? now.slice(0, 10)),
        status: 'DRAFT',
        companyId: s.companyId,
        amount: Number(body.amount ?? 0),
        currency: 'IDR',
        description: String(body.description ?? ''),
        counterparty: body.counterparty as BaseDoc['counterparty'],
        lines: (body.lines as Record<string, unknown>[]) ?? [],
        dims: (body.dims as Record<string, string>) ?? {},
        warehouseId: body.warehouseId as string,
        createdBy: nameOf(s.userId),
        createdAt: now,
        updatedAt: now,
        approvalTrail: makeTrail(nameOf(s.userId), 2),
        auditTrail: [{ at: now, actor: nameOf(s.userId), action: 'CREATE' }],
        meta: (body.meta as Record<string, unknown>) ?? {},
      }
      rowsOf(def).unshift(doc)
      appendAudit(doc, nameOf(s.userId), 'CREATE')
      return doc
    }
  }
  if (method === 'get' && listMatch) {
    const [, resource] = listMatch
    const def = defByResource(resource)
    if (def) {
      check(`${def.permissionBase}.read`)
      const all = filterRows(rowsOf(def), params, def)
      const sorted = sortRows(all, params)
      const { page, perPage } = pagingParams(params)
      return paginate(sorted, page, perPage)
    }
  }

  /* approvals inbox (documented endpoint POST /approvals/{step_id}/approve|reject) */
  if (method === 'get' && clean === 'approvals/inbox') {
    requireSession()
    const items: BaseDoc[] = []
    for (const def of registry().list()) {
      const approvePerm = `${def.permissionBase}.approve`
      if (!hasPermission((getSession()?.permissions ?? []), approvePerm)) continue
      for (const row of rowsOf(def)) {
        if (row.status === 'PENDING_APPROVAL' || row.status === 'SUBMITTED') {
          ;(row as BaseDoc & { docKey?: string }).docKey = def.key
          items.push(row)
        }
      }
    }
    return { items: items.slice(0, 50), total: items.length }
  }
  if (clean.startsWith('approvals/') && method === 'post') {
    const actionMatch2 = clean.match(/^approvals\/(.+)\/(approve|reject)$/)
    if (actionMatch2) {
      const [, docId, verb] = actionMatch2
      for (const def of registry().list()) {
        const row = rowsOf(def).find((r) => r.id === docId)
        if (row) return handleAction(def, docId, verb, body)
      }
    }
  }

  /* notifications */
  if (method === 'get' && clean === 'notifications') return { items: notifications, unread: notifications.filter((n) => !n.read).length }
  if (method === 'post' && clean === 'notifications/read-all') {
    notifications.forEach((n) => (n.read = true))
    return {}
  }
  if (clean.match(/^notifications\/.+\/read$/) && method === 'post') {
    const id = clean.split('/')[1]
    const n = notifications.find((x) => x.id === id)
    if (n) n.read = true
    return {}
  }

  /* dashboard endpoints */
  if (method === 'get' && clean === 'finance/dashboard') {
    const journals = rowsOf(registry().get('journal')!)
    const arInvoices = rowsOf(registry().get('ar-invoice')!)
    const apBills = rowsOf(registry().get('ap-bill')!)
    const months = monthsBack(6)
    return {
      kpis: {
        cash: 1_284_500_000,
        receivable: amountSum(arInvoices, ['POSTED', 'APPROVED']),
        payable: amountSum(apBills, ['POSTED', 'APPROVED']),
        revenueMtd: amountSum(arInvoices, ['POSTED']),
        draftJournals: journals.filter((r) => r.status === 'DRAFT').length,
        pendingApprovals: journals.filter((r) => r.status === 'SUBMITTED' || r.status === 'PENDING_APPROVAL').length,
      },
      revenueSeries: monthlySeries('ar-invoice', months, ['POSTED']),
      receiptSeries: monthlySeries('receipt', months, ['POSTED', 'APPROVED']),
      paymentSeries: monthlySeries('payment', months, ['POSTED', 'APPROVED']),
      recentJournals: journals.slice(0, 6),
    }
  }
  if (method === 'get' && clean === 'procurement/dashboard') {
    const pos = rowsOf(registry().get('po')!)
    const reqs = rowsOf(registry().get('requisition')!)
    return {
      kpis: {
        openPos: pos.filter((p) => ['APPROVED', 'IN_PROGRESS'].includes(p.status)).length,
        poValue: amountSum(pos, ['APPROVED', 'IN_PROGRESS']),
        pendingReqs: reqs.filter((r) => r.status === 'PENDING_APPROVAL').length,
        vendorCount: master.vendors.length,
      },
      poSeries: monthlySeries('po', monthsBack(6), ['APPROVED', 'IN_PROGRESS', 'COMPLETED']),
      topVendors: Object.entries(groupByCounterparty(rowsOf(registry().get('po')!))).slice(0, 5).map(([name, v]) => ({ name, value: v })),
    }
  }
  if (method === 'get' && clean === 'inventory/dashboard') {
    const stockValue = master.items.reduce((s, it) => s + Object.values(it.stock).reduce((a, b) => a + b, 0) * it.cost, 0)
    return {
      kpis: {
        stockValue,
        itemCount: master.items.length,
        warehouseCount: master.warehouses.length,
        lowStock: master.items.filter((it) => Object.values(it.stock).reduce((a, b) => a + b, 0) < it.reorderPoint).length,
      },
      categoryValues: Object.entries(groupBy(master.items, (it) => it.category)).map(([name, list]) => ({ name, value: list.reduce((s, it) => s + Object.values(it.stock).reduce((a, b) => a + b, 0) * it.cost, 0) })),
      movementSeries: monthsBack(6).map((p) => ({ period: p, value: 120 + Math.round(Number(p.split('-')[1]) * 37) })),
    }
  }
  if (method === 'get' && clean === 'sales/dashboard') {
    const orders = rowsOf(registry().get('sales-order')!)
    const quotes = rowsOf(registry().get('quotation')!)
    return {
      kpis: {
        openOrders: orders.filter((o) => ['APPROVED', 'IN_PROGRESS'].includes(o.status)).length,
        orderValue: amountSum(orders, ['APPROVED', 'IN_PROGRESS', 'COMPLETED']),
        pipelineValue: amountSum(quotes, ['DRAFT', 'PENDING_APPROVAL', 'APPROVED']),
        customerCount: master.customers.length,
      },
      orderSeries: monthlySeries('sales-order', monthsBack(6), ['APPROVED', 'IN_PROGRESS', 'COMPLETED']),
      topCustomers: Object.entries(groupByCounterparty(orders)).slice(0, 5).map(([name, value]) => ({ name, value })),
    }
  }
  if (method === 'get' && clean === 'production/dashboard') {
    const wos = rowsOf(registry().get('work-order')!)
    return {
      kpis: {
        openWos: wos.filter((w) => ['APPROVED', 'IN_PROGRESS'].includes(w.status)).length,
        completedMtd: wos.filter((w) => w.status === 'COMPLETED').length,
        scrapRate: 2.4,
        wipValue: amountSum(wos, ['APPROVED', 'IN_PROGRESS']),
      },
      outputSeries: monthsBack(6).map((p) => ({ period: p, value: 800 + Math.round(Number(p.split('-')[1]) * 61) })),
    }
  }
  if (method === 'get' && clean === 'hcm/dashboard') {
    return {
      kpis: {
        headcount: master.employees.length,
        active: master.employees.filter((e) => e.status === 'active').length,
        onLeave: master.employees.filter((e) => e.status === 'on_leave').length,
        payrollMtd: master.employees.reduce((s, e) => s + e.baseSalary, 0) * 1.21,
      },
      headcountByDept: Object.entries(groupBy(master.employees, (e) => e.department)).map(([name, list]) => ({ name, value: list.length })),
    }
  }
  if (method === 'get' && clean === 'project/dashboard') {
    return {
      kpis: {
        activeProjects: master.projects.filter((p) => p.status === 'IN_PROGRESS').length,
        contractValue: master.projects.reduce((s, p) => s + p.contractValue, 0),
        avgProgress: Math.round(master.projects.reduce((s, p) => s + p.progress, 0) / master.projects.length),
        avgMargin: Math.round(master.projects.reduce((s, p) => s + p.margin, 0) / master.projects.length * 10) / 10,
      },
      projects: master.projects,
    }
  }
  if (method === 'get' && clean === 'bi/dashboard') {
    return {
      kpis: {
        revenueYtd: 18_420_000_000,
        grossMargin: 27.4,
        dso: 41,
        fillRate: 96.3,
        headcount: master.employees.length,
        activeProjects: master.projects.length,
      },
      revenueSeries: monthlySeries('ar-invoice', monthsBack(12), ['POSTED']),
    }
  }

  /* ── BI natural-language query (Wisdom Engine NLQ, demo intents) ────── */
  if (method === 'post' && clean === 'bi/ask') {
    check('bi.analytics.read')
    const question = String(body.question ?? '').trim()
    if (!question) {
      throw new ApiError({ status: 422, code: 'AVG-BI-0100', title: 'Pertanyaan kosong', detail: 'Tulis pertanyaan data terlebih dahulu.' })
    }
    const nl = question.toLowerCase()
    const idr = (n: number) => n
    const col = (key: string, idLabel: string, type: string): ColumnDef => ({ key, label: { id: idLabel, en: idLabel }, type: type as ColumnDef['type'] })

    /* whole-word keyword match — avoids false hits like 'terbesar' containing 'ar' */
    const has = (...kws: string[]) =>
      kws.some((k) => new RegExp(`(^|[^a-z])${k.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)}($|[^a-z])`).test(nl))

    if (has('piutang', 'receivable', 'ar', 'aging')) {
      const rows = rowsOf(registry().get('ar-invoice')!).filter((r) => ['POSTED', 'APPROVED'].includes(r.status))
      const byCust = groupByCounterparty(rows)
      const data = Object.entries(byCust).map(([name, value], i) => ({ customer: name, invoiceValue: idr(value), invoices: rows.filter((r) => r.counterparty?.name === name).length, avgDays: 12 + ((i * 7) % 30) })).sort((a, b) => b.invoiceValue - a.invoiceValue)
      return {
        question, took: 0.42 + Math.random() * 0.5,
        headline: 'Piutang usaha per pelanggan (faktur POSTED/APPROVED)',
        sql: 'SELECT partner_name, SUM(amount) FROM ar_invoices WHERE status IN (\'POSTED\',\'APPROVED\') GROUP BY partner_name ORDER BY 2 DESC',
        columns: [col('customer', 'Pelanggan', 'text'), col('invoiceValue', 'Nilai Piutang', 'money'), col('invoices', 'Faktur', 'number'), col('avgDays', 'Umur Rata-rata (hari)', 'number')],
        rows: data,
        chart: { kind: 'bar', labels: data.map((d) => d.customer), data: data.map((d) => d.invoiceValue), dataLabel: 'Piutang (Rp)' },
        narrative: `Total piutang terbuka ${formatIDR(data.reduce((s, d) => s + d.invoiceValue, 0))}. Umur rata-rata tertimbang berada di kisaran DSO 41 hari; Wisdom Engine menandai pelanggan dengan umur > 30 hari untuk penagihan prioritas.`,
      }
    }
    if (has('utang', 'payable', 'ap', 'pemasok terbesar', 'vendor')) {
      const rows = rowsOf(registry().get('ap-bill')!).filter((r) => ['POSTED', 'APPROVED'].includes(r.status))
      const byVendor = groupByCounterparty(rows)
      const data = Object.entries(byVendor).map(([name, value]) => ({ vendor: name, billValue: idr(value), bills: rows.filter((r) => r.counterparty?.name === name).length })).sort((a, b) => b.billValue - a.billValue)
      return {
        question, took: 0.38 + Math.random() * 0.4,
        headline: 'Utang usaha per pemasok (tagihan POSTED/APPROVED)',
        sql: 'SELECT partner_name, SUM(amount) FROM ap_bills WHERE status IN (\'POSTED\',\'APPROVED\') GROUP BY partner_name ORDER BY 2 DESC',
        columns: [col('vendor', 'Pemasok', 'text'), col('billValue', 'Nilai Tagihan', 'money'), col('bills', 'Tagihan', 'number')],
        rows: data,
        chart: { kind: 'bar', labels: data.map((d) => d.vendor), data: data.map((d) => d.billValue), dataLabel: 'Utang (Rp)' },
        narrative: `Total utang terbuka ${formatIDR(data.reduce((s, d) => s + d.billValue, 0))}. Jadwalkan pembayaran sesuai termin Net 15/30/45; cek halaman Matching 3-Arah sebelum rilis pembayaran.`,
      }
    }
    if (has('penjualan', 'revenue', 'pendapatan', 'omzet', 'sales bulan', 'tren')) {
      const series = monthlySeries('ar-invoice', monthsBack(12), ['POSTED'])
      return {
        question, took: 0.51 + Math.random() * 0.3,
        headline: 'Pendapatan 12 bulan terakhir (faktur terpost)',
        sql: 'SELECT to_char(doc_date, \'YYYY-MM\') AS bulan, SUM(amount) FROM ar_invoices WHERE status = \'POSTED\' GROUP BY 1 ORDER BY 1',
        columns: [col('period', 'Bulan', 'period'), col('value', 'Pendapatan', 'money')],
        rows: series.map((s) => ({ period: s.period, value: idr(s.value) })),
        chart: { kind: 'line', labels: series.map((s) => s.period), data: series.map((s) => s.value), dataLabel: 'Pendapatan (Rp)' },
        narrative: `Pendapatan 12 bulan bergerak dengan pola musiman ringan; momentum 3 bulan terakhir positif. Rincian per pelanggan tersedia pada dasbor Penjualan.`,
      }
    }
    if (has('pembelian', 'pengadaan', 'purchase', 'po')) {
      const series = monthlySeries('po', monthsBack(12), ['APPROVED', 'IN_PROGRESS', 'COMPLETED'])
      return {
        question, took: 0.47 + Math.random() * 0.4,
        headline: 'Nilai Purchase Order 12 bulan (APPROVED/IN_PROGRESS/COMPLETED)',
        sql: 'SELECT to_char(doc_date, \'YYYY-MM\') AS bulan, SUM(amount) FROM purchase_orders WHERE status IN (\'APPROVED\',\'IN_PROGRESS\',\'COMPLETED\') GROUP BY 1 ORDER BY 1',
        columns: [col('period', 'Bulan', 'period'), col('value', 'Nilai PO', 'money')],
        rows: series.map((s) => ({ period: s.period, value: idr(s.value) })),
        chart: { kind: 'line', labels: series.map((s) => s.period), data: series.map((s) => s.value), dataLabel: 'Nilai PO (Rp)' },
        narrative: 'Nilai pembelian bulanan mengikuti siklus restock; evaluasi konsolidasi vendor untuk diskon volume.',
      }
    }
    if (has('gudang', 'warehouse', 'okupansi')) {
      const data = master.warehouses.map((w) => {
        const value = master.items.reduce((s, it) => s + (it.stock[w.id] ?? 0) * it.cost, 0)
        const skus = master.items.filter((it) => (it.stock[w.id] ?? 0) > 0).length
        return { warehouse: w.name, city: w.city, bins: w.bins, skus, value }
      }).sort((a, b) => b.value - a.value)
      return {
        question, took: 0.36 + Math.random() * 0.3,
        headline: 'Nilai stok per gudang',
        sql: 'SELECT w.name, SUM(qty * std_cost) FROM stock_on_hand s JOIN warehouses w ON w.id = s.warehouse_id GROUP BY 1 ORDER BY 2 DESC',
        columns: [col('warehouse', 'Gudang', 'text'), col('city', 'Kota', 'text'), col('bins', 'Bin', 'number'), col('skus', 'SKU', 'number'), col('value', 'Nilai Stok', 'money')],
        rows: data,
        chart: { kind: 'bar', labels: data.map((d) => d.warehouse), data: data.map((d) => d.value), dataLabel: 'Nilai stok (Rp)' },
        narrative: 'Distribusi nilai stok lintas situs; peta 3D gudang menampilkan okupansi bin per lokasi.',
      }
    }

    if (has('stok', 'persediaan', 'inventory', 'nilai barang')) {
      const data = master.items
        .map((it) => ({ item: it.name, category: it.category, qty: Object.values(it.stock).reduce((a, b) => a + b, 0), value: Object.values(it.stock).reduce((a, b) => a + b, 0) * it.cost }))
        .filter((r) => r.qty > 0)
        .sort((a, b) => b.value - a.value)
        .slice(0, 10)
      return {
        question, took: 0.35 + Math.random() * 0.3,
        headline: 'Top 10 item bernilai stok terbesar',
        sql: 'SELECT item_name, SUM(qty) * std_cost AS value FROM stock_on_hand GROUP BY item_name ORDER BY value DESC LIMIT 10',
        columns: [col('item', 'Item', 'text'), col('category', 'Kategori', 'text'), col('qty', 'Qty', 'number'), col('value', 'Nilai Stok', 'money')],
        rows: data,
        chart: { kind: 'bar', labels: data.map((d) => d.item), data: data.map((d) => d.value), dataLabel: 'Nilai stok (Rp)' },
        narrative: `Nilai persediaan terkonsentrasi pada ${data[0]?.item ?? '—'} — pertimbangkan reviu titik pemesanan ulang dan valuasi FIFO/WAC pada halaman Valuasi.`,
      }
    }
    if (has('karyawan', 'employee', 'headcount', 'sdm', 'payroll')) {
      const byDept = groupBy(master.employees, (e) => e.department)
      const data = Object.entries(byDept).map(([dept, list]) => ({ dept, headcount: list.length, payroll: list.reduce((s, e) => s + e.baseSalary, 0) })).sort((a, b) => b.payroll - a.payroll)
      return {
        question, took: 0.4 + Math.random() * 0.3,
        headline: 'Jumlah & beban payroll per departemen',
        sql: 'SELECT department, COUNT(*) AS headcount, SUM(base_salary) FROM employees GROUP BY department ORDER BY 3 DESC',
        columns: [col('dept', 'Departemen', 'text'), col('headcount', 'Karyawan', 'number'), col('payroll', 'Gaji Pokok/Bulan', 'money')],
        rows: data,
        chart: { kind: 'bar', labels: data.map((d) => d.dept), data: data.map((d) => d.payroll), dataLabel: 'Payroll (Rp)' },
        narrative: `Total ${master.employees.length} karyawan; beban gaji pokok ${formatIDR(data.reduce((s, d) => s + d.payroll, 0))}/bulan sebelum tunjangan BPJS/THR. PPh 21 TER dihitung backend saat payroll run.`,
      }
    }
    if (has('proyek', 'project', 'margin proyek')) {
      const data = master.projects.map((p) => ({ code: p.code, name: p.name, contract: p.contractValue, progress: p.progress, margin: p.margin, status: p.status }))
      return {
        question, took: 0.44 + Math.random() * 0.3,
        headline: 'Daftar proyek — nilai kontrak, progres, margin',
        sql: 'SELECT code, name, contract_value, progress_pct, margin_pct FROM projects ORDER BY contract_value DESC',
        columns: [col('code', 'Kode', 'text'), col('name', 'Proyek', 'text'), col('contract', 'Nilai Kontrak', 'money'), col('progress', 'Progres', 'percent'), col('margin', 'Margin', 'percent')],
        rows: data,
        chart: { kind: 'bar', labels: data.map((d) => d.name), data: data.map((d) => d.contract), dataLabel: 'Kontrak (Rp)' },
        narrative: 'Margin proyek beragam; pemantauan WBS & penagihan progres pada modul Proyek mengendalikan Recognisi pendapatan (PoC).',
      }
    }
    /* fallback: company snapshot */
    const ar = rowsOf(registry().get('ar-invoice')!)
    const ap = rowsOf(registry().get('ap-bill')!)
    return {
      question, took: 0.5 + Math.random() * 0.4,
      headline: 'Ringkasan KPI perusahaan (pertanyaan tidak dikenali — tampilkan snapshot)',
      sql: '-- NLQ fallback: intent tidak cocok; Wisdom Engine mengembalikan ringkasan KPI',
      columns: [col('metric', 'Metrik', 'text'), col('value', 'Nilai', 'text')],
      rows: [
        { metric: 'Piutang terbuka', value: formatIDR(amountSum(ar, ['POSTED', 'APPROVED'])) },
        { metric: 'Utang terbuka', value: formatIDR(amountSum(ap, ['POSTED', 'APPROVED'])) },
        { metric: 'Nilai persediaan', value: formatIDR(master.items.reduce((s, it) => s + Object.values(it.stock).reduce((a, b) => a + b, 0) * it.cost, 0)) },
        { metric: 'Karyawan aktif', value: String(master.employees.filter((e) => e.status === 'active').length) },
        { metric: 'Proyek berjalan', value: String(master.projects.filter((p) => p.status === 'IN_PROGRESS').length) },
      ],
      chart: undefined,
      narrative: 'Coba kata kunci seperti: piutang, utang, penjualan, pembelian, stok, karyawan, proyek, gudang, top pelanggan, top pemasok.',
    }
  }

  /* Module master data — production / project / hcm / sales / BI */
  if (method === 'get' && clean === 'production/boms') {
    check('production.bom.read')
    return [
      { id: 'BOM-1', code: 'BOM-FG-1001', product: 'Minyak Goreng Sania 1L', version: 3, status: 'APPROVED', effectiveFrom: '2026-07-01',
        lines: [
          { itemCode: 'RM-3001', itemName: 'Pelat Baja SPCC 1.2mm', qty: 2, uom: 'LBR', scrapPct: 0.02, cost: 88_000 },
          { itemCode: 'CG-5001', itemName: 'Kardus Duplex 60x40x35', qty: 1, uom: 'PCS', scrapPct: 0.01, cost: 3_200 },
          { itemCode: 'RM-3005', itemName: 'Lem Fluksi Solder', qty: 1, uom: 'LTR', scrapPct: 0.05, cost: 96_000 },
        ],
        routing: [{ seq: 1, workCenter: 'WC-CUT', setupMin: 20, runMinPerUnit: 0.8 }, { seq: 2, workCenter: 'WC-ASM', setupMin: 15, runMinPerUnit: 1.2 }, { seq: 3, workCenter: 'WC-PKG', setupMin: 10, runMinPerUnit: 0.5 }] },
      { id: 'BOM-2', code: 'BOM-FG-1003', product: 'Tepung Terigu Segitiga Biru 25kg', version: 2, status: 'APPROVED', effectiveFrom: '2026-05-01',
        lines: [
          { itemCode: 'CG-5002', itemName: 'Stretch Film 500mm', qty: 1, uom: 'ROLL', scrapPct: 0.03, cost: 42_000 },
          { itemCode: 'CG-5001', itemName: 'Kardus Duplex 60x40x35', qty: 1, uom: 'PCS', scrapPct: 0.01, cost: 3_200 },
        ],
        routing: [{ seq: 1, workCenter: 'WC-ASM', setupMin: 12, runMinPerUnit: 0.6 }, { seq: 2, workCenter: 'WC-PKG', setupMin: 8, runMinPerUnit: 0.4 }] },
      { id: 'BOM-3', code: 'BOM-RM-3001', product: 'Pelat Baja SPCC — Cutting', version: 1, status: 'APPROVED', effectiveFrom: '2026-02-01',
        lines: [
          { itemCode: 'RM-3002', itemName: 'Baja Kanal C 100x50', qty: 6, uom: 'BTG', scrapPct: 0.04, cost: 415_000 },
          { itemCode: 'SP-4001', itemName: 'Bearing SKF 6204', qty: 4, uom: 'PCS', scrapPct: 0, cost: 42_000 },
        ],
        routing: [{ seq: 1, workCenter: 'WC-CUT', setupMin: 30, runMinPerUnit: 2.4 }, { seq: 2, workCenter: 'WC-WLD', setupMin: 25, runMinPerUnit: 3.1 }] },
      { id: 'BOM-4', code: 'BOM-FG-1001', product: 'Minyak Goreng Sania 1L', version: 2, status: 'RETIRED', effectiveFrom: '2026-01-01',
        lines: [
          { itemCode: 'CG-5001', itemName: 'Kardus Duplex 60x40x35', qty: 1, uom: 'PCS', scrapPct: 0.02, cost: 3_200 },
        ],
        routing: [{ seq: 1, workCenter: 'WC-PKG', setupMin: 10, runMinPerUnit: 0.5 }] },
    ]
  }
  if (method === 'get' && clean === 'production/work-centers') {
    check('production.work_center.read')
    return [
      { id: 'WC-CUT', code: 'CUT', name: 'Cutting Line', process: 'Potong', capacityPerDay: 2400, utilization: 88, queue: 3, ratePerHour: 425_000, status: 'ACTIVE' },
      { id: 'WC-WLD', code: 'WLD', name: 'Welding Cell', process: 'Las', capacityPerDay: 1600, utilization: 93, queue: 5, ratePerHour: 510_000, status: 'ACTIVE' },
      { id: 'WC-ASM', code: 'ASM', name: 'Assembly Line', process: 'Perakitan', capacityPerDay: 3200, utilization: 76, queue: 2, ratePerHour: 380_000, status: 'ACTIVE' },
      { id: 'WC-PLT', code: 'PLT', name: 'Plating Bath', process: 'Plating', capacityPerDay: 900, utilization: 41, queue: 0, ratePerHour: 620_000, status: 'MAINTENANCE' },
      { id: 'WC-PKG', code: 'PKG', name: 'Packing Station', process: 'Packing', capacityPerDay: 4800, utilization: 64, queue: 1, ratePerHour: 210_000, status: 'ACTIVE' },
    ]
  }
  if (method === 'get' && clean === 'project/projects') {
    check('project.project.read')
    return master.projects.map((p) => ({
      ...p,
      wbs: [
        { code: '1', name: 'Persiapan & Perizinan', budget: Math.round(p.contractValue * 0.08), spent: Math.round(p.contractValue * 0.07), progress: Math.min(100, p.progress + 20) },
        { code: '1.1', name: 'Survei & Desain', budget: Math.round(p.contractValue * 0.04), spent: Math.round(p.contractValue * 0.035), progress: Math.min(100, p.progress + 30) },
        { code: '2', name: 'Pekerjaan Utama', budget: Math.round(p.contractValue * 0.62), spent: Math.round(p.contractValue * 0.48), progress: p.progress },
        { code: '2.1', name: 'Struktur / Pondasi', budget: Math.round(p.contractValue * 0.34), spent: Math.round(p.contractValue * 0.27), progress: Math.min(100, p.progress + 8) },
        { code: '3', name: 'Finishing & Serah Terima', budget: Math.round(p.contractValue * 0.22), spent: Math.round(p.contractValue * 0.09), progress: Math.max(0, p.progress - 25) },
      ],
    }))
  }
  if (method === 'get' && clean === 'hcm/attendance') {
    check('hcm.attendance.read')
    const out: Record<string, unknown>[] = []
    const shifts: ('PAGI' | 'SIANG' | 'MALAM')[] = ['PAGI', 'PAGI', 'PAGI', 'SIANG', 'MALAM']
    master.employees.forEach((e, i) => {
      const late = [2, 9, 17].includes(i)
      const absent = i === 17
      out.push({
        id: `ATT-${i + 1}`, employee: e.name, date: pastDate(0).slice(0, 10), shift: shifts[i % shifts.length],
        checkIn: absent ? '—' : late ? '08:2' + (i % 9) : '07:4' + (i % 9),
        checkOut: absent ? '—' : '17:0' + (i % 9),
        lateMin: late ? 20 + i : 0, overtimeMin: [1, 5, 11, 20].includes(i) ? 90 + i * 6 : 0,
        status: absent ? 'ALPA' : e.status === 'on_leave' ? 'CUTI' : late ? 'TERLAMBAT' : 'HADIR',
      })
    })
    return out
  }
  if (method === 'get' && clean === 'sales/leads') {
    check('sales.lead.read')
    return [
      { id: 'LD-1', name: 'Iwan Setiawan', company: 'PT Nirwana Foods', source: 'Pameran SIAL 2026', stage: 'NEW', owner: 'Tono Prakoso', value: 180_000_000, note: 'Butuh distributor tepung' },
      { id: 'LD-2', name: 'Rina Halim', company: 'CV Bumi Pangan', source: 'Website', stage: 'CONTACTED', owner: 'Citra Maharani', value: 95_000_000, note: 'Follow-up minggu depan' },
      { id: 'LD-3', name: 'Bagus Wicaksono', company: 'PT Ritel Bersama', source: 'Referral pelanggan', stage: 'QUALIFIED', owner: 'Tono Prakoso', value: 420_000_000, note: 'Siap konversi; minta penawaran CPQ' },
      { id: 'LD-4', name: 'Sari Dewi', company: 'PT Mega Mart Timur', source: 'Cold call', stage: 'CONTACTED', owner: 'Indah Permata', value: 260_000_000, note: 'Evaluasi vendor saat ini' },
      { id: 'LD-5', name: 'Hendra Kusuma', company: 'PT Logistik Andalan', source: 'LinkedIn', stage: 'NEW', owner: 'Citra Maharani', value: 60_000_000, note: 'Jasa pengangkutan' },
      { id: 'LD-6', name: 'Maya Puspita', company: 'CV Sinar Abadi', source: 'Pameran', stage: 'CONVERTED', owner: 'Tono Prakoso', value: 310_000_000, note: 'Sudah jadi pelanggan' },
    ]
  }
  if (method === 'get' && clean === 'sales/opportunities') {
    check('sales.opportunity.read')
    return [
      { id: 'OP-1', name: 'Suplai tepung tahunan — PT Ritel Bersama', customer: 'PT Ritel Bersama', stage: 'NEGOTIATION', value: 860_000_000, probability: 65, closeDate: '2027-01-31', owner: 'Tono Prakoso' },
      { id: 'OP-2', name: 'Ekspansi gudang — PT Mega Mart Timur', customer: 'PT Mega Mart Timur', stage: 'PROPOSAL', value: 420_000_000, probability: 40, closeDate: '2027-02-28', owner: 'Citra Maharani' },
      { id: 'OP-3', name: 'Kontrak jasa pengangkutan', customer: 'CV Sinar Abadi', stage: 'PROSPECT', value: 210_000_000, probability: 20, closeDate: '2027-03-31', owner: 'Indah Permata' },
      { id: 'OP-4', name: 'Program loyalitas FMCG', customer: 'PT Nirwana Foods', stage: 'NEGOTIATION', value: 640_000_000, probability: 55, closeDate: '2027-01-15', owner: 'Tono Prakoso' },
      { id: 'OP-5', name: 'Penggantian vendor elektronik', customer: 'PT Digital Kreatif', stage: 'WON', value: 528_000_000, probability: 100, closeDate: '2026-11-30', owner: 'Maya Anggraini' },
      { id: 'OP-6', name: 'Tender kemasan tahunan', customer: 'CV Berkah Abadi', stage: 'LOST', value: 300_000_000, probability: 0, closeDate: '2026-10-31', owner: 'Citra Maharani' },
    ]
  }
  if (method === 'get' && clean === 'sales/activities') {
    check('sales.activity.read')
    return [
      { id: 'AC-1', type: 'CALL', subject: 'Follow-up penawaran CPQ', relatedTo: 'OP-1', due: pastDate(-1).slice(0, 10), done: false, owner: 'Tono Prakoso' },
      { id: 'AC-2', type: 'MEETING', subject: 'Presentasi program loyalitas', relatedTo: 'OP-4', due: pastDate(-3).slice(0, 10), done: false, owner: 'Maya Anggraini' },
      { id: 'AC-3', type: 'EMAIL', subject: 'Kirim sampel produk', relatedTo: 'OP-2', due: pastDate(1).slice(0, 10), done: true, owner: 'Citra Maharani' },
      { id: 'AC-4', type: 'TASK', subject: 'Siapkan dokumen tender', relatedTo: 'OP-3', due: pastDate(-6).slice(0, 10), done: false, owner: 'Indah Permata' },
      { id: 'AC-5', type: 'CALL', subject: 'Survey kepuasan pelanggan', relatedTo: 'OP-5', due: pastDate(2).slice(0, 10), done: true, owner: 'Tono Prakoso' },
    ]
  }
  if (clean.match(/^sales\/leads\/.+\/convert$/) && method === 'post') {
    check('sales.lead.convert')
    return { ok: true, note: 'Lead dikonversi: peluang dibuat dan stage diperbarui.' }
  }
  if (method === 'get' && clean === 'sales/commissions') {
    check('sales.commission.read')
    const reps = ['Tono Prakoso', 'Citra Maharani', 'Indah Permata', 'Maya Anggraini']
    const periods = monthsBack(3)
    const out: Record<string, unknown>[] = []
    let n = 1
    for (const p of periods) {
      for (const rep of reps) {
        const basis = 180_000_000 + Math.round(Number(p.split('-')[1]) * 21_000_000)
        const rate = 0.015 + (reps.indexOf(rep) % 3) * 0.005
        out.push({ id: `COM-${n}`, period: p, salesRep: rep, basis, rate, amount: Math.round(basis * rate), status: n % 4 === 0 ? 'APPROVED' : n % 4 === 1 ? 'DRAFT' : 'PAID' })
        n++
      }
    }
    return out
  }
  if (method === 'get' && clean === 'bi/kpis') {
    check('bi.kpi.read')
    return [
      { id: 'KPI-1', name: 'Pendapatan YTD', dimension: 'KEUANGAN', unit: 'IDR', target: 20_000_000_000, actual: 18_420_000_000, cadence: 'TAHUNAN', owner: 'Hendra Wibowo' },
      { id: 'KPI-2', name: 'Margin Kotor', dimension: 'KEUANGAN', unit: '%', target: 30, actual: 27.4, cadence: 'BULANAN', owner: 'Hendra Wibowo' },
      { id: 'KPI-3', name: 'DSO', dimension: 'KEUANGAN', unit: 'hari', target: 35, actual: 41, cadence: 'BULANAN', owner: 'Dewi Lestari' },
      { id: 'KPI-4', name: 'Fill Rate Order', dimension: 'OPERASIONAL', unit: '%', target: 98, actual: 96.3, cadence: 'BULANAN', owner: 'Rudi Hartono' },
      { id: 'KPI-5', name: 'Akurasi Stok Opname', dimension: 'OPERASIONAL', unit: '%', target: 99.5, actual: 98.9, cadence: 'TRIMESTRAL', owner: 'Rudi Hartono' },
      { id: 'KPI-6', name: 'Scrap Rate Produksi', dimension: 'OPERASIONAL', unit: '%', target: 1.5, actual: 2.4, cadence: 'BULANAN', owner: 'Yusuf Ramadhan' },
      { id: 'KPI-7', name: 'Pertumbuhan Pelanggan Baru', dimension: 'PENJUALAN', unit: 'pelanggan', target: 12, actual: 9, cadence: 'TRIMESTRAL', owner: 'Maya Anggraini' },
      { id: 'KPI-8', name: 'Retensi Pelanggan', dimension: 'PENJUALAN', unit: '%', target: 92, actual: 94.1, cadence: 'TAHUNAN', owner: 'Maya Anggraini' },
      { id: 'KPI-9', name: 'Turnover Karyawan', dimension: 'SDM', unit: '%', target: 8, actual: 6.2, cadence: 'TAHUNAN', owner: 'Siti Rahmawati' },
      { id: 'KPI-10', name: 'Karyawan Terevaluasi P3K', dimension: 'SDM', unit: '%', target: 100, actual: 87, cadence: 'TAHUNAN', owner: 'Siti Rahmawati' },
    ]
  }

  /* AI endpoints */
  if (method === 'get' && clean === 'ai/insights') {
    check('ai.insight.read')
    return {
      items: [
        { id: 'AI-1', kind: 'anomaly', severity: 'high', title: { id: 'Harga PO-202612-0006 di atas rata-rata', en: 'PO-202612-0006 price above average' } as L, detail: { id: 'Harga unit 18% di atas rata-rata 90 hari untuk vendor PT Baja Utama pada item Pelat Baja SPCC.', en: 'Unit price is 18% above the 90-day average for PT Baja Utama on SPCC plate.' } as L, at: pastDate(0) },
        { id: 'AI-2', kind: 'forecast', severity: 'info', title: { id: 'Prakiraan permintaan Minyak Goreng Naik Lebaran', en: 'Forecast: cooking oil demand to rise before Eid' } as L, detail: { id: 'Berdasarkan pola 3 tahun terakhir, permintaan naik 42% pada 6 minggu menjelang Lebaran. Saran: tambah stok WH-JKT 2.500 pcs.', en: 'Based on 3-year patterns, demand rises 42% in the 6 weeks before Eid. Suggestion: add 2,500 pcs at WH-JKT.' } as L, at: pastDate(1) },
        { id: 'AI-3', kind: 'anomaly', severity: 'medium', title: { id: 'Piutang CV Grosir Pusat melewati batas 90 hari', en: 'CV Grosir Pusat receivable past 90 days' } as L, detail: { id: 'Piutang Rp 38.250.000 berumur 96 hari — melewati kebijakan dunning H+60. Saran: tahan pengiriman baru.', en: 'Rp 38,250,000 aged 96 days — beyond the H+60 dunning policy. Suggestion: hold new shipments.' } as L, at: pastDate(2) },
        { id: 'AI-4', kind: 'recommendation', severity: 'info', title: { id: 'Optimasi pembayaran diskon', en: 'Payment discount optimization' } as L, detail: { id: '3 tagihan PT Kimia Prima menawarkan diskon 2% bila dibayar < 10 hari — potensi penghematan Rp 1.9jt.', en: '3 PT Kimia Prima bills offer a 2% early-payment discount — potential savings of Rp 1.9M.' } as L, at: pastDate(3) },
      ],
    }
  }
  if (method === 'post' && clean === 'ai/assistant/chat') {
    check('ai.assistant.use')
    const message = String(body.message ?? '')
    await delay(700 + Math.random() * 900)
    return {
      reply: `Terima kasih atas pertanyaannya. Berdasarkan data demo saat ini: ${message.length > 0 ? `“${message.slice(0, 120)}”` : ''} — ringkasan saya: piutang berjalan Rp 1,2 miliar dengan DSO 41 hari; 2 faktur menunggu persetujuan; saldo kas Rp 1,28 miliar. Saya hanya dapat membaca data sesuai izin Anda dan tidak dapat memposting jurnal (kebijakan human-in-the-loop Averro).`,
      mode: 'mock',
      tokens: { input: 210, output: 96 },
    }
  }
  if (method === 'get' && clean === 'ai/usage') {
    check('ai.usage.read')
    return {
      series: monthsBack(6).map((p) => ({ period: p, tokens: 420_000 + Math.round(Number(p.split('-')[1]) * 38_000), cost: 2_100_000 + Math.round(Number(p.split('-')[1]) * 190_000) })),
      totals: { tokens: 3_820_000, cost: 19_400_000, requests: 1_284 },
    }
  }
  if (method === 'get' && clean === 'ai/admin/providers') {
    check('ai.provider.read')
    return extraStores.get('ai-providers') ?? [
      { id: 'PRV-1', name: 'OpenAI', baseUrl: 'https://api.openai.com/v1', apiKeyMasked: 'sk-••••••••••••••••7f2a', defaultModel: 'gpt-4.1', models: ['gpt-4.1', 'gpt-4.1-mini', 'text-embedding-3-large'], status: 'healthy', latencyMs: 640, enabled: true },
      { id: 'PRV-2', name: 'Anthropic', baseUrl: 'https://api.anthropic.com', apiKeyMasked: 'sk-ant-••••••••••••31be', defaultModel: 'claude-sonnet-4', models: ['claude-sonnet-4', 'claude-haiku-3.5'], status: 'healthy', latencyMs: 810, enabled: true },
      { id: 'PRV-3', name: 'Lokal (Ollama)', baseUrl: 'http://llm.internal:11434', apiKeyMasked: null, defaultModel: 'llama3.1-70b', models: ['llama3.1-70b'], status: 'degraded', latencyMs: 2_140, enabled: false },
    ]
  }
  if (method === 'post' && clean === 'ai/admin/providers') {
    check('ai.provider.create')
    const list = extraStores.get('ai-providers') ?? []
    const created = {
      id: `PRV-${list.length + 2}`,
      name: String(body.name ?? 'Provider Baru'),
      baseUrl: String(body.baseUrl ?? ''),
      apiKeyMasked: String(body.apiKey ?? '').slice(0, 5) + '••••••••••••' + String(body.apiKey ?? '').slice(-4),
      apiKeyOnce: body.apiKey ? String(body.apiKey) : undefined,
      defaultModel: String(body.defaultModel ?? ''),
      models: (body.models as string[]) ?? [],
      status: 'unverified', enabled: false,
    }
    list.push(created)
    extraStores.set('ai-providers', list)
    return created
  }

  /* pencarian global lintas modul */
  if (method === 'get' && clean === 'search') {
    const q = String(params.q ?? '').toLowerCase()
    if (!q) return { items: [] }
    const results: { kind: L; label: string; sub: string; to: string }[] = []
    for (const def of registry().list()) {
      for (const row of rowsOf(def)) {
        if (row.docNumber.toLowerCase().includes(q) || row.counterparty?.name?.toLowerCase().includes(q)) {
          results.push({ kind: def.title, label: row.docNumber, sub: `${row.counterparty?.name ?? ''} ${row.status}`, to: `/${def.routePath}/${row.id}` })
          if (results.length > 40) break
        }
      }
    }
    for (const it of master.items) {
      if (it.name.toLowerCase().includes(q) || it.code.toLowerCase().includes(q)) {
        results.push({ kind: { id: 'Item', en: 'Item' }, label: it.name, sub: it.code, to: '/inventory/items' })
      }
    }
    for (const p of [...master.customers, ...master.vendors]) {
      if (p.name.toLowerCase().includes(q)) {
        results.push({ kind: { id: p.type === 'customer' ? 'Pelanggan' : 'Pemasok', en: p.type === 'customer' ? 'Customer' : 'Vendor' }, label: p.name, sub: p.city, to: p.type === 'customer' ? '/sales/customers' : '/procurement/vendors' })
      }
    }
    return { items: results.slice(0, 30) }
  }

  throw new ApiError({ status: 404, code: 'AVG-SYS-0404', title: 'Endpoint tidak ditemukan', detail: `${method.toUpperCase()} /${clean} belum tersedia pada adapter mock (tercatat pada API gap register).` })
}

function groupBy<T>(rows: T[], key: (t: T) => string): Record<string, T[]> {
  return rows.reduce<Record<string, T[]>>((acc, r) => {
    const k = key(r)
    ;(acc[k] = acc[k] ?? []).push(r)
    return acc
  }, {})
}

function groupByCounterparty(rows: BaseDoc[]): Record<string, number> {
  return rows.reduce<Record<string, number>>((acc, r) => {
    const k = r.counterparty?.name ?? 'Lainnya'
    acc[k] = (acc[k] ?? 0) + (Number(r.amount) || 0)
    return acc
  }, {})
}

export const mockAdapter: ApiAdapter = {
  get: <T>(path: string, opts?: RequestOptions) => route('get', path, opts ?? {}) as Promise<T>,
  post: <T>(path: string, opts?: RequestOptions) => route('post', path, opts ?? {}) as Promise<T>,
  patch: <T>(path: string, opts?: RequestOptions) => route('patch', path, opts ?? {}) as Promise<T>,
  put: <T>(path: string, opts?: RequestOptions) => route('put', path, opts ?? {}) as Promise<T>,
  delete: <T>(path: string, opts?: RequestOptions) => route('delete', path, opts ?? {}) as Promise<T>,
}
