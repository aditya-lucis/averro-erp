/** Averro Inventory — module assembly (nav + bespoke routes). */
import { inventoryDocs } from './config'
import type { NavGroup } from '@/constants/navigation'
import type { RouteRecordRaw } from 'vue-router'

const Dashboard = () => import('./pages/InventoryDashboard.vue')
const Items = () => import('./pages/Items.vue')
const StockLedger = () => import('./pages/StockLedger.vue')
const Valuation = () => import('./pages/Valuation.vue')
const Warehouses = () => import('./pages/Warehouses.vue')
const Warehouse3d = () => import('./pages/Warehouse3d.vue')

export const inventoryNav: NavGroup = {
  key: 'inventory',
  label: 'nav.inventory',
  icon: 'inventory',
  to: '/inventory',
  permission: 'inventory.stock.read',
  children: [
    { key: 'i-dash', label: { id: 'Dasbor Persediaan', en: 'Inventory Dashboard' }, to: '/inventory', icon: 'dashboard' },
    { key: 'i-wh', label: { id: 'Gudang (Master Lokasi)', en: 'Warehouses (Master)' }, to: '/inventory/warehouses', icon: 'warehouse', permission: 'inventory.stock.read' },
    { key: 'i-item', label: { id: 'Item (Master)', en: 'Items (Master)' }, to: '/inventory/items', icon: 'package', permission: 'inventory.item.read' },
    { key: 'i-ledger', label: { id: 'Kartu Stok', en: 'Stock Ledger' }, to: '/inventory/stock-ledger', icon: 'journal', permission: 'inventory.movement.read' },
    { key: 'i-val', label: { id: 'Valuasi Persediaan', en: 'Inventory Valuation' }, to: '/inventory/valuation', icon: 'percent', permission: 'inventory.valuation.read' },
    { key: 'i-trf', label: { id: 'Transfer Gudang', en: 'Stock Transfers' }, to: '/inventory/transfers', icon: 'gitBranch', permission: 'inventory.transfer.read' },
    { key: 'i-adj', label: { id: 'Penyesuaian Stok', en: 'Stock Adjustments' }, to: '/inventory/adjustments', icon: 'scale', permission: 'inventory.adjustment.read' },
    { key: 'i-iss', label: { id: 'Pengeluaran Barang', en: 'Goods Issues' }, to: '/inventory/goods-issues', icon: 'packageSearch', permission: 'inventory.issue.read' },
    { key: 'i-opn', label: { id: 'Stock Opname', en: 'Stock Counts' }, to: '/inventory/stock-opnames', icon: 'clipboardCheck', permission: 'inventory.opname.read' },
    { key: 'i-lc', label: { id: 'Landed Cost', en: 'Landed Costs' }, to: '/inventory/landed-costs', icon: 'wallet', permission: 'inventory.landed_cost.read' },
    { key: 'i-3d', label: { id: 'Peta Gudang 3D', en: '3D Warehouse Map' }, to: '/inventory/warehouse-3d', icon: 'boxes', permission: 'inventory.stock.read' },
  ],
}

export const inventoryBespokeRoutes: RouteRecordRaw[] = [
  { path: '/inventory', name: 'inventory-dashboard', component: Dashboard, meta: { crumb: { id: 'Persediaan', en: 'Inventory' }, permission: 'inventory.stock.read' } },
  { path: '/inventory/items', name: 'inventory-items', component: Items, meta: { crumb: { id: 'Item', en: 'Items' }, permission: 'inventory.item.read' } },
  { path: '/inventory/stock-ledger', name: 'inventory-ledger', component: StockLedger, meta: { crumb: { id: 'Kartu Stok', en: 'Stock Ledger' }, permission: 'inventory.movement.read' } },
  { path: '/inventory/valuation', name: 'inventory-valuation', component: Valuation, meta: { crumb: { id: 'Valuasi', en: 'Valuation' }, permission: 'inventory.valuation.read' } },
  { path: '/inventory/warehouses', name: 'inventory-warehouses', component: Warehouses, meta: { crumb: { id: 'Gudang', en: 'Warehouses' }, permission: 'inventory.stock.read' } },
  { path: '/inventory/warehouse-3d', name: 'inventory-warehouse-3d', component: Warehouse3d, meta: { crumb: { id: 'Peta Gudang 3D', en: '3D Warehouse Map' }, permission: 'inventory.stock.read' } },
]

export const inventoryModule = {
  key: 'inventory',
  nav: inventoryNav,
  bespokeRoutes: inventoryBespokeRoutes,
  docs: inventoryDocs,
}
