/** Averro Procurement — module assembly. */
import { procurementDocs } from './config'
import type { NavGroup } from '@/constants/navigation'
import type { RouteRecordRaw } from 'vue-router'

const Dashboard = () => import('./pages/ProcurementDashboard.vue')
const Vendors = () => import('./pages/Vendors.vue')
const Matching = () => import('./pages/Matching.vue')

export const procurementNav: NavGroup = {
  key: 'procurement',
  label: 'nav.procurement',
  icon: 'procurement',
  to: '/procurement',
  permission: 'procurement.requisition.read',
  children: [
    { key: 'p-dash', label: { id: 'Dasbor Pengadaan', en: 'Procurement Dashboard' }, to: '/procurement', icon: 'dashboard' },
    { key: 'p-vendor', label: { id: 'Pemasok (Vendor Master)', en: 'Vendors (Master)' }, to: '/procurement/vendors', icon: 'building', permission: 'procurement.vendor.read' },
    { key: 'p-eval', label: { id: 'Evaluasi Pemasok', en: 'Vendor Evaluation' }, to: '/procurement/vendor-evaluations', icon: 'star', permission: 'procurement.vendor.evaluate' },
    { key: 'p-req', label: { id: 'Permintaan Pembelian', en: 'Purchase Requisitions' }, to: '/procurement/requisitions', icon: 'clipboard', permission: 'procurement.requisition.read' },
    { key: 'p-rfq', label: { id: 'RFQ', en: 'RFQs' }, to: '/procurement/rfqs', icon: 'file', permission: 'procurement.rfq.read' },
    { key: 'p-po', label: { id: 'Purchase Order', en: 'Purchase Orders' }, to: '/procurement/purchase-orders', icon: 'package', permission: 'procurement.po.read' },
    { key: 'p-grn', label: { id: 'Penerimaan Barang', en: 'Goods Receipts' }, to: '/procurement/goods-receipts', icon: 'packageSearch', permission: 'procurement.grn.read' },
    { key: 'p-match', label: { id: 'Matching 3-Arah', en: 'Three-Way Matching' }, to: '/procurement/matching', icon: 'scale', permission: 'finance.ap.match' },
    { key: 'p-ret', label: { id: 'Retur Pembelian', en: 'Purchase Returns' }, to: '/procurement/returns', icon: 'undo', permission: 'procurement.return.read' },
  ],
}

export const procurementBespokeRoutes: RouteRecordRaw[] = [
  { path: '/procurement', name: 'procurement-dashboard', component: Dashboard, meta: { crumb: { id: 'Pengadaan', en: 'Procurement' }, permission: 'procurement.requisition.read' } },
  { path: '/procurement/vendors', name: 'procurement-vendors', component: Vendors, meta: { crumb: { id: 'Pemasok', en: 'Vendors' }, permission: 'procurement.vendor.read' } },
  { path: '/procurement/matching', name: 'procurement-matching', component: Matching, meta: { crumb: { id: 'Matching 3-Arah', en: 'Three-Way Matching' }, permission: 'finance.ap.match' } },
]

export const procurementModule = {
  key: 'procurement',
  nav: procurementNav,
  bespokeRoutes: procurementBespokeRoutes,
  docs: procurementDocs,
}
