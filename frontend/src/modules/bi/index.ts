/** Averro Business Intelligence — module assembly (nav + bespoke routes). */
import type { NavGroup } from '@/constants/navigation'
import type { RouteRecordRaw } from 'vue-router'
import type { DocTypeDef } from '@/types'

const Dashboard = () => import('./pages/BiDashboard.vue')
const Analytics = () => import('./pages/Analytics.vue')
const Ask = () => import('./pages/Ask.vue')

export const biNav: NavGroup = {
  key: 'bi',
  label: 'nav.bi',
  icon: 'bi',
  to: '/bi',
  permission: 'bi.dashboard.read',
  children: [
    { key: 'b-dash', label: { id: 'Dasbor BI', en: 'BI Dashboard' }, to: '/bi', icon: 'dashboard' },
    { key: 'b-ask', label: { id: 'Tanya Data (NLQ)', en: 'Ask Data (NLQ)' }, to: '/bi/ask', icon: 'bulb', permission: 'bi.analytics.read' },
    { key: 'b-ana', label: { id: 'Analitik Lanjutan', en: 'Advanced Analytics' }, to: '/bi/analytics', icon: 'chart', permission: 'bi.analytics.read' },
    { key: 'b-kpi', label: { id: 'KPI Perusahaan', en: 'Company KPIs' }, to: '/bi/kpis', icon: 'gauge', permission: 'bi.kpi.read' },
  ],
}

const Kpis = () => import('./pages/Kpis.vue')

export const biBespokeRoutes: RouteRecordRaw[] = [
  { path: '/bi', name: 'bi-dashboard', component: Dashboard, meta: { crumb: { id: 'Business Intelligence', en: 'Business Intelligence' }, permission: 'bi.dashboard.read' } },
  { path: '/bi/ask', name: 'bi-ask', component: Ask, meta: { crumb: { id: 'Tanya Data', en: 'Ask Data' }, permission: 'bi.analytics.read' } },
  { path: '/bi/analytics', name: 'bi-analytics', component: Analytics, meta: { crumb: { id: 'Analitik', en: 'Analytics' }, permission: 'bi.analytics.read' } },
  { path: '/bi/kpis', name: 'bi-kpis', component: Kpis, meta: { crumb: { id: 'KPI', en: 'KPIs' }, permission: 'bi.kpi.read' } },
]

export const biModule = {
  key: 'bi',
  nav: biNav,
  bespokeRoutes: biBespokeRoutes,
  docs: [] as DocTypeDef[],
}
