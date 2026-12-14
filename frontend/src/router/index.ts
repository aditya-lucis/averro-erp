import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { genericDocRoutes, modules } from '@/modules/registry'
import { hasPermission } from '@/constants/permissions'

/* Lazy views — route-level code splitting */
const Login = () => import('@/views/auth/Login.vue')
const Dashboard = () => import('@/views/common/Dashboard.vue')
const ApprovalInbox = () => import('@/views/common/ApprovalInbox.vue')
const NotificationsPage = () => import('@/views/common/NotificationsPage.vue')
const Profile = () => import('@/views/common/Profile.vue')
const GlobalSearch = () => import('@/views/common/GlobalSearch.vue')
const Settings = () => import('@/views/common/Settings.vue')
const Forbidden = () => import('@/views/common/Forbidden.vue')
const NotFound = () => import('@/views/common/NotFound.vue')

/* Wisdom Engine AI + Administration routes */
const aiRoutes = [
  { path: '/ai/assistant', name: 'ai-assistant', component: () => import('@/ai/pages/Assistant.vue'), meta: { crumb: { id: 'Wisdom Engine', en: 'Wisdom Engine' }, permission: 'ai.assistant.use' } },
  { path: '/ai/insights', name: 'ai-insights', component: () => import('@/ai/pages/Insights.vue'), meta: { crumb: { id: 'Wisdom Engine', en: 'Wisdom Engine' }, permission: 'ai.insight.read' } },
  { path: '/ai/ocr', name: 'ai-ocr', component: () => import('@/ai/pages/Ocr.vue'), meta: { crumb: { id: 'Wisdom Engine', en: 'Wisdom Engine' }, permission: 'ai.ocr.use' } },
  { path: '/ai/usage', name: 'ai-usage', component: () => import('@/ai/pages/Usage.vue'), meta: { crumb: { id: 'Wisdom Engine', en: 'Wisdom Engine' }, permission: 'ai.usage.read' } },
  { path: '/ai/history', name: 'ai-history', component: () => import('@/ai/pages/History.vue'), meta: { crumb: { id: 'Wisdom Engine', en: 'Wisdom Engine' }, permission: 'ai.history.read' } },
  { path: '/ai/admin/providers', name: 'ai-providers', component: () => import('@/ai/pages/Providers.vue'), meta: { crumb: { id: 'Konfigurasi AI', en: 'AI Configuration' }, permission: 'ai.provider.read' } },
  { path: '/ai/admin/models', name: 'ai-models', component: () => import('@/ai/pages/ModelRouting.vue'), meta: { crumb: { id: 'Konfigurasi AI', en: 'AI Configuration' }, permission: 'ai.model.read' } },
  { path: '/ai/admin/prompts', name: 'ai-prompts', component: () => import('@/ai/pages/Prompts.vue'), meta: { crumb: { id: 'Konfigurasi AI', en: 'AI Configuration' }, permission: 'ai.prompt.read' } },
  { path: '/ai/admin/workflows', name: 'ai-workflows', component: () => import('@/ai/pages/Workflows.vue'), meta: { crumb: { id: 'Konfigurasi AI', en: 'AI Configuration' }, permission: 'ai.workflow.read' } },
  { path: '/ai/admin/versions', name: 'ai-versions', component: () => import('@/ai/pages/Versions.vue'), meta: { crumb: { id: 'Konfigurasi AI', en: 'AI Configuration' }, permission: 'ai.version.read' } },
  { path: '/ai/admin/audit', name: 'ai-audit', component: () => import('@/ai/pages/AiAudit.vue'), meta: { crumb: { id: 'Konfigurasi AI', en: 'AI Configuration' }, permission: 'ai.audit.read' } },
]

