/**
 * Module registry — single source for document types, navigation and routes.
 * Generic document routes are generated from DocTypeDefs; bespoke routes
 * come from each module index.
 */
import type { RouteRecordRaw } from 'vue-router'
import type { DocTypeDef } from '@/types'
import type { NavGroup } from '@/constants/navigation'
import { financeModule } from './finance'
// Modules added incrementally as they are implemented:
import { procurementModule } from './procurement'
import { inventoryModule } from './inventory'
import { salesModule } from './sales'
import { productionModule } from './production'
import { hcmModule } from './hcm'
import { projectModule } from './project'
import { biModule } from './bi'

export interface ModuleDef {
  key: string
  nav: NavGroup
  bespokeRoutes: RouteRecordRaw[]
  docs: DocTypeDef[]
}

export const modules: ModuleDef[] = [
  financeModule,
  procurementModule,
  inventoryModule,
  salesModule,
  productionModule,
  hcmModule,
  projectModule,
  biModule,
]

/* ── Document registry ─────────────────────────────────────────────── */

const allDocs: DocTypeDef[] = modules.flatMap((m) => m.docs)

export function docRegistryList(): DocTypeDef[] {
  return allDocs
}

export function docRegistryGet(key: string): DocTypeDef {
  const def = allDocs.find((d) => d.key === key)
  if (!def) throw new Error(`Unknown document type: ${key}`)
  return def
}

/* ── Generic routes from document definitions ───────────────────────── */

const DocumentListPage = () => import('@/components/domain/DocumentListPage.vue')
const DocumentDetailPage = () => import('@/components/domain/DocumentDetailPage.vue')
const DocumentFormPage = () => import('@/components/domain/DocumentFormPage.vue')

export function docRoutes(def: DocTypeDef): RouteRecordRaw[] {
  const base = `/${def.routePath}`
  const meta = { docKey: def.key, crumb: def.title }
  return [
    {
      path: base,
      name: `${def.key}-list`,
      component: DocumentListPage,
      meta: { ...meta, permission: `${def.permissionBase}.read` },
    },
    {
      path: `${base}/new`,
      name: `${def.key}-new`,
      component: DocumentFormPage,
      meta: { ...meta, permission: `${def.permissionBase}.create` },
    },
    {
      path: `${base}/:id`,
      name: `${def.key}-detail`,
      component: DocumentDetailPage,
      meta: { ...meta, permission: `${def.permissionBase}.read` },
    },
    {
      path: `${base}/:id/edit`,
      name: `${def.key}-edit`,
      component: DocumentFormPage,
      meta: { ...meta, permission: `${def.permissionBase}.create` },
    },
  ]
}

export const genericDocRoutes: RouteRecordRaw[] = allDocs.flatMap(docRoutes)

/* ── Navigation ──────────────────────────────────────────────────────── */

const homeNav: NavGroup = {
  key: 'home',
  label: 'nav.dashboard',
  icon: 'dashboard',
  to: '/',
  permission: 'hcm.ess.read',
  children: [
    { key: 'h-home', label: 'nav.home', to: '/', icon: 'dashboard' },
    { key: 'h-approval', label: { id: 'Kotak Persetujuan', en: 'Approval Inbox' }, to: '/approvals', icon: 'clipboardCheck', permission: 'finance.journal.approve' },
    { key: 'h-notif', label: { id: 'Notifikasi', en: 'Notifications' }, to: '/notifications', icon: 'bell' },
    { key: 'h-profile', label: { id: 'Profil Saya', en: 'My Profile' }, to: '/profile', icon: 'user' },
  ],
}

