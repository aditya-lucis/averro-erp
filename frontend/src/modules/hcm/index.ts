/** Averro Human Capital — module assembly (nav + bespoke routes). */
import { hcmDocs } from './config'
import type { NavGroup } from '@/constants/navigation'
import type { RouteRecordRaw } from 'vue-router'

const Dashboard = () => import('./pages/HcmDashboard.vue')
const Employees = () => import('./pages/Employees.vue')
const Attendance = () => import('./pages/Attendance.vue')
const Bpjs = () => import('./pages/Bpjs.vue')

export const hcmNav: NavGroup = {
  key: 'hcm',
  label: 'nav.hcm',
  icon: 'hcm',
  to: '/hcm',
  permission: 'hcm.employee.read',
  children: [
    { key: 'h-dash', label: { id: 'Dasbor SDM', en: 'HCM Dashboard' }, to: '/hcm', icon: 'dashboard' },
    { key: 'h-emp', label: { id: 'Karyawan', en: 'Employees' }, to: '/hcm/employees', icon: 'users', permission: 'hcm.employee.read' },
    { key: 'h-att', label: { id: 'Kehadiran', en: 'Attendance' }, to: '/hcm/attendance', icon: 'timer', permission: 'hcm.attendance.read' },
    { key: 'h-leave', label: { id: 'Permintaan Cuti', en: 'Leave Requests' }, to: '/hcm/leave-requests', icon: 'calendar', permission: 'hcm.leave.read' },
    { key: 'h-pay', label: { id: 'Proses Payroll', en: 'Payroll Runs' }, to: '/hcm/payroll-runs', icon: 'wallet', permission: 'hcm.payroll.read' },
    { key: 'h-bpjs', label: { id: 'Konfigurasi BPJS', en: 'BPJS Config' }, to: '/hcm/bpjs', icon: 'shield', permission: 'hcm.bpjs.read' },
  ],
}

export const hcmBespokeRoutes: RouteRecordRaw[] = [
  { path: '/hcm', name: 'hcm-dashboard', component: Dashboard, meta: { crumb: { id: 'Modal Manusia', en: 'Human Capital' }, permission: 'hcm.employee.read' } },
  { path: '/hcm/employees', name: 'hcm-employees', component: Employees, meta: { crumb: { id: 'Karyawan', en: 'Employees' }, permission: 'hcm.employee.read' } },
  { path: '/hcm/attendance', name: 'hcm-attendance', component: Attendance, meta: { crumb: { id: 'Kehadiran', en: 'Attendance' }, permission: 'hcm.attendance.read' } },
  { path: '/hcm/bpjs', name: 'hcm-bpjs', component: Bpjs, meta: { crumb: { id: 'BPJS', en: 'BPJS' }, permission: 'hcm.bpjs.read' } },
]

export const hcmModule = {
  key: 'hcm',
  nav: hcmNav,
  bespokeRoutes: hcmBespokeRoutes,
  docs: hcmDocs,
}
