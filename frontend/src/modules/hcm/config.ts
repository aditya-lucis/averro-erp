/**
 * Averro Human Capital — document configuration (Stage 3 HCM).
 * Leave requests (ESS), payroll runs with PPh 21 TER / BPJS / THR components.
 */
import type { DocTypeDef } from '@/types'
import { dateWithin, docNumber, makeDoc } from '../shared-seeds'

const COMPANY = 'COM-MJS'

const leaveRequest: DocTypeDef = {
  key: 'leave-request',
  module: 'hcm',
  title: { id: 'Permintaan Cuti', en: 'Leave Requests' },
  singular: { id: 'Cuti', en: 'Leave' },
  numberPrefix: 'LV',
  permissionBase: 'hcm.leave',
  icon: 'calendar',
  routePath: 'hcm/leave-requests',
  resource: 'hcm/leave-requests',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor', en: 'No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
    { key: 'meta.employee', label: { id: 'Karyawan', en: 'Employee' }, type: 'text' },
    { key: 'meta.leaveType', label: { id: 'Jenis', en: 'Type' }, type: 'text' },
    { key: 'meta.days', label: { id: 'Hari', en: 'Days' }, type: 'number' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  filters: [
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
    { key: 'meta.leaveType', label: { id: 'Jenis Cuti', en: 'Leave Type' }, type: 'select' },
  ],
  form: {
    fields: [
      { key: 'meta.employeeId', label: { id: 'Karyawan', en: 'Employee' }, type: 'searchselect', required: true, optionSource: 'employees' },
      { key: 'docDate', label: { id: 'Tanggal Mulai', en: 'Start Date' }, type: 'date', required: true },
      { key: 'meta.days', label: { id: 'Jumlah Hari', en: 'Days' }, type: 'number', required: true, min: 1, max: 30 },
      { key: 'meta.leaveType', label: { id: 'Jenis Cuti', en: 'Leave Type' }, type: 'select', required: true, options: [
        { value: 'TAHUNAN', label: { id: 'Cuti Tahunan', en: 'Annual' } },
        { value: 'SAKIT', label: { id: 'Cuti Sakit', en: 'Sick' } },
        { value: 'MELAHIRKAN', label: { id: 'Cuti Melahirkan', en: 'Maternity' } },
        { value: 'IZIN', label: { id: 'Izin Khusus', en: 'Special' } },
      ] },
      { key: 'description', label: { id: 'Alasan', en: 'Reason' }, type: 'textarea', colSpan: 2 },
    ],
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'hcm.ess.read', fromStatuses: ['DRAFT'], toStatus: 'PENDING_APPROVAL', variant: 'primary', endpoint: '/hcm/leave-requests/{id}/submit' },
    { key: 'approve', label: { id: 'Setujui', en: 'Approve' }, permission: 'hcm.leave.approve', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'APPROVED', variant: 'primary', endpoint: '/hcm/leave-requests/{id}/approve' },
    { key: 'reject', label: { id: 'Tolak', en: 'Reject' }, permission: 'hcm.leave.approve', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'REJECTED', variant: 'outline', confirm: { title: { id: 'Tolak Cuti', en: 'Reject Leave' }, body: { id: 'Kembalikan ke karyawan dengan alasan.', en: 'Return to the employee with a reason.' }, reason: true }, endpoint: '/hcm/leave-requests/{id}/reject' },
    { key: 'cancel', label: { id: 'Batalkan', en: 'Cancel' }, permission: 'hcm.ess.read', fromStatuses: ['DRAFT'], toStatus: 'CANCELLED', variant: 'ghost', endpoint: '/hcm/leave-requests/{id}/cancel' },
  ],
  seed: (ctx) => {
    const rows = []
    const emps = ctx.db.employees as { name: string }[]
    for (let i = 0; i < 15; i++) {
      const status = ctx.weighted([['DRAFT', 10], ['PENDING_APPROVAL', 16], ['APPROVED', 60], ['REJECTED', 8], ['CANCELLED', 6]])
      const date = dateWithin(ctx, 50)
      const days = ctx.int(1, 6)
      rows.push(
        makeDoc(ctx, {
          id: `LVR-${1800 + i}`,
          docNumber: docNumber('LV', date, i + 1),
          docDate: date,
          status,
          companyId: COMPANY,
          amount: 0,
          description: 'Permintaan cuti karyawan',
          lines: [],
          createdBy: ctx.pick(emps).name,
          extra: { employee: ctx.pick(emps).name, employeeId: `EMP-${String(ctx.int(1, 22)).padStart(4, '0')}`, leaveType: ctx.weighted([['TAHUNAN', 55], ['SAKIT', 20], ['IZIN', 15], ['MELAHIRKAN', 10]]), days },
        }),
      )
    }
    return rows as never[]
  },
}

