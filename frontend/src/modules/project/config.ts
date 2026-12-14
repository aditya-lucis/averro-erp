/**
 * Averro Project — document configuration (Stage 3 PRJ).
 * WBS-based projects: timesheets, expenses, progress billing.
 */
import type { DocTypeDef } from '@/types'
import { dateWithin, docNumber, makeDoc } from '../shared-seeds'

const COMPANY = 'COM-BCP'

const timesheet: DocTypeDef = {
  key: 'timesheet',
  module: 'project',
  title: { id: 'Timesheet', en: 'Timesheets' },
  singular: { id: 'Timesheet', en: 'Timesheet' },
  numberPrefix: 'TS',
  permissionBase: 'project.timesheet',
  icon: 'timer',
  routePath: 'project/timesheets',
  resource: 'project/timesheets',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor', en: 'No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Minggu', en: 'Week Of' }, type: 'date' },
    { key: 'meta.employee', label: { id: 'Karyawan', en: 'Employee' }, type: 'text' },
    { key: 'meta.project', label: { id: 'Proyek', en: 'Project' }, type: 'text' },
    { key: 'meta.hours', label: { id: 'Jam', en: 'Hours' }, type: 'number' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  filters: [{ key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' }],
  form: {
    fields: [
      { key: 'meta.employeeId', label: { id: 'Karyawan', en: 'Employee' }, type: 'searchselect', required: true, optionSource: 'employees' },
      { key: 'meta.project', label: { id: 'Proyek', en: 'Project' }, type: 'select', required: true, options: [
        { value: 'PRJ-2026-0001', label: { id: 'Workshop Pondasi & Struktur', en: 'Foundation Workshop' } },
        { value: 'PRJ-2026-0002', label: { id: 'Renovasi Showroom MJS', en: 'Showroom Renovation' } },
        { value: 'PRJ-2026-0003', label: { id: 'Instalasi Rak Gudang Otomatis', en: 'Automated Racking' } },
      ] },
      { key: 'docDate', label: { id: 'Minggu Mulai', en: 'Week Starting' }, type: 'date', required: true },
    ],
    lines: {
      label: { id: 'Rincian Jam per Hari', en: 'Daily Hours' },
      min: 1,
      columns: [
        { key: 'itemCode', label: { id: 'Aktivitas WBS', en: 'WBS Activity' }, type: 'text', required: true, placeholder: '1.2 Pondasi / Foundation' },
        { key: 'qty', label: { id: 'Jam', en: 'Hours' }, type: 'number', required: true, min: 0, max: 12 },
      ],
    },
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'project.timesheet.create', fromStatuses: ['DRAFT'], toStatus: 'PENDING_APPROVAL', variant: 'primary', endpoint: '/project/timesheets/{id}/submit' },
    { key: 'approve', label: { id: 'Setujui', en: 'Approve' }, permission: 'project.timesheet.approve', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'APPROVED', variant: 'primary', endpoint: '/project/timesheets/{id}/approve' },
    { key: 'reject', label: { id: 'Tolak', en: 'Reject' }, permission: 'project.timesheet.approve', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'REJECTED', variant: 'outline', confirm: { title: { id: 'Tolak Timesheet', en: 'Reject Timesheet' }, body: { id: 'Jam kerja dikembalikan untuk koreksi.', en: 'Hours returned for correction.' }, reason: true }, endpoint: '/project/timesheets/{id}/reject' },
  ],
  seed: (ctx) => {
    const rows = []
    const emps = ctx.db.employees as { name: string }[]
    const prjs = ctx.db.projects as { code: string; name: string }[]
    for (let i = 0; i < 24; i++) {
      const status = ctx.weighted([['DRAFT', 10], ['PENDING_APPROVAL', 14], ['APPROVED', 70], ['REJECTED', 6]])
      const date = dateWithin(ctx, 55)
      const emp = ctx.pick(emps)
      const prj = ctx.pick(prjs)
      const hours = ctx.int(30, 48)
      rows.push(
        makeDoc(ctx, {
          id: `TSH-${2000 + i}`,
          docNumber: docNumber('TS', date, i + 1),
          docDate: date,
          status,
          companyId: COMPANY,
          amount: hours * 85_000,
          description: `Timesheet mingguan ${prj.name}`,
          lines: [{ itemCode: '1.2 Pondasi', itemName: 'Pondasi', qty: Math.round(hours * 0.6), uom: 'JAM' }, { itemCode: '2.1 Rangka', itemName: 'Rangka baja', qty: Math.round(hours * 0.4), uom: 'JAM' }],
          createdBy: emp.name,
          extra: { employee: emp.name, employeeId: `EMP-${String(ctx.int(1, 22)).padStart(4, '0')}`, project: prj.name, projectCode: prj.code, hours },
        }),
      )
    }
    return rows as never[]
  },
}

const projectExpense: DocTypeDef = {
  key: 'project-expense',
  module: 'project',
  title: { id: 'Biaya Proyek', en: 'Project Expenses' },
  singular: { id: 'Biaya', en: 'Expense' },
  numberPrefix: 'PX',
  permissionBase: 'project.expense',
  icon: 'wallet',
  routePath: 'project/expenses',
  resource: 'project/expenses',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor', en: 'No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'meta.project', label: { id: 'Proyek', en: 'Project' }, type: 'text' },
    { key: 'meta.category', label: { id: 'Kategori', en: 'Category' }, type: 'text' },
    { key: 'amount', label: { id: 'Nilai', en: 'Amount' }, type: 'money' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'meta.project', label: { id: 'Proyek', en: 'Project' }, type: 'select', required: true, options: [
        { value: 'PRJ-2026-0001', label: { id: 'Workshop Pondasi & Struktur', en: 'Foundation Workshop' } },
        { value: 'PRJ-2026-0002', label: { id: 'Renovasi Showroom MJS', en: 'Showroom Renovation' } },
        { value: 'PRJ-2026-0003', label: { id: 'Instalasi Rak Gudang Otomatis', en: 'Automated Racking' } },
      ] },
      { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date', required: true },
      { key: 'meta.category', label: { id: 'Kategori Biaya', en: 'Expense Category' }, type: 'select', required: true, options: [
        { value: 'MATERIAL', label: { id: 'Material', en: 'Material' } },
        { value: 'SUBKON', label: { id: 'Subkontraktor', en: 'Subcontractor' } },
        { value: 'ALAT', label: { id: 'Sewa alat', en: 'Equipment rental' } },
        { value: 'LAIN', label: { id: 'Lain-lain', en: 'Other' } },
      ] },
      { key: 'description', label: { id: 'Keterangan', en: 'Description' }, type: 'textarea', colSpan: 2 },
    ],
    lines: {
      label: { id: 'Rincian', en: 'Line Items' },
      min: 1,
      columns: [
        { key: 'itemCode', label: { id: 'Item', en: 'Item' }, type: 'searchselect', required: true, optionSource: 'items' },
        { key: 'qty', label: { id: 'Qty', en: 'Qty' }, type: 'qty', required: true },
        { key: 'price', label: { id: 'Harga', en: 'Price' }, type: 'money', required: true },
      ],
    },
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'project.expense.read', fromStatuses: ['DRAFT'], toStatus: 'PENDING_APPROVAL', variant: 'primary', endpoint: '/project/expenses/{id}/submit' },
    { key: 'approve', label: { id: 'Setujui', en: 'Approve' }, permission: 'project.expense.approve', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'APPROVED', variant: 'primary', endpoint: '/project/expenses/{id}/approve' },
    { key: 'reject', label: { id: 'Tolak', en: 'Reject' }, permission: 'project.expense.approve', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'REJECTED', variant: 'outline', confirm: { title: { id: 'Tolak Biaya', en: 'Reject Expense' }, body: { id: 'Biaya dikembalikan ke pengaju.', en: 'Expense returned to the submitter.' }, reason: true }, endpoint: '/project/expenses/{id}/reject' },
  ],
  seed: (ctx) => {
    const rows = []
    const prjs = ctx.db.projects as { name: string }[]
    const items = ctx.db.items as { code: string; name: string; uom: string; cost: number }[]
    for (let i = 0; i < 20; i++) {
      const status = ctx.weighted([['DRAFT', 12], ['PENDING_APPROVAL', 14], ['APPROVED', 70], ['REJECTED', 4]])
      const date = dateWithin(ctx, 70)
      const prj = ctx.pick(prjs)
      const lines = Array.from({ length: ctx.int(1, 3) }, () => {
        const it = ctx.pick(items)
        return { itemCode: it.code, itemName: it.name, qty: ctx.int(1, 30), uom: it.uom, price: it.cost }
      })
      rows.push(
        makeDoc(ctx, {
          id: `EXP-${2100 + i}`,
          docNumber: docNumber('PX', date, i + 1),
          docDate: date,
          status,
          companyId: COMPANY,
          amount: lines.reduce((s, l) => s + l.qty * l.price, 0),
          description: `Biaya operasional ${prj.name}`,
          lines,
          createdBy: 'Wahyu Nugraha',
          extra: { project: prj.name, category: ctx.pick(['MATERIAL', 'SUBKON', 'ALAT', 'LAIN']) },
        }),
      )
    }
    return rows as never[]
  },
}

