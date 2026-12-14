/**
 * Auth store — session, permissions, companies, company switching.
 * Frontend auth is a UX affordance; the FastAPI backend enforces everything.
 */
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { api } from '@/api'
import { BUILTIN_ROLES, hasPermission } from '@/constants/permissions'

export interface CompanyRef {
  id: string
  code: string
  name: string
  isDefault?: boolean
}

export interface SessionUser {
  id: string
  name: string
  email: string
  role: string
  roleLabel: { id: string; en: string }
  title: string
  avatarInitials: string
}

const SESSION_KEY = 'averro.session'
const USER_KEY = 'averro.user'
const COMPANY_KEY = 'averro.companyId'
const PERMS_KEY = 'averro.permissions'

function restore(): { user: SessionUser | null; permissions: string[]; companies: CompanyRef[]; companyId: string | null } {
  try {
    const user = localStorage.getItem(USER_KEY) ? (JSON.parse(localStorage.getItem(USER_KEY)!) as SessionUser) : null
    const permissions = localStorage.getItem(PERMS_KEY) ? (JSON.parse(localStorage.getItem(PERMS_KEY)!) as string[]) : []
    const companies = localStorage.getItem('averro.companies') ? (JSON.parse(localStorage.getItem('averro.companies')!) as CompanyRef[]) : []
    const companyId = localStorage.getItem(COMPANY_KEY)
    return { user, permissions, companies, companyId }
  } catch {
    return { user: null, permissions: [], companies: [], companyId: null }
  }
}

export const useAuthStore = defineStore('auth', () => {
  const initial = restore()
  const user = ref<SessionUser | null>(initial.user)
  const permissions = ref<string[]>(initial.permissions)
  const companies = ref<CompanyRef[]>(initial.companies)
  const companyId = ref<string | null>(initial.companyId ?? initial.companies.find((c) => c.isDefault)?.id ?? initial.companies[0]?.id ?? null)
  const loginError = ref<string | null>(null)
  const loading = ref(false)

  const isAuthenticated = computed(() => Boolean(user.value && localStorage.getItem(SESSION_KEY)))
  const company = computed(() => companies.value.find((c) => c.id === companyId.value) ?? null)
  const roleLabel = computed(() => {
    const key = user.value?.role
    if (!key) return null
    return BUILTIN_ROLES[key]?.label ?? user.value!.roleLabel ?? null
  })

  watch(companyId, (v) => {
    if (v) localStorage.setItem(COMPANY_KEY, v)
  })

  function can(required: string | string[]): boolean {
    return hasPermission(permissions.value, required)
  }

  async function login(email: string, password: string) {
    loading.value = true
    loginError.value = null
    try {
      const res = await api.post<{ access_token: string; refresh_token: string; user: SessionUser; permissions: string[]; companies: CompanyRef[] }>('iam/auth/login', { body: { email, password } })
      user.value = res.user
      permissions.value = res.permissions
      companies.value = res.companies
      companyId.value = res.companies.find((c) => c.isDefault)?.id ?? res.companies[0]?.id ?? null
      localStorage.setItem(USER_KEY, JSON.stringify(res.user))
      localStorage.setItem(PERMS_KEY, JSON.stringify(res.permissions))
      localStorage.setItem('averro.companies', JSON.stringify(res.companies))
      localStorage.setItem('averro.refreshToken', res.refresh_token)
      return true
    } catch (e) {
      loginError.value = (e as { detail?: string; title?: string }).detail ?? (e as { title?: string }).title ?? 'Login gagal'
      return false
    } finally {
      loading.value = false
    }
  }

  async function logout() {
    try {
      await api.post('iam/auth/logout', {})
    } catch {
      /* ignore — mock mode may already be cleared */
    }
    user.value = null
    permissions.value = []
    companies.value = []
    companyId.value = null
    for (const k of [SESSION_KEY, USER_KEY, PERMS_KEY, COMPANY_KEY, 'averro.companies', 'averro.refreshToken']) {
      localStorage.removeItem(k)
    }
  }

  function switchCompany(id: string) {
    if (companies.value.some((c) => c.id === id)) companyId.value = id
  }

  return { user, permissions, companies, companyId, company, roleLabel, isAuthenticated, loginError, loading, login, logout, switchCompany, can }
})
