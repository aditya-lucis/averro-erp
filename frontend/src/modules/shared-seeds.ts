/** Shared mock seed helpers for module document configs. */
import type { BaseDoc, ApprovalStep, SeedContext } from '@/types'
import { STATUS_LABELS } from '@/constants/statuses'

/** Deterministic status picker weighted like a real ERP month. */
export function pickStatus(ctx: SeedContext, weights: [string, number][]): string {
  return ctx.weighted(weights.map(([s, w]) => [s, w]) as [string, number][])
}

/** Random date within the last `days` window (ISO date only). */
export function dateWithin(ctx: SeedContext, days = 75): string {
  const d = new Date()
  d.setDate(d.getDate() - Math.floor(ctx.rng() * days))
  return d.toISOString().slice(0, 10)
}

export function isoAt(daysAgo: number, hour = 9): string {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  d.setHours(hour, 15, 0, 0)
  return d.toISOString()
}

/** Document numbering: PFX-YYYYMM-NNNN per (prefix, month). */
export function docNumber(prefix: string, date: string, seq: number): string {
  const month = date.slice(0, 7).replace('-', '')
  return `${prefix}-${month}-${String(seq).padStart(4, '0')}`
}

/** Base document factory shared by all seeds. */
export function makeDoc(
  ctx: SeedContext,
  opts: {
    id: string
    docNumber: string
    docDate: string
    status: string
    companyId: string
    amount: number
    description?: string
    counterparty?: BaseDoc['counterparty']
    lines?: Record<string, unknown>[]
    createdBy: string
    extra?: Record<string, unknown>
    dims?: Record<string, string>
    warehouseId?: string
    dueDate?: string
  },
): BaseDoc {
  const nowIso = new Date().toISOString()
  const trail: ApprovalStep[] = []
  const needsApproval = !['DRAFT', 'REJECTED', 'CANCELLED'].includes(opts.status)
  if (needsApproval) {
    const step1: ApprovalStep = {
      step: 1,
      roleName: { id: 'Manajer Langsung', en: 'Direct Manager' },
      approver: 'Maya Anggraini',
      status: ['PENDING_APPROVAL', 'SUBMITTED'].includes(opts.status) ? 'current' : 'approved',
      at: ['PENDING_APPROVAL', 'SUBMITTED'].includes(opts.status) ? undefined : isoAt(4),
    }
    trail.push(step1)
    const step2: ApprovalStep = {
      step: 2,
      roleName: { id: 'Manajer Keuangan', en: 'Finance Manager' },
      approver: 'Hendra Wibowo',
      status: opts.status === 'SUBMITTED' ? 'pending' : ['PENDING_APPROVAL'].includes(opts.status) ? 'pending' : 'approved',
      at: ['DRAFT', 'REJECTED', 'CANCELLED', 'PENDING_APPROVAL', 'SUBMITTED'].includes(opts.status) ? undefined : isoAt(3),
    }
    trail.push(step2)
    if (opts.status === 'REJECTED') {
      trail[0].status = 'rejected'
      trail[0].comment = 'Periksa kembali lampiran pendukung.'
    }
  }
  return {
    id: opts.id,
    docNumber: opts.docNumber,
    docDate: opts.docDate,
    status: opts.status,
    companyId: opts.companyId,
    amount: opts.amount,
    currency: 'IDR',
    description: opts.description,
    counterparty: opts.counterparty,
    lines: opts.lines ?? [],
    dims: opts.dims,
    warehouseId: opts.warehouseId,
    dueDate: opts.dueDate,
    createdBy: opts.createdBy,
    createdAt: isoAt(6, 10),
    updatedAt: nowIso,
    approvalTrail: trail,
    auditTrail: [{ at: isoAt(6, 10), actor: opts.createdBy, action: 'CREATE' }],
    journalRef: ['POSTED', 'REVERSED'].includes(opts.status) ? 'JV-202611-0217' : undefined,
    meta: {},
    ...opts.extra,
  } as BaseDoc
}

/** Balance-balancing journal lines from a set of (account, amount) pairs. */
export function journalLines(
  ctx: SeedContext,
  accounts: { code: string; name: string }[],
  total: number,
): Record<string, unknown>[] {
  void ctx
  const lines: Record<string, unknown>[] = []
  const n = Math.max(2, Math.min(accounts.length, 4))
  const parts: number[] = []
  let remaining = total
  for (let i = 0; i < n - 1; i++) {
    const part = Math.round((remaining / (n - i)) * (0.7 + 0.6 * ((i + 3) / n)))
    parts.push(part)
    remaining -= part
  }
  parts.push(Math.max(remaining, 1000))
  const chunk = Math.max(1, Math.floor(parts.length / 2))
  const debits = parts.slice(0, chunk)
  const credits = parts.slice(chunk)
  accounts.slice(0, chunk).forEach((acc, i) => {
    lines.push({
      accountCode: acc.code,
      accountName: acc.name,
      description: 'Debit auto-seed',
      debit: debits[i] ?? 0,
      credit: 0,
    })
  })
  accounts.slice(chunk, chunk + (parts.length - chunk)).forEach((acc, i) => {
    lines.push({
      accountCode: acc.code,
      accountName: acc.name,
      description: 'Kredit auto-seed',
      debit: 0,
      credit: credits[i] ?? 0,
    })
  })
  // Force exact balance
  const td = lines.reduce((s, l) => s + Number(l.debit ?? 0), 0)
  const tc = lines.reduce((s, l) => s + Number(l.credit ?? 0), 0)
  const diff = td - tc
  if (diff > 0) lines[lines.length - 1].credit = Number(lines[lines.length - 1].credit ?? 0) + diff
  else if (diff < 0) lines[lines.length - 1].debit = Number(lines[lines.length - 1].debit ?? 0) + -diff
  return lines
}

/** Transaction line with PPN: computes DPP, VAT 11% (effective) and total. */
export function taxLine(
  itemCode: string,
  itemName: string,
  qty: number,
  price: number,
  uom: string,
  vatRate = 0.11,
): Record<string, unknown> {
  const dpp = qty * price
  const vat = Math.round(dpp * vatRate)
  return { itemCode, itemName, qty, uom, price, dpp, vat, total: dpp + vat, taxCode: 'PPN-STD' }
}

export { STATUS_LABELS }
