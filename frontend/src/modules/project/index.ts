/** Averro Project — module assembly (nav + bespoke routes). */
import { projectDocs } from './config'
import type { NavGroup } from '@/constants/navigation'
import type { RouteRecordRaw } from 'vue-router'

const Dashboard = () => import('./pages/ProjectDashboard.vue')
const Projects = () => import('./pages/Projects.vue')

export const projectNav: NavGroup = {
  key: 'project',
  label: 'nav.project',
  icon: 'project',
  to: '/project',
  permission: 'project.project.read',
  children: [
    { key: 'pj-dash', label: { id: 'Dasbor Proyek', en: 'Project Dashboard' }, to: '/project', icon: 'dashboard' },
    { key: 'pj-list', label: { id: 'Registrasi Proyek & WBS', en: 'Projects & WBS' }, to: '/project/projects', icon: 'listChecks', permission: 'project.project.read' },
    { key: 'pj-ts', label: { id: 'Timesheet', en: 'Timesheets' }, to: '/project/timesheets', icon: 'timer', permission: 'project.timesheet.read' },
    { key: 'pj-exp', label: { id: 'Biaya Proyek', en: 'Project Expenses' }, to: '/project/expenses', icon: 'wallet', permission: 'project.expense.read' },
    { key: 'pj-bil', label: { id: 'Penagihan Progres', en: 'Progress Billings' }, to: '/project/billings', icon: 'receipt', permission: 'project.billing.read' },
    { key: 'pj-prof', label: { id: 'Profitabilitas', en: 'Profitability' }, to: '/project/profitability', icon: 'percent', permission: 'project.profitability.read' },
  ],
}

const Profitability = () => import('./pages/Profitability.vue')

export const projectBespokeRoutes: RouteRecordRaw[] = [
  { path: '/project', name: 'project-dashboard', component: Dashboard, meta: { crumb: { id: 'Proyek', en: 'Project' }, permission: 'project.project.read' } },
  { path: '/project/projects', name: 'project-projects', component: Projects, meta: { crumb: { id: 'Registrasi Proyek', en: 'Project Register' }, permission: 'project.project.read' } },
  { path: '/project/profitability', name: 'project-profitability', component: Profitability, meta: { crumb: { id: 'Profitabilitas', en: 'Profitability' }, permission: 'project.profitability.read' } },
]

export const projectModule = {
  key: 'project',
  nav: projectNav,
  bespokeRoutes: projectBespokeRoutes,
  docs: projectDocs,
}