const progressBilling: DocTypeDef = {
  key: 'project-billing',
  module: 'project',
  title: { id: 'Penagihan Progres', en: 'Progress Billings' },
  singular: { id: 'Penagihan', en: 'Billing' },
  numberPrefix: 'PB',
  permissionBase: 'project.billing',
  icon: 'receipt',
  routePath: 'project/billings',
  resource: 'project/billings',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor', en: 'No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'meta.project', label: { id: 'Proyek', en: 'Project' }, type: 'text' },
    { key: 'meta.term', label: { id: 'Termin', en: 'Term' }, type: 'number' },
    { key: 'amount', label: { id: 'Nilai Tagih', en: 'Billed Value' }, type: 'money' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'meta.project', label: { id: 'Proyek', en: 'Project' }, type: 'select', required: true, options: [
        { value: 'PRJ-2026-0001', label: { id: 'Workshop Pondasi & Struktur', en: 'Foundation Workshop' } },
        { value: 'PRJ-2026-0002', label: { id: 'Renovasi Showroom MJS', en: 'Showroom Renovation' } },
        { value: 'PRJ-2026-0003', label: { id: 'Instalasi Rak Gudang Otomatis', en: 'Automated Racking' } },
      ] },
      { key: 'meta.term', label: { id: 'Termin ke-', en: 'Term #' }, type: 'number', required: true, min: 1 },
      { key: 'docDate', label: { id: 'Tanggal Tagih', en: 'Billing Date' }, type: 'date', required: true },
      { key: 'description', label: { id: 'Dasar Penagihan (progres %)', en: 'Billing Basis (progress %)' }, type: 'textarea', colSpan: 2 },
    ],
    lines: {
      label: { id: 'Rincian Tagihan', en: 'Billing Lines' },
      min: 1,
      columns: [
        { key: 'itemCode', label: { id: 'Item WBS', en: 'WBS Item' }, type: 'text', required: true },
        { key: 'qty', label: { id: 'Bobot (%)', en: 'Weight (%)' }, type: 'number', required: true },
        { key: 'price', label: { id: 'Nilai', en: 'Value' }, type: 'money', required: true },
      ],
    },
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'project.billing.create', fromStatuses: ['DRAFT'], toStatus: 'PENDING_APPROVAL', variant: 'primary', endpoint: '/project/billings/{id}/submit' },
    { key: 'approve', label: { id: 'Setujui & Faktur', en: 'Approve & Invoice' }, permission: 'project.billing.create', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'POSTED', variant: 'primary', confirm: { title: { id: 'Terbitkan Faktur', en: 'Issue Invoice' }, body: { id: 'Faktur penjualan (AR) dibuat otomatis; pendapatan proyek diakui sesuai progres (POC).', en: 'An AR invoice is created; project revenue recognized per progress (POC).' } }, endpoint: '/project/billings/{id}/approve' },
  ],
  editableStatuses: ['DRAFT'],
  seed: (ctx) => {
    const rows = []
    const prjs = ctx.db.projects as { name: string; contractValue: number; progress: number }[]
    for (let i = 0; i < 10; i++) {
      const status = ctx.weighted([['DRAFT', 10], ['PENDING_APPROVAL', 14], ['POSTED', 76]])
      const date = dateWithin(ctx, 80)
      const prj = ctx.pick(prjs)
      const term = ctx.int(1, 5)
      const value = Math.round(prj.contractValue / 6)
      rows.push(
        makeDoc(ctx, {
          id: `BIL-${2200 + i}`,
          docNumber: docNumber('PB', date, i + 1),
          docDate: date,
          status,
          companyId: COMPANY,
          amount: value,
          description: `Penagihan termin ${term} — progres ${prj.progress}%`,
          lines: [{ itemCode: '1.2 Pondasi', itemName: 'Pondasi', qty: 40, uom: '%', price: Math.round(value * 0.6) }, { itemCode: '2.1 Rangka', itemName: 'Rangka baja', qty: 60, uom: '%', price: Math.round(value * 0.4) }],
          counterparty: { id: 'CUS-001', name: 'PT Gemilang Retailindo' },
          createdBy: 'Wahyu Nugraha',
          extra: { project: prj.name, term, milestone: term === 1 ? 'Uang muka' : `Termin ${term}` },
        }),
      )
    }
    return rows as never[]
  },
}

export const projectDocs: DocTypeDef[] = [timesheet, projectExpense, progressBilling]
