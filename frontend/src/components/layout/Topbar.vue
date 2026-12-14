<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/vue'
import { Bell, ChevronDown, LogOut, Menu as MenuIcon, Monitor, Moon, PanelRight, Search, Sun, User, Languages, Check } from 'lucide-vue-next'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { api } from '@/api'
import { useAuthStore } from '@/stores/auth'
import { usePersonalizationStore } from '@/personalization/store'
import { setLocale } from '@/i18n'
import { timeAgo } from '@/utils/format'
import Breadcrumb from '@/components/ui/Breadcrumb.vue'
import Icon from '@/components/ui/Icon.vue'
import WorkspaceMenu from '@/components/layout/WorkspaceMenu.vue'
import { navGroups } from '@/modules/registry'
import { THEME_PRESETS } from '@/theme/presets'
import type { Crumb } from '@/components/ui/Breadcrumb.vue'
import type { L, NotificationItem } from '@/types'

const emit = defineEmits<{ (e: 'toggle-sidebar'): void }>()

const route = useRoute()
const router = useRouter()
const { t, te, locale } = useI18n()
const auth = useAuthStore()
const prefs = usePersonalizationStore()
const qc = useQueryClient()

/* Notifications */
const { data: notifData, refetch: refetchNotifs } = useQuery({
  queryKey: ['notifications'],
  queryFn: () => api.get<{ items: NotificationItem[]; unread: number }>('notifications'),
  refetchInterval: 60_000,
})
const unread = computed(() => notifData.value?.unread ?? 0)

async function markAllRead() {
  await api.post('notifications/read-all', {})
  await refetchNotifs()
}

function notifLabel(item: NotificationItem): { title: string; body: string } {
  const l = (x: L) => (locale.value === 'id' ? x.id : x.en)
  return { title: l(item.title), body: l(item.body) }
}

const notifClass: Record<string, string> = {
  approval: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  info: 'bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300',
  warning: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
  ai: 'bg-gold-100 text-gold-700 dark:bg-gold-950 dark:text-gold-300',
}

/* Company switch */
function switchCompany(id: string) {
  auth.switchCompany(id)
  qc.invalidateQueries()
  router.go(0)
}

/* Breadcrumbs from route meta (via the shared Breadcrumb component) */
const breadcrumbs = computed<Crumb[]>(() => {
  const out: Crumb[] = []
  for (const m of route.matched) {
    const meta = m.meta as { crumb?: L | string }
    if (!meta.crumb) continue
    const label = typeof meta.crumb === 'string' ? (te(meta.crumb) ? t(meta.crumb) : meta.crumb) : locale.value === 'id' ? meta.crumb.id : meta.crumb.en
    out.push({ label, to: m.path.includes(':') ? undefined : m.path })
  }
  const docNumber = route.params.id as string | undefined
  if (docNumber) out.push({ label: docNumber })
  return out
})

/* Fiscal period context */
const period = ref(localStorage.getItem('averro.period') || new Date().toISOString().slice(0, 7))
watch(period, (v) => localStorage.setItem('averro.period', v))

/* Personalization: navbar shortcuts (resolved to nav items) */
const shortcuts = computed(() => {
  const out: { key: string; label: string; to: string; icon?: string }[] = []
  for (const key of prefs.config.navbar.shortcuts) {
    const hit = allNavItems.value.find((i) => i.key === key)
    if (hit && (!hit.permission || auth.can(hit.permission))) {
      out.push({ key: hit.key, label: hit.label, to: hit.to, icon: hit.icon })
    }
  }
  return out
})

/* Flat nav item pool for shortcut resolution (labels pre-localized). */
const allNavItems = computed(() => {
  const out: { key: string; label: string; to: string; icon?: string; permission?: string }[] = []
  for (const g of navGroupsFlat.value) {
    out.push({ key: g.key, label: g.label, to: g.to, icon: g.icon, permission: g.permission })
    for (const c of g.children) out.push({ key: c.key, label: c.label, to: c.to, icon: c.icon, permission: c.permission })
  }
  return out
})

const navGroupsFlat = computed(() =>
  navGroups.map((g) => ({
    key: g.key,
    label: labelOf(g),
    to: g.to,
    icon: g.icon,
    permission: g.permission,
    children: g.children.map((c) => ({ key: c.key, label: labelOf(c), to: c.to, icon: c.icon, permission: c.permission })),
  })),
)

