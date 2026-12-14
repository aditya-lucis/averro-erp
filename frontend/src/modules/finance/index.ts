/** Averro Finance — module assembly (nav + bespoke routes). */
import { financeDocs } from './config'
import type { NavGroup } from '@/constants/navigation'
import type { RouteRecordRaw } from 'vue-router'

// Bespoke pages (lazy loaded — route-level code splitting)
const Dashboard = () => import('./pages/FinanceDashboard.vue')
const Coa = () => import('./pages/Coa.vue')
const GlInquiry = () => import('./pages/GlInquiry.vue')
const Periods = () => import('./pages/Periods.vue')
const Closing = () => import('./pages/Closing.vue')
const BankReconciliation = () => import('./pages/BankReconciliation.vue')
const TrialBalance = () => import('./pages/TrialBalance.vue')
const BalanceSheet = () => import('./pages/BalanceSheet.vue')
const ProfitLoss = () => import('./pages/ProfitLoss.vue')
const CashFlow = () => import('./pages/CashFlow.vue')
const TaxRates = () => import('./pages/TaxRates.vue')
const FakturPajak = () => import('./pages/FakturPajak.vue')
const EBupot = () => import('./pages/EBupot.vue')
const CreditLimits = () => import('./pages/CreditLimits.vue')

export const financeNav: NavGroup = {
  key: 'finance',
  label: 'nav.finance',
  icon: 'finance',
  to: '/finance',
  permission: 'finance.gl.read',
  children: [
    { key: 'f-dash', label: { id: 'Dasbor Keuangan', en: 'Finance Dashboard' }, to: '/finance', icon: 'dashboard' },
    { key: 'f-coa', label: { id: 'Bagan Akun', en: 'Chart of Accounts' }, to: '/finance/coa', icon: 'listChecks', permission: 'finance.coa.read' },
    { key: 'f-gl', label: { id: 'Buku Besar', en: 'General Ledger' }, to: '/finance/gl', icon: 'journal', permission: 'finance.gl.read' },
    { key: 'f-jv', label: { id: 'Jurnal Manual', en: 'Manual Journals' }, to: '/finance/journal-entries', icon: 'journal', permission: 'finance.journal.read' },
    { key: 'f-recv', label: { id: 'Faktur Penjualan (AR)', en: 'Sales Invoices (AR)' }, to: '/finance/customer-invoices', icon: 'receipt', permission: 'finance.ar.read' },
    { key: 'f-rcpt', label: { id: 'Penerimaan Kas', en: 'Customer Receipts' }, to: '/finance/customer-receipts', icon: 'banknote', permission: 'finance.receipt.read' },
    { key: 'f-bill', label: { id: 'Tagihan Pemasok (AP)', en: 'Vendor Bills (AP)' }, to: '/finance/vendor-bills', icon: 'file', permission: 'finance.ap.read' },
    { key: 'f-pay', label: { id: 'Pembayaran Pemasok', en: 'Vendor Payments' }, to: '/finance/vendor-payments', icon: 'wallet', permission: 'finance.payment.read' },
    { key: 'f-recon', label: { id: 'Rekonsiliasi Bank', en: 'Bank Reconciliation' }, to: '/finance/bank-reconciliation', icon: 'scale', permission: 'finance.reconciliation.read' },
    { key: 'f-credit', label: { id: 'Limit Kredit', en: 'Credit Limits' }, to: '/finance/credit-limits', icon: 'card', permission: 'finance.credit_limit.read' },
    { key: 'f-asset', label: { id: 'Aset Tetap', en: 'Fixed Assets' }, to: '/finance/fixed-assets', icon: 'building', permission: 'finance.asset.read' },
    { key: 'f-budget', label: { id: 'Anggaran', en: 'Budgets' }, to: '/finance/budgets', icon: 'piggy', permission: 'finance.budget.read' },
    { key: 'f-period', label: { id: 'Periode Fiskal', en: 'Fiscal Periods' }, to: '/finance/periods', icon: 'calendar', permission: 'finance.period.read' },
    { key: 'f-close', label: { id: 'Tutup Buku', en: 'Financial Closing' }, to: '/finance/closing', icon: 'clipboardCheck', permission: 'finance.closing.read' },
    { key: 'f-tb', label: { id: 'Neraca Saldo', en: 'Trial Balance' }, to: '/finance/reports/trial-balance', icon: 'spreadsheet', permission: 'finance.report.read' },
    { key: 'f-bs', label: { id: 'Neraca', en: 'Balance Sheet' }, to: '/finance/reports/balance-sheet', icon: 'spreadsheet', permission: 'finance.report.read' },
    { key: 'f-pl', label: { id: 'Laba Rugi', en: 'Profit & Loss' }, to: '/finance/reports/profit-loss', icon: 'spreadsheet', permission: 'finance.report.read' },
    { key: 'f-cf', label: { id: 'Arus Kas', en: 'Cash Flow' }, to: '/finance/reports/cash-flow', icon: 'spreadsheet', permission: 'finance.report.read' },
    { key: 'f-taxrate', label: { id: 'Tarif & Kode Pajak', en: 'Tax Rates & Codes' }, to: '/finance/tax/rates', icon: 'percent', permission: 'tax.rate.read' },
    { key: 'f-faktur', label: { id: 'Faktur Pajak', en: 'Tax Invoices' }, to: '/finance/tax/faktur', icon: 'file', permission: 'tax.faktur.read' },
    { key: 'f-ebupot', label: { id: 'e-Bupot', en: 'e-Bupot' }, to: '/finance/tax/ebupot', icon: 'receipt', permission: 'tax.ebupot.read' },
  ],
}

