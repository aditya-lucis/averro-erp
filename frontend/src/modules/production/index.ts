/** Averro Production — module assembly (nav + bespoke routes). */
import { productionDocs } from './config'
import type { NavGroup } from '@/constants/navigation'
import type { RouteRecordRaw } from 'vue-router'

const Dashboard = () => import('./pages/ProductionDashboard.vue')
const Bom = () => import('./pages/Bom.vue')
const Planning = () => import('./pages/Planning.vue')
const WorkCenters = () => import('./pages/WorkCenters.vue')

export const productionNav: NavGroup = {
  key: 'production',
  label: 'nav.production',
  icon: 'production',
  to: '/production',
  permission: 'production.wo.read',
  children: [
    { key: 'pd-dash', label: { id: 'Dasbor Produksi', en: 'Production Dashboard' }, to: '/production', icon: 'dashboard' },
    { key: 'pd-bom', label: { id: 'BOM (versi)', en: 'BOM (Versions)' }, to: '/production/boms', icon: 'listChecks', permission: 'production.bom.read' },
    { key: 'pd-plan', label: { id: 'MRP Planning', en: 'MRP Planning' }, to: '/production/planning', icon: 'bulb', permission: 'production.planning.read' },
    { key: 'pd-mo', label: { id: 'Work Order (MO)', en: 'Work Orders' }, to: '/production/work-orders', icon: 'factory', permission: 'production.wo.read' },
    { key: 'pd-wc', label: { id: 'Work Center & Routing', en: 'Work Centers' }, to: '/production/work-centers', icon: 'activity', permission: 'production.work_center.read' },
    { key: 'pd-qc', label: { id: 'Inspeksi QC', en: 'QC Inspections' }, to: '/production/qc-inspections', icon: 'shield', permission: 'production.qc.read' },
  ],
}

export const productionBespokeRoutes: RouteRecordRaw[] = [
  { path: '/production', name: 'production-dashboard', component: Dashboard, meta: { crumb: { id: 'Produksi', en: 'Production' }, permission: 'production.wo.read' } },
  { path: '/production/boms', name: 'production-boms', component: Bom, meta: { crumb: { id: 'BOM', en: 'BOMs' }, permission: 'production.bom.read' } },
  { path: '/production/planning', name: 'production-planning', component: Planning, meta: { crumb: { id: 'MRP', en: 'MRP' }, permission: 'production.planning.read' } },
  { path: '/production/work-centers', name: 'production-work-centers', component: WorkCenters, meta: { crumb: { id: 'Work Center', en: 'Work Centers' }, permission: 'production.work_center.read' } },
]

export const productionModule = {
  key: 'production',
  nav: productionNav,
  bespokeRoutes: productionBespokeRoutes,
  docs: productionDocs,
}