function labelOf(item: { label: L | string }): string {
  if (typeof item.label === 'string') return te(item.label) ? t(item.label) : item.label
  return locale.value === 'id' ? item.label.id : item.label.en
}

/* Theme presets for the quick theme menu */
const presetList = computed(() => [
  { id: 'system' as const, label: t('app.system'), icon: Monitor },
  ...THEME_PRESETS.map((p) => ({ id: p.id, label: locale.value === 'id' ? p.label.id : p.label.en, icon: p.kind === 'dark' ? Moon : Sun })),
])
</script>

<template>
  <header class="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-slate-200 bg-white/85 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/85">
    <!-- Mobile hamburger (drawer for every layout) -->
    <button type="button" class="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden" @click="emit('toggle-sidebar')" aria-label="Buka navigasi">
      <MenuIcon :size="18" />
    </button>

    <!-- Breadcrumbs (shared component) -->
    <Breadcrumb :items="breadcrumbs" class="hidden md:flex" />

    <!-- Navbar quick shortcuts (user-configured) -->
    <div class="hidden items-center gap-0.5 xl:flex">
      <RouterLink
        v-for="s in shortcuts" :key="s.key" :to="s.to"
        class="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 2xl:px-2.5"
        :title="s.label">
        <Icon v-if="s.icon" :name="s.icon" :size="14" class="text-slate-400 dark:text-slate-500" />
        <span class="hidden truncate 2xl:inline">{{ s.label }}</span>
      </RouterLink>
    </div>

    <div class="flex-1" />

    <!-- Global search / command palette trigger -->
    <button type="button"
      class="hidden w-48 items-center gap-2 rounded-lg border-0 bg-slate-100 px-3 py-1.5 text-sm text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 xl:flex 2xl:w-64"
      @click="$router.push('/search')" :aria-label="t('app.search')">
      <Search :size="15" />
      <span class="flex-1 truncate text-left">{{ t('app.search') }}</span>
      <kbd class="rounded border border-slate-300 bg-white px-1.5 text-[10px] font-semibold text-slate-400 dark:border-slate-600 dark:bg-slate-900">Ctrl K</kbd>
    </button>

    <!-- Mock badge -->
    <span :title="t('app.mockNoticeBody')"
      class="hidden items-center gap-1.5 rounded-md bg-amber-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-amber-800 ring-1 ring-inset ring-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-800 xl:inline-flex">
      <span class="size-1.5 animate-pulse rounded-full bg-amber-500" aria-hidden="true" />
      {{ t('app.mockBadge') }}
    </span>

    <!-- Fiscal period (≥ xl only — width budget on 1280–1440px laptops) -->
    <label class="hidden items-center gap-1.5 xl:flex" :title="t('app.fiscalPeriod')">
      <input type="month" v-model="period"
        class="rounded-lg border-0 bg-slate-100 px-2.5 py-1.5 text-xs text-slate-600 ring-1 ring-inset ring-transparent hover:ring-slate-300 focus:ring-2 focus:ring-primary-500 dark:bg-slate-800 dark:text-slate-300"
        :aria-label="t('app.fiscalPeriod')" />
    </label>

    <!-- Company selector -->
    <Menu as="div" class="relative hidden sm:block">
      <MenuButton class="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        :aria-label="t('app.switchCompany')">
        <span class="flex size-6 items-center justify-center rounded-md bg-primary-700 text-[10px] font-bold text-onbrand">{{ auth.company?.code }}</span>
        <span class="hidden max-w-32 truncate font-medium xl:block">{{ auth.company?.name }}</span>
        <ChevronDown :size="13" class="text-slate-400" />
      </MenuButton>
      <MenuItems class="absolute right-0 z-40 mt-2 w-72 rounded-xl bg-white p-1.5 shadow-pop ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
        <p class="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{{ t('app.switchCompany') }}</p>
        <MenuItem v-for="c in auth.companies" :key="c.id" v-slot="{ active }">
          <button type="button" :class="['flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left', active ? 'bg-slate-100 dark:bg-slate-800' : '']" @click="switchCompany(c.id)">
            <span :class="['flex size-7 items-center justify-center rounded-md text-[11px] font-bold', c.id === auth.companyId ? 'bg-primary-700 text-onbrand' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400']">{{ c.code }}</span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-medium text-slate-700 dark:text-slate-200">{{ c.name }}</span>
            </span>
            <span v-if="c.id === auth.companyId" class="text-xs font-bold text-primary-600">✓</span>
          </button>
        </MenuItem>
      </MenuItems>
    </Menu>

    <!-- Notifications -->
    <Menu as="div" class="relative">
      <MenuButton class="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800" :aria-label="t('app.notifications')">
        <Bell :size="17" />
        <span v-if="unread > 0"
          class="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-onbrand">
          {{ unread }}
        </span>
      </MenuButton>
      <MenuItems class="absolute right-0 z-40 mt-2 w-96 rounded-xl bg-white p-2 shadow-pop ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
        <div class="flex items-center justify-between px-3 py-1">
          <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">{{ t('app.notifications') }}</p>
          <button type="button" class="text-xs text-primary-600 hover:underline" @click="markAllRead">{{ t('app.markAllRead') }}</button>
        </div>
        <div class="max-h-96 overflow-y-auto">
          <MenuItem v-for="n in notifData?.items ?? []" :key="n.id" v-slot="{ active }">
            <component :is="n.link ? 'button' : 'div'"
              :class="['flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left', active ? 'bg-slate-100 dark:bg-slate-800' : '']"
              @click="n.link && $router.push(n.link.to)">
              <span :class="['mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg', notifClass[n.kind]]">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="size-4" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 8v4m0 4h.01" />
                </svg>
              </span>
              <span class="min-w-0 flex-1">
                <span :class="['block text-sm', n.read ? 'text-slate-500 dark:text-slate-400' : 'font-medium text-slate-800 dark:text-slate-200']">
                  {{ notifLabel(n).title }}
                </span>
                <span class="mt-0.5 block text-xs text-slate-400">{{ notifLabel(n).body }}</span>
                <span class="mt-1 block text-[10px] text-slate-300 dark:text-slate-600">{{ timeAgo(n.at, locale as 'id' | 'en') }}</span>
              </span>
            </component>
          </MenuItem>
          <p v-if="(notifData?.items ?? []).length === 0" class="px-3 py-6 text-center text-sm text-slate-400">—</p>
        </div>
      </MenuItems>
    </Menu>

    <!-- Right panel toggle (xl+ — the panel is a desktop affordance) -->
    <button
      type="button"
      class="hidden rounded-lg p-2 transition-colors xl:block"
      :class="prefs.config.rightPanel.enabled ? 'bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'"
      :title="t('p11n.panelToggle')"
      :aria-label="t('p11n.panelToggle')"
      :aria-pressed="prefs.config.rightPanel.enabled"
      @click="prefs.setPanelEnabled(!prefs.config.rightPanel.enabled)">
      <PanelRight :size="17" />
    </button>

    <!-- Workspace quick switcher -->
    <WorkspaceMenu />

    <!-- Theme (all presets + custom) -->
    <Menu as="div" class="relative">
      <MenuButton class="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800" :aria-label="t('app.theme')">
        <Monitor v-if="prefs.config.theme.preset === 'system'" :size="17" />
        <Moon v-else-if="prefs.resolvedTheme.kind === 'dark'" :size="17" />
        <Sun v-else :size="17" />
      </MenuButton>
      <MenuItems class="absolute right-0 z-40 mt-2 w-56 rounded-xl bg-white p-1.5 shadow-pop ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
        <p class="px-3 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{{ t('p11n.quickTheme') }}</p>
        <MenuItem v-for="p in presetList" :key="p.id" v-slot="{ active }">
          <button
            type="button"
            :class="['flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-sm', active ? 'bg-slate-100 dark:bg-slate-800' : '', prefs.config.theme.preset === p.id ? 'font-semibold text-primary-700 dark:text-primary-300' : 'text-slate-600 dark:text-slate-300']"
            @click="prefs.setTheme(p.id)">
            <component :is="p.icon" :size="14" class="shrink-0 text-slate-400" />
            <span class="flex-1 text-left">{{ p.label }}</span>
            <Check v-if="prefs.config.theme.preset === p.id" :size="13" />
          </button>
        </MenuItem>
        <MenuItem v-if="prefs.config.theme.custom" v-slot="{ active }">
          <button
            type="button"
            :class="['flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-sm', active ? 'bg-slate-100 dark:bg-slate-800' : '', prefs.config.theme.preset === 'custom' ? 'font-semibold text-primary-700 dark:text-primary-300' : 'text-slate-600 dark:text-slate-300']"
            @click="prefs.setTheme('custom')">
            <span class="flex size-3.5 rounded-full border border-slate-300" :style="{ background: prefs.config.theme.custom.primary }" />
            {{ prefs.config.theme.custom.name }}
            <Check v-if="prefs.config.theme.preset === 'custom'" :size="13" />
          </button>
        </MenuItem>
        <div class="my-1 border-t border-slate-100 dark:border-slate-800" />
        <MenuItem v-slot="{ active }">
          <RouterLink
            to="/settings/appearance"
            :class="['flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-sm text-slate-600 dark:text-slate-300', active ? 'bg-slate-100 dark:bg-slate-800' : '']">
            {{ t('p11n.appearance') }}…
          </RouterLink>
        </MenuItem>
      </MenuItems>
    </Menu>

    <!-- Language -->
    <button type="button" class="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
      :title="locale === 'id' ? 'Ganti ke Bahasa Inggris' : 'Switch to Bahasa Indonesia'"
      @click="setLocale(locale === 'id' ? 'en' : 'id')">
      <Languages :size="17" />
    </button>

    <!-- User -->
    <Menu as="div" class="relative">
      <MenuButton class="flex items-center gap-2 rounded-lg py-1 pl-2 pr-2.5 hover:bg-slate-100 dark:hover:bg-slate-800">
        <span class="flex size-7 items-center justify-center rounded-full bg-gold-400/90 text-xs font-bold text-primary-950">
          {{ auth.user?.avatarInitials ?? 'AV' }}
        </span>
        <span class="hidden text-left lg:block">
          <span class="block max-w-32 truncate text-sm font-medium text-slate-700 dark:text-slate-200">{{ auth.user?.name }}</span>
          <span class="block max-w-32 truncate text-[10px] text-slate-400">{{ auth.roleLabel ? (locale === 'id' ? auth.roleLabel.id : auth.roleLabel.en) : '' }}</span>
        </span>
        <ChevronDown :size="13" class="hidden text-slate-400 lg:block" />
      </MenuButton>
      <MenuItems class="absolute right-0 z-40 mt-2 w-60 rounded-xl bg-white p-1.5 shadow-pop ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
        <div class="border-b border-slate-100 px-3 pb-2 pt-1 dark:border-slate-800">
          <p class="text-sm font-medium text-slate-800 dark:text-slate-200">{{ auth.user?.name }}</p>
          <p class="truncate text-xs text-slate-400">{{ auth.user?.email }}</p>
        </div>
        <MenuItem v-slot="{ active }">
          <RouterLink to="/profile" :class="['flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-600 dark:text-slate-300', active ? 'bg-slate-100 dark:bg-slate-800' : '']">
            <User :size="15" /> {{ t('app.profile') }}
          </RouterLink>
        </MenuItem>
        <MenuItem v-slot="{ active }">
          <RouterLink to="/settings/appearance" :class="['flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-600 dark:text-slate-300', active ? 'bg-slate-100 dark:bg-slate-800' : '']">
            <Monitor :size="15" /> {{ t('p11n.appearance') }}
          </RouterLink>
        </MenuItem>
        <MenuItem v-slot="{ active }">
          <RouterLink to="/ai/assistant" :class="['flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-600 dark:text-slate-300', active ? 'bg-slate-100 dark:bg-slate-800' : '']">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="size-4" aria-hidden="true"><path d="M12 3l1.7 4.3L18 9l-4.3 1.7L12 15l-1.7-4.3L6 9l4.3-1.7L12 3Z" /><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" /></svg>
            Wisdom Engine
          </RouterLink>
        </MenuItem>
        <MenuItem v-slot="{ active }">
          <button type="button" :class="['flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-rose-600 dark:text-rose-400', active ? 'bg-rose-50 dark:bg-rose-950/40' : '']" @click="auth.logout().then(() => router.push('/login'))">
            <LogOut :size="15" /> {{ t('auth.logout') }}
          </button>
        </MenuItem>
      </MenuItems>
    </Menu>
  </header>
</template>