export const financeBespokeRoutes: RouteRecordRaw[] = [
  { path: '/finance', name: 'finance-dashboard', component: Dashboard, meta: { crumb: { id: 'Keuangan', en: 'Finance' }, permission: 'finance.gl.read' } },
  { path: '/finance/coa', name: 'finance-coa', component: Coa, meta: { crumb: { id: 'Bagan Akun', en: 'Chart of Accounts' }, permission: 'finance.coa.read' } },
  { path: '/finance/gl', name: 'finance-gl', component: GlInquiry, meta: { crumb: { id: 'Buku Besar', en: 'General Ledger' }, permission: 'finance.gl.read' } },
  { path: '/finance/periods', name: 'finance-periods', component: Periods, meta: { crumb: { id: 'Periode Fiskal', en: 'Fiscal Periods' }, permission: 'finance.period.read' } },
  { path: '/finance/closing', name: 'finance-closing', component: Closing, meta: { crumb: { id: 'Tutup Buku', en: 'Financial Closing' }, permission: 'finance.closing.read' } },
  { path: '/finance/bank-reconciliation', name: 'finance-recon', component: BankReconciliation, meta: { crumb: { id: 'Rekonsiliasi Bank', en: 'Bank Reconciliation' }, permission: 'finance.reconciliation.read' } },
  { path: '/finance/credit-limits', name: 'finance-credit', component: CreditLimits, meta: { crumb: { id: 'Limit Kredit', en: 'Credit Limits' }, permission: 'finance.credit_limit.read' } },
  { path: '/finance/reports/trial-balance', name: 'finance-tb', component: TrialBalance, meta: { crumb: { id: 'Neraca Saldo', en: 'Trial Balance' }, permission: 'finance.report.read' } },
  { path: '/finance/reports/balance-sheet', name: 'finance-bs', component: BalanceSheet, meta: { crumb: { id: 'Neraca', en: 'Balance Sheet' }, permission: 'finance.report.read' } },
  { path: '/finance/reports/profit-loss', name: 'finance-pl', component: ProfitLoss, meta: { crumb: { id: 'Laba Rugi', en: 'Profit & Loss' }, permission: 'finance.report.read' } },
  { path: '/finance/reports/cash-flow', name: 'finance-cf', component: CashFlow, meta: { crumb: { id: 'Arus Kas', en: 'Cash Flow' }, permission: 'finance.report.read' } },
  { path: '/finance/tax/rates', name: 'finance-taxrates', component: TaxRates, meta: { crumb: { id: 'Tarif Pajak', en: 'Tax Rates' }, permission: 'tax.rate.read' } },
  { path: '/finance/tax/faktur', name: 'finance-faktur', component: FakturPajak, meta: { crumb: { id: 'Faktur Pajak', en: 'Tax Invoices' }, permission: 'tax.faktur.read' } },
  { path: '/finance/tax/ebupot', name: 'finance-ebupot', component: EBupot, meta: { crumb: { id: 'e-Bupot', en: 'e-Bupot' }, permission: 'tax.ebupot.read' } },
]

export const financeModule = {
  key: 'finance',
  nav: financeNav,
  bespokeRoutes: financeBespokeRoutes,
  docs: financeDocs,
}
