/**
 * Averro ERP Suite — Status vocabulary.
 * Source of truth: Stage 3 Master Index §7 (Status Transaksi Standar) [DITETAPKAN]
 * and Stage 2 §6.5 journal lifecycle (DRAFT → SUBMITTED → APPROVED → POSTED /
 * REJECTED / REVERSED / CANCELLED). Stage 4 Doc 15 canonical vocabulary.
 */

export type DocStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'REJECTED'
  | 'APPROVED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'POSTED'
  | 'CLOSED'
  | 'CANCELLED'
  | 'VOID'
  | 'SUBMITTED'
  | 'REVERSED'

/** Allowed transition map (Stage 3 §7, extended for journal states).
 * REJECTED → SUBMITTED: revisi lalu ajukan ulang. PENDING_APPROVAL → POSTED /
 * COMPLETED: pola setujui-dan-posting untuk dokumen operasional (GRN, DO,
 * penyesuaian, opname, penagihan) di mana persetujuan sekaligus memposting. */
export const STATUS_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ['PENDING_APPROVAL', 'CANCELLED', 'SUBMITTED', 'APPROVED'],
  PENDING_APPROVAL: ['APPROVED', 'REJECTED', 'CANCELLED', 'POSTED', 'COMPLETED'],
  REJECTED: ['DRAFT', 'CANCELLED', 'SUBMITTED', 'PENDING_APPROVAL'],
  APPROVED: ['IN_PROGRESS', 'POSTED', 'COMPLETED', 'CANCELLED', 'REJECTED'],
  IN_PROGRESS: ['COMPLETED', 'CLOSED', 'CANCELLED'],
  COMPLETED: ['CLOSED', 'VOID'],
  POSTED: ['REVERSED', 'CLOSED', 'VOID'],
  CLOSED: [],
  CANCELLED: [],
  VOID: [],
  SUBMITTED: ['APPROVED', 'REJECTED', 'CANCELLED', 'POSTED'],
  REVERSED: [],
}

/** Status badge presentation (literal Tailwind classes — safe for JIT). */
export const STATUS_BADGE_CLASS: Record<string, string> = {
  DRAFT: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
  SUBMITTED: 'bg-sky-100 text-sky-800 ring-1 ring-inset ring-sky-300 dark:bg-sky-950 dark:text-sky-300 dark:ring-sky-800',
  PENDING_APPROVAL: 'bg-amber-100 text-amber-900 ring-1 ring-inset ring-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-800',
  REJECTED: 'bg-rose-100 text-rose-800 ring-1 ring-inset ring-rose-300 dark:bg-rose-950 dark:text-rose-300 dark:ring-rose-800',
  APPROVED: 'bg-blue-100 text-blue-800 ring-1 ring-inset ring-blue-300 dark:bg-blue-950 dark:text-blue-300 dark:ring-blue-800',
  IN_PROGRESS: 'bg-indigo-100 text-indigo-800 ring-1 ring-inset ring-indigo-300 dark:bg-indigo-950 dark:text-indigo-300 dark:ring-indigo-800',
  COMPLETED: 'bg-emerald-100 text-emerald-800 ring-1 ring-inset ring-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-800',
  POSTED: 'bg-emerald-600/10 text-emerald-700 ring-1 ring-inset ring-emerald-400 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-700',
  CLOSED: 'bg-slate-200 text-slate-600 ring-1 ring-inset ring-slate-400 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-600',
  CANCELLED: 'bg-gray-100 text-gray-600 ring-1 ring-inset ring-gray-300 dark:bg-gray-800 dark:text-gray-400 dark:ring-gray-600',
  VOID: 'bg-red-100 text-red-800 ring-1 ring-inset ring-red-300 dark:bg-red-950 dark:text-red-300 dark:ring-red-800',
  REVERSED: 'bg-violet-100 text-violet-800 ring-1 ring-inset ring-violet-300 dark:bg-violet-950 dark:text-violet-300 dark:ring-violet-800',
}

/** Accounting period statuses — ADR-005 (5 statuses) [DITETAPKAN]. */
export type PeriodStatus = 'FUTURE' | 'OPEN' | 'SOFT_CLOSED' | 'HARD_CLOSED' | 'YEAR_CLOSED'

export const PERIOD_STATUS: Record<PeriodStatus, { label: { id: string; en: string }; class: string }> = {
  FUTURE: { label: { id: 'Akan Datang', en: 'Future' }, class: 'bg-slate-100 text-slate-600 ring-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700' },
  OPEN: { label: { id: 'Terbuka', en: 'Open' }, class: 'bg-emerald-100 text-emerald-800 ring-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-800' },
  SOFT_CLOSED: { label: { id: 'Tutup Lunak', en: 'Soft Closed' }, class: 'bg-amber-100 text-amber-900 ring-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-800' },
  HARD_CLOSED: { label: { id: 'Tutup Keras', en: 'Hard Closed' }, class: 'bg-rose-100 text-rose-800 ring-rose-300 dark:bg-rose-950 dark:text-rose-300 dark:ring-rose-800' },
  YEAR_CLOSED: { label: { id: 'Tutup Tahun', en: 'Year Closed' }, class: 'bg-primary-100 text-primary-800 ring-primary-300 dark:bg-primary-950 dark:text-primary-300 dark:ring-primary-700' },
}

/** Whether a document in this status may still be edited (financial rule:
 *  posted documents are never editable — Stage 3 FIN BR-FIN-0xx / §6). */
export const EDITABLE_STATUSES = ['DRAFT', 'REJECTED']

/** Bilingual status labels. */
export const STATUS_LABELS: Record<string, { id: string; en: string }> = {
  DRAFT: { id: 'Draft', en: 'Draft' },
  SUBMITTED: { id: 'Diajukan', en: 'Submitted' },
  PENDING_APPROVAL: { id: 'Menunggu Persetujuan', en: 'Pending Approval' },
  REJECTED: { id: 'Ditolak', en: 'Rejected' },
  APPROVED: { id: 'Disetujui', en: 'Approved' },
  IN_PROGRESS: { id: 'Berjalan', en: 'In Progress' },
  COMPLETED: { id: 'Selesai', en: 'Completed' },
  POSTED: { id: 'Posted', en: 'Posted' },
  CLOSED: { id: 'Ditutup', en: 'Closed' },
  CANCELLED: { id: 'Dibatalkan', en: 'Cancelled' },
  VOID: { id: 'Void (Pembalik)', en: 'Void (Reversing)' },
  REVERSED: { id: 'Dibalik', en: 'Reversed' },
}
