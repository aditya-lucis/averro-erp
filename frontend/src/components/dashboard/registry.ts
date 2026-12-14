/**
 * Dashboard widget registry — config-driven, permission-gated, backed by the
 * existing module dashboard endpoints. Generic widgets (KPI rows, charts)
 * are rendered by shared renderers with a per-widget config; the rest have
 * dedicated components. No fabricated metrics — every figure comes from the
 * API layer (mock now, FastAPI later) or shows an honest empty state.
 */
import type { Component } from 'vue'
import type { DashboardWidgetId, WidgetSpan, WidgetHeight } from '@/personalization/types'
import type { L } from '@/types'
import KpiRowWidget from './KpiRowWidget.vue'
import ChartWidget from './ChartWidget.vue'
import ApprovalTasksWidget from './ApprovalTasksWidget.vue'
import RecentActivityWidget from './RecentActivityWidget.vue'
import ProjectProgressWidget from './ProjectProgressWidget.vue'
import QuickLinksWidget from './QuickLinksWidget.vue'

export interface KpiField {
  key: string
  label: L
  format: 'idr' | 'number' | 'percent'
  tone?: 'default' | 'positive' | 'negative' | 'warning'
}

export interface KpiRowConfig {
  endpoint: string
  queryKey: unknown[]
  kpis: KpiField[]
}

export interface ChartConfig {
  endpoint: string
  queryKey: unknown[]
  /** datasets: [{ label: L, path: 'revenueSeries' }] */
  datasets: { label: L; path: string }[]
  /** series item shape: { period, value } */
  periodPath?: string
  valuePath?: string
}

export interface DashboardWidgetDef {
  id: DashboardWidgetId
  labelKey: string
  permission?: string
  defaultSize: { w: WidgetSpan; h: WidgetHeight }
  component: Component
  props?: Record<string, unknown>
}

const financeKpis: KpiField[] = [
  { key: 'cash', label: { id: 'Saldo Kas & Bank', en: 'Cash & Bank Balance' }, format: 'idr' },
  { key: 'receivable', label: { id: 'Piutang Berjalan', en: 'Receivables' }, format: 'idr', tone: 'warning' },
  { key: 'payable', label: { id: 'Utang Usaha', en: 'Payables' }, format: 'idr', tone: 'negative' },
  { key: 'revenueMtd', label: { id: 'Pendapatan (MTD)', en: 'Revenue (MTD)' }, format: 'idr', tone: 'positive' },
]

