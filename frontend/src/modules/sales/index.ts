/** Averro Sales & CRM — module assembly (nav + bespoke routes). */
import { salesDocs } from './config'
import type { NavGroup } from '@/constants/navigation'
import type { RouteRecordRaw } from 'vue-router'

const Dashboard = () => import('./pages/SalesDashboard.vue')
const Customers = () => import('./pages/Customers.vue')
const Pipeline = () => import('./pages/Pipeline.vue')
const Commissions = () => import('./pages/Commissions.vue')

export const salesNav: NavGroup = {
  key: 'sales',
  label: 'nav.sales',
  icon: 'sales',
  to: '/sales',
  permission: 'sales.order.read',
  children: [
    { key: 's-dash', label: { id: 'Dasbor Penjualan', en: 'Sales Dashboard' }, to: '/sales', icon: 'dashboard' },
    { key: 's-pipe', label: { id: 'Pipeline CRM', en: 'CRM Pipeline' }, to: '/sales/pipeline', icon: 'bulb', permission: 'sales.lead.read' },
    { key: 's-cust', label: { id: 'Pelanggan (Master)', en: 'Customers (Master)' }, to: '/sales/customers', icon: 'users', permission: 'sales.customer.read' },
    { key: 's-quote', label: { id: 'Penawaran Harga', en: 'Quotations' }, to: '/sales/quotations', icon: 'file', permission: 'sales.quote.read' },
    { key: 's-so', label: { id: 'Sales Order', en: 'Sales Orders' }, to: '/sales/sales-orders', icon: 'package', permission: 'sales.order.read' },
    { key: 's-do', label: { id: 'Surat Jalan (DO)', en: 'Delivery Orders' }, to: '/sales/delivery-orders', icon: 'truck', permission: 'sales.do.read' },
    { key: 's-ret', label: { id: 'Retur Penjualan', en: 'Sales Returns' }, to: '/sales/returns', icon: 'undo', permission: 'sales.return.read' },
    { key: 's-comm', label: { id: 'Komisi Sales', en: 'Commissions' }, to: '/sales/commissions', icon: 'coins', permission: 'sales.commission.read' },
  ],
}

export const salesBespokeRoutes: RouteRecordRaw[] = [
  { path: '/sales', name: 'sales-dashboard', component: Dashboard, meta: { crumb: { id: 'Penjualan & CRM', en: 'Sales & CRM' }, permission: 'sales.order.read' } },
  { path: '/sales/pipeline', name: 'sales-pipeline', component: Pipeline, meta: { crumb: { id: 'Pipeline CRM', en: 'CRM Pipeline' }, permission: 'sales.lead.read' } },
  { path: '/sales/customers', name: 'sales-customers', component: Customers, meta: { crumb: { id: 'Pelanggan', en: 'Customers' }, permission: 'sales.customer.read' } },
  { path: '/sales/commissions', name: 'sales-commissions', component: Commissions, meta: { crumb: { id: 'Komisi', en: 'Commissions' }, permission: 'sales.commission.read' } },
]

export const salesModule = {
  key: 'sales',
  nav: salesNav,
  bespokeRoutes: salesBespokeRoutes,
  docs: salesDocs,
}