const adminRoutes = [
  { path: '/admin', name: 'admin-home', component: () => import('@/admin/pages/SystemHealth.vue'), meta: { crumb: { id: 'Administrasi', en: 'Administration' }, permission: 'admin.health.read' } },
  { path: '/admin/organizations', name: 'admin-org', component: () => import('@/admin/pages/Organizations.vue'), meta: { crumb: { id: 'Administrasi', en: 'Administration' }, permission: 'admin.company.read' } },
  { path: '/admin/users', name: 'admin-users', component: () => import('@/admin/pages/Users.vue'), meta: { crumb: { id: 'Administrasi', en: 'Administration' }, permission: 'admin.user.read' } },
  { path: '/admin/roles', name: 'admin-roles', component: () => import('@/admin/pages/Roles.vue'), meta: { crumb: { id: 'Administrasi', en: 'Administration' }, permission: 'admin.role.read' } },
  { path: '/admin/permissions', name: 'admin-perms', component: () => import('@/admin/pages/PermissionMatrix.vue'), meta: { crumb: { id: 'Administrasi', en: 'Administration' }, permission: 'admin.permission.read' } },
  { path: '/admin/approval-matrix', name: 'admin-appr', component: () => import('@/admin/pages/ApprovalMatrix.vue'), meta: { crumb: { id: 'Administrasi', en: 'Administration' }, permission: 'admin.approval_matrix.read' } },
  { path: '/admin/sod', name: 'admin-sod', component: () => import('@/admin/pages/Sod.vue'), meta: { crumb: { id: 'Administrasi', en: 'Administration' }, permission: 'admin.sod.read' } },
  { path: '/admin/numbering', name: 'admin-numbering', component: () => import('@/admin/pages/Numbering.vue'), meta: { crumb: { id: 'Administrasi', en: 'Administration' }, permission: 'admin.numbering.read' } },
  { path: '/admin/currencies', name: 'admin-currencies', component: () => import('@/admin/pages/Currencies.vue'), meta: { crumb: { id: 'Administrasi', en: 'Administration' }, permission: 'admin.currency.read' } },
  { path: '/admin/localization', name: 'admin-localization', component: () => import('@/admin/pages/Localization.vue'), meta: { crumb: { id: 'Administrasi', en: 'Administration' }, permission: 'admin.localization.read' } },
  { path: '/admin/integrations', name: 'admin-integrations', component: () => import('@/admin/pages/Integrations.vue'), meta: { crumb: { id: 'Administrasi', en: 'Administration' }, permission: 'admin.integration.read' } },
  { path: '/admin/webhooks', name: 'admin-webhooks', component: () => import('@/admin/pages/Webhooks.vue'), meta: { crumb: { id: 'Administrasi', en: 'Administration' }, permission: 'admin.webhook.read' } },
  { path: '/admin/api-keys', name: 'admin-apikeys', component: () => import('@/admin/pages/ApiKeys.vue'), meta: { crumb: { id: 'Administrasi', en: 'Administration' }, permission: 'admin.api.read' } },
  { path: '/admin/notifications', name: 'admin-notif', component: () => import('@/admin/pages/NotificationSettings.vue'), meta: { crumb: { id: 'Administrasi', en: 'Administration' }, permission: 'admin.notification.update' } },
  { path: '/admin/audit-logs', name: 'admin-audit', component: () => import('@/admin/pages/AuditLogs.vue'), meta: { crumb: { id: 'Administrasi', en: 'Administration' }, permission: 'admin.audit.read' } },
  { path: '/admin/login-history', name: 'admin-login', component: () => import('@/admin/pages/LoginHistory.vue'), meta: { crumb: { id: 'Administrasi', en: 'Administration' }, permission: 'admin.login_history.read' } },
  { path: '/admin/sessions', name: 'admin-sessions', component: () => import('@/admin/pages/Sessions.vue'), meta: { crumb: { id: 'Administrasi', en: 'Administration' }, permission: 'admin.session.read' } },
  { path: '/admin/features', name: 'admin-features', component: () => import('@/admin/pages/FeatureFlags.vue'), meta: { crumb: { id: 'Administrasi', en: 'Administration' }, permission: 'admin.feature.read' } },
]

const AppShell = () => import('@/layouts/AppShell.vue')

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: Login, meta: { public: true } },
    {
      path: '/',
      component: AppShell,
      children: [
        { path: '', name: 'dashboard', component: Dashboard, meta: { crumb: 'nav.dashboard' } },
        { path: '/approvals', name: 'approvals', component: ApprovalInbox, meta: { crumb: { id: 'Kotak Persetujuan', en: 'Approval Inbox' } } },
        { path: '/notifications', name: 'notifications', component: NotificationsPage, meta: { crumb: { id: 'Notifikasi', en: 'Notifications' } } },
        { path: '/profile', name: 'profile', component: Profile, meta: { crumb: { id: 'Profil Saya', en: 'My Profile' } } },
        { path: '/search', name: 'search', component: GlobalSearch, meta: { crumb: { id: 'Pencarian', en: 'Search' } } },
        { path: '/settings/appearance', name: 'settings-appearance', component: Settings, meta: { crumb: { id: 'Tampilan & Personalisasi', en: 'Appearance & Personalization' } } },
        { path: '/403', name: 'forbidden', component: Forbidden, meta: { crumb: { id: 'Akses Ditolak', en: 'Access Denied' } } },
        // Generic config-driven document routes (list/detail/new/edit)
        ...genericDocRoutes,
        // Bespoke module routes
        ...modules.flatMap((m) => m.bespokeRoutes),
        // Wisdom Engine AI
        ...aiRoutes,
        // Administration
        ...adminRoutes,
      ],
    },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFound, meta: { public: true } },
  ],
})

/* Route guards — frontend authorization is UX-only; backend enforces. */
router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.public) return true
  if (!auth.isAuthenticated) return { name: 'login', query: { redirect: to.fullPath } }
  const permission = to.meta.permission as string | undefined
  if (permission && !hasPermission(auth.permissions, permission)) {
    return { name: 'forbidden', query: { from: to.fullPath } }
  }
  return true
})

router.afterEach((to) => {
  const title = (to.meta.crumb as unknown) as { id?: string } | string | undefined
  const label = typeof title === 'string' ? title : title?.id
  document.title = label ? `${label} · Averro ERP Suite` : 'Averro ERP Suite'
})

export default router