export const DASHBOARD_WIDGETS: Record<DashboardWidgetId, DashboardWidgetDef> = {
  'financial-overview': {
    id: 'financial-overview',
    labelKey: 'p11n.widgetFinancialOverview',
    permission: 'finance.gl.read',
    defaultSize: { w: 8, h: 'md' },
    component: KpiRowWidget,
    props: { config: { endpoint: 'finance/dashboard', queryKey: ['dashboard', 'finance'], kpis: financeKpis } satisfies KpiRowConfig },
  },
  'cash-flow': {
    id: 'cash-flow',
    labelKey: 'p11n.widgetCashFlow',
    permission: 'finance.gl.read',
    defaultSize: { w: 8, h: 'lg' },
    component: ChartWidget,
    props: {
      config: {
        endpoint: 'finance/dashboard',
        queryKey: ['dashboard', 'finance'],
        datasets: [
          { label: { id: 'Pendapatan', en: 'Revenue' }, path: 'revenueSeries' },
          { label: { id: 'Penerimaan Kas', en: 'Cash Receipts' }, path: 'receiptSeries' },
          { label: { id: 'Pembayaran', en: 'Payments' }, path: 'paymentSeries' },
        ],
      } satisfies ChartConfig,
    },
  },
  revenue: {
    id: 'revenue',
    labelKey: 'p11n.widgetRevenue',
    permission: 'bi.analytics.read',
    defaultSize: { w: 6, h: 'md' },
    component: KpiRowWidget,
    props: { config: { endpoint: 'bi/dashboard', queryKey: ['dashboard', 'bi'], kpis: [{ key: 'revenueYtd', label: { id: 'Pendapatan (YTD)', en: 'Revenue (YTD)' }, format: 'idr', tone: 'positive' }, { key: 'grossMargin', label: { id: 'Margin Kotor', en: 'Gross Margin' }, format: 'percent' }, { key: 'dso', label: { id: 'DSO', en: 'DSO' }, format: 'number', tone: 'warning' }] } satisfies KpiRowConfig },
  },
  receivable: {
    id: 'receivable',
    labelKey: 'p11n.widgetReceivable',
    permission: 'finance.gl.read',
    defaultSize: { w: 3, h: 'sm' },
    component: KpiRowWidget,
    props: { config: { endpoint: 'finance/dashboard', queryKey: ['dashboard', 'finance'], kpis: [{ key: 'receivable', label: { id: 'Piutang Berjalan', en: 'Receivables' }, format: 'idr', tone: 'warning' }] } satisfies KpiRowConfig },
  },
  payable: {
    id: 'payable',
    labelKey: 'p11n.widgetPayable',
    permission: 'finance.gl.read',
    defaultSize: { w: 3, h: 'sm' },
    component: KpiRowWidget,
    props: { config: { endpoint: 'finance/dashboard', queryKey: ['dashboard', 'finance'], kpis: [{ key: 'payable', label: { id: 'Utang Usaha', en: 'Payables' }, format: 'idr', tone: 'negative' }] } satisfies KpiRowConfig },
  },
  payments: {
    id: 'payments',
    labelKey: 'p11n.widgetPayments',
    permission: 'finance.gl.read',
    defaultSize: { w: 6, h: 'md' },
    component: ChartWidget,
    props: { config: { endpoint: 'finance/dashboard', queryKey: ['dashboard', 'finance'], datasets: [{ label: { id: 'Pembayaran', en: 'Payments' }, path: 'paymentSeries' }] } satisfies ChartConfig },
  },
  'inventory-summary': {
    id: 'inventory-summary',
    labelKey: 'p11n.widgetInventory',
    permission: 'inventory.item.read',
    defaultSize: { w: 6, h: 'md' },
    component: KpiRowWidget,
    props: {
      config: {
        endpoint: 'inventory/dashboard',
        queryKey: ['dashboard', 'inventory'],
        kpis: [
          { key: 'stockValue', label: { id: 'Nilai Persediaan', en: 'Stock Value' }, format: 'idr' },
          { key: 'itemCount', label: { id: 'Jumlah Item', en: 'Item Count' }, format: 'number' },
          { key: 'lowStock', label: { id: 'Stok Menipis', en: 'Low Stock' }, format: 'number', tone: 'warning' },
        ],
      } satisfies KpiRowConfig,
    },
  },
  'purchase-overview': {
    id: 'purchase-overview',
    labelKey: 'p11n.widgetPurchase',
    permission: 'procurement.po.read',
    defaultSize: { w: 6, h: 'md' },
    component: KpiRowWidget,
    props: {
      config: {
        endpoint: 'procurement/dashboard',
        queryKey: ['dashboard', 'procurement'],
        kpis: [
          { key: 'openPos', label: { id: 'PO Terbuka', en: 'Open POs' }, format: 'number' },
          { key: 'poValue', label: { id: 'Nilai PO', en: 'PO Value' }, format: 'idr' },
          { key: 'pendingReqs', label: { id: 'PR Menunggu', en: 'Pending PRs' }, format: 'number', tone: 'warning' },
        ],
      } satisfies KpiRowConfig,
    },
  },
  'sales-performance': {
    id: 'sales-performance',
    labelKey: 'p11n.widgetSales',
    permission: 'sales.so.read',
    defaultSize: { w: 6, h: 'md' },
    component: KpiRowWidget,
    props: {
      config: {
        endpoint: 'sales/dashboard',
        queryKey: ['dashboard', 'sales'],
        kpis: [
          { key: 'openOrders', label: { id: 'SO Terbuka', en: 'Open SOs' }, format: 'number' },
          { key: 'orderValue', label: { id: 'Nilai SO', en: 'SO Value' }, format: 'idr', tone: 'positive' },
          { key: 'pipelineValue', label: { id: 'Pipeline', en: 'Pipeline' }, format: 'idr' },
        ],
      } satisfies KpiRowConfig,
    },
  },
  'production-status': {
    id: 'production-status',
    labelKey: 'p11n.widgetProduction',
    permission: 'production.wo.read',
    defaultSize: { w: 6, h: 'md' },
    component: KpiRowWidget,
    props: {
      config: {
        endpoint: 'production/dashboard',
        queryKey: ['dashboard', 'production'],
        kpis: [
          { key: 'openWos', label: { id: 'WO Berjalan', en: 'Open WOs' }, format: 'number' },
          { key: 'completedMtd', label: { id: 'Selesai (MTD)', en: 'Completed (MTD)' }, format: 'number', tone: 'positive' },
          { key: 'scrapRate', label: { id: 'Scrap Rate', en: 'Scrap Rate' }, format: 'percent', tone: 'warning' },
        ],
      } satisfies KpiRowConfig,
    },
  },
  'hr-overview': {
    id: 'hr-overview',
    labelKey: 'p11n.widgetHr',
    permission: 'hcm.employee.read',
    defaultSize: { w: 6, h: 'md' },
    component: KpiRowWidget,
    props: {
      config: {
        endpoint: 'hcm/dashboard',
        queryKey: ['dashboard', 'hcm'],
        kpis: [
          { key: 'headcount', label: { id: 'Total Karyawan', en: 'Headcount' }, format: 'number' },
          { key: 'active', label: { id: 'Aktif', en: 'Active' }, format: 'number', tone: 'positive' },
          { key: 'onLeave', label: { id: 'Cuti', en: 'On Leave' }, format: 'number', tone: 'warning' },
        ],
      } satisfies KpiRowConfig,
    },
  },
  'project-progress': {
    id: 'project-progress',
    labelKey: 'p11n.widgetProjects',
    permission: 'project.project.read',
    defaultSize: { w: 6, h: 'md' },
    component: ProjectProgressWidget,
  },
  'approval-tasks': {
    id: 'approval-tasks',
    labelKey: 'p11n.widgetApprovals',
    permission: 'finance.journal.approve',
    defaultSize: { w: 4, h: 'md' },
    component: ApprovalTasksWidget,
  },
  'recent-activity': {
    id: 'recent-activity',
    labelKey: 'p11n.widgetRecentActivity',
    permission: 'finance.gl.read',
    defaultSize: { w: 4, h: 'md' },
    component: RecentActivityWidget,
  },
  'quick-links': {
    id: 'quick-links',
    labelKey: 'p11n.widgetQuickLinks',
    defaultSize: { w: 12, h: 'sm' },
    component: QuickLinksWidget,
  },
}

export const DASHBOARD_WIDGET_IDS = Object.keys(DASHBOARD_WIDGETS) as DashboardWidgetId[]

/** Legal column spans as literal Tailwind classes (JIT-safe). */
export const SPAN_CLASS: Record<WidgetSpan, string> = {
  3: 'lg:col-span-3',
  4: 'lg:col-span-4',
  6: 'lg:col-span-6',
  8: 'lg:col-span-8',
  12: 'lg:col-span-12',
}

export const SPAN_STEPS: WidgetSpan[] = [3, 4, 6, 8, 12]
export const HEIGHT_STEPS: WidgetHeight[] = ['sm', 'md', 'lg']