const payrollRun: DocTypeDef = {
  key: 'payroll-run',
  module: 'hcm',
  title: { id: 'Proses Payroll', en: 'Payroll Runs' },
  singular: { id: 'Payroll', en: 'Payroll Run' },
  numberPrefix: 'PR',
  permissionBase: 'hcm.payroll',
  icon: 'wallet',
  routePath: 'hcm/payroll-runs',
  resource: 'hcm/payroll-runs',
  columns: [
    { key: 'docNumber', label: { id: 'Nomor', en: 'No.' }, type: 'text' },
    { key: 'docDate', label: { id: 'Periode', en: 'Period' }, type: 'period' },
    { key: 'meta.employees', label: { id: 'Karyawan', en: 'Employees' }, type: 'number' },
    { key: 'meta.gross', label: { id: 'Gaji Bruto', en: 'Gross' }, type: 'money' },
    { key: 'meta.net', label: { id: 'Neto Dibayar', en: 'Net Paid' }, type: 'money' },
    { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
  ],
  form: {
    fields: [
      { key: 'docDate', label: { id: 'Periode (YYYY-MM)', en: 'Period (YYYY-MM)' }, type: 'period', required: true },
      { key: 'meta.includeThr', label: { id: 'Termasuk THR', en: 'Include THR' }, type: 'checkbox' },
      { key: 'description', label: { id: 'Catatan', en: 'Notes' }, type: 'textarea', colSpan: 2 },
    ],
  },
  actions: [
    { key: 'submit', label: { id: 'Ajukan', en: 'Submit' }, permission: 'hcm.payroll.run', fromStatuses: ['DRAFT'], toStatus: 'PENDING_APPROVAL', variant: 'primary', confirm: { title: { id: 'Proses Payroll', en: 'Run Payroll' }, body: { id: 'Komponen dihitung backend: gaji pokok, tunjangan, BPJS, PPh 21 TER, THR bila bulan syariat.', en: 'Backend computes components: base pay, allowances, BPJS, PPh 21 TER, THR when applicable.' } }, endpoint: '/hcm/payroll-runs/{id}/submit' },
    { key: 'approve', label: { id: 'Setujui', en: 'Approve' }, permission: 'hcm.payroll.approve', fromStatuses: ['PENDING_APPROVAL'], toStatus: 'APPROVED', variant: 'primary', endpoint: '/hcm/payroll-runs/{id}/approve' },
    { key: 'post', label: { id: 'Posting Jurnal', en: 'Post Journal' }, permission: 'hcm.payroll.post', fromStatuses: ['APPROVED'], toStatus: 'POSTED', variant: 'outline', confirm: { title: { id: 'Posting Payroll', en: 'Post Payroll' }, body: { id: 'Jurnal: Dr Beban Gaji (521) + Beban BPJS (522) / Cr Utang Gaji (2131) + Utang BPJS (2132) + Utang PPh 21 (2122).', en: 'Journal: Dr Salary Expense (521) + BPJS Expense (522) / Cr Salary Payable (2131) + BPJS Payable (2132) + PPh 21 Payable (2122).' } }, endpoint: '/hcm/payroll-runs/{id}/post' },
  ],
  editableStatuses: ['DRAFT'],
  seed: (ctx) => {
    const rows = []
    const emps = ctx.db.employees as { baseSalary: number }[]
    const gross = emps.reduce((s, e) => s + e.baseSalary, 0) * 1.21
    for (let i = 3; i >= 0; i--) {
      const d = new Date()
      d.setMonth(d.getMonth() - i)
      const period = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const status = i === 0 ? ctx.weighted([['DRAFT', 30], ['PENDING_APPROVAL', 40], ['APPROVED', 30]]) : 'POSTED'
      rows.push(
        makeDoc(ctx, {
          id: `PAY-${1900 + i}`,
          docNumber: docNumber('PR', `${period}-01`, i + 1),
          docDate: `${period}-28`,
          status,
          companyId: COMPANY,
          amount: Math.round(gross),
          description: `Payroll periode ${period}`,
          lines: [
            { component: 'Gaji Pokok + Tunjangan', value: Math.round(gross) },
            { component: 'BPJS (pemberi kerja)', value: Math.round(gross * 0.096) },
            { component: 'PPh 21 TER (dipepotong)', value: Math.round(gross * 0.06) },
          ],
          createdBy: 'Siti Rahmawati',
          extra: { period, employees: emps.length, gross: Math.round(gross), net: Math.round(gross * 0.83), thr: i === 2 },
        }),
      )
    }
    return rows as never[]
  },
}

export const hcmDocs: DocTypeDef[] = [leaveRequest, payrollRun]