export const navGroups: NavGroup[] = [
  homeNav,
  ...modules.map((m) => m.nav),
  {
    key: 'wisdom',
    label: 'nav.wisdom',
    icon: 'wisdom',
    to: '/ai/assistant',
    permission: 'ai.assistant.use',
    children: [
      { key: 'w-assistant', label: { id: 'Asisten AI', en: 'AI Assistant' }, to: '/ai/assistant', icon: 'chat' },
      { key: 'w-insights', label: { id: 'Insight & Anomali', en: 'Insights & Anomalies' }, to: '/ai/insights', icon: 'bulb', permission: 'ai.insight.read' },
      { key: 'w-ocr', label: { id: 'OCR Dokumen', en: 'OCR Documents' }, to: '/ai/ocr', icon: 'scan', permission: 'ai.ocr.use' },
      { key: 'w-usage', label: { id: 'Pemakaian & Biaya', en: 'Usage & Cost' }, to: '/ai/usage', icon: 'gauge', permission: 'ai.usage.read' },
      { key: 'w-history', label: { id: 'Riwayat Tugas AI', en: 'AI Task History' }, to: '/ai/history', icon: 'history', permission: 'ai.history.read' },
      { key: 'w-providers', label: { id: 'Provider LLM', en: 'LLM Providers' }, to: '/ai/admin/providers', icon: 'cpu', permission: 'ai.provider.read' },
      { key: 'w-models', label: { id: 'Routing Model', en: 'Model Routing' }, to: '/ai/admin/models', icon: 'gitBranch', permission: 'ai.model.read' },
      { key: 'w-prompts', label: { id: 'Prompt', en: 'Prompts' }, to: '/ai/admin/prompts', icon: 'file', permission: 'ai.prompt.read' },
      { key: 'w-workflows', label: { id: 'Workflow LangGraph', en: 'LangGraph Workflows' }, to: '/ai/admin/workflows', icon: 'gitBranch', permission: 'ai.workflow.read' },
      { key: 'w-versions', label: { id: 'Versi Konfigurasi', en: 'Config Versions' }, to: '/ai/admin/versions', icon: 'history', permission: 'ai.version.read' },
      { key: 'w-audit', label: { id: 'Audit AI', en: 'AI Audit' }, to: '/ai/admin/audit', icon: 'shield', permission: 'ai.audit.read' },
    ],
  },
  {
    key: 'admin',
    label: 'nav.admin',
    icon: 'admin',
    to: '/admin',
    permission: 'admin.health.read',
    children: [
      { key: 'a-health', label: { id: 'Kesehatan Sistem', en: 'System Health' }, to: '/admin', icon: 'activity' },
      { key: 'a-org', label: { id: 'Organisasi', en: 'Organizations' }, to: '/admin/organizations', icon: 'building', permission: 'admin.company.read' },
      { key: 'a-users', label: { id: 'Pengguna', en: 'Users' }, to: '/admin/users', icon: 'user', permission: 'admin.user.read' },
      { key: 'a-roles', label: { id: 'Peran', en: 'Roles' }, to: '/admin/roles', icon: 'shield', permission: 'admin.role.read' },
      { key: 'a-perms', label: { id: 'Matriks Izin', en: 'Permission Matrix' }, to: '/admin/permissions', icon: 'listChecks', permission: 'admin.permission.read' },
      { key: 'a-appr', label: { id: 'Matriks Approval', en: 'Approval Matrix' }, to: '/admin/approval-matrix', icon: 'clipboardCheck', permission: 'admin.approval_matrix.read' },
      { key: 'a-sod', label: { id: 'Segregation of Duties', en: 'Segregation of Duties' }, to: '/admin/sod', icon: 'scale', permission: 'admin.sod.read' },
      { key: 'a-num', label: { id: 'Penomoran Dokumen', en: 'Numbering' }, to: '/admin/numbering', icon: 'listChecks', permission: 'admin.numbering.read' },
      { key: 'a-cur', label: { id: 'Mata Uang', en: 'Currencies' }, to: '/admin/currencies', icon: 'coins', permission: 'admin.currency.read' },
      { key: 'a-loc', label: { id: 'Lokalisasi', en: 'Localization' }, to: '/admin/localization', icon: 'globe', permission: 'admin.localization.read' },
      { key: 'a-int', label: { id: 'Integrasi', en: 'Integrations' }, to: '/admin/integrations', icon: 'plug', permission: 'admin.integration.read' },
      { key: 'a-web', label: { id: 'Webhook', en: 'Webhooks' }, to: '/admin/webhooks', icon: 'webhook', permission: 'admin.webhook.read' },
      { key: 'a-api', label: { id: 'API Key', en: 'API Keys' }, to: '/admin/api-keys', icon: 'key', permission: 'admin.api.read' },
      { key: 'a-notif', label: { id: 'Notifikasi & Email', en: 'Notifications & Email' }, to: '/admin/notifications', icon: 'bell', permission: 'admin.notification.update' },
      { key: 'a-audit', label: { id: 'Log Audit', en: 'Audit Logs' }, to: '/admin/audit-logs', icon: 'history', permission: 'admin.audit.read' },
      { key: 'a-login', label: { id: 'Riwayat Login', en: 'Login History' }, to: '/admin/login-history', icon: 'lock', permission: 'admin.login_history.read' },
      { key: 'a-sess', label: { id: 'Sesi Aktif', en: 'Active Sessions' }, to: '/admin/sessions', icon: 'timer', permission: 'admin.session.read' },
      { key: 'a-feat', label: { id: 'Feature Flag', en: 'Feature Flags' }, to: '/admin/features', icon: 'flag', permission: 'admin.feature.read' },
    ],
  },
]
