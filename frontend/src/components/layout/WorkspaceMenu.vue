<script setup lang="ts">
/**
 * WorkspaceMenu — quick workspace switching from the topbar: navigation
 * layout, focus mode, saved workspace profiles, and a shortcut to the full
 * personalization settings. Deliberately compact — full control lives in
 * /settings/appearance.
 */
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { Focus, LayoutDashboard, LayoutGrid, LayoutPanelLeft, LayoutPanelTop, Plus, Save } from 'lucide-vue-next'
import Icon from '@/components/ui/Icon.vue'
import { usePersonalizationStore } from '@/personalization/store'
import type { NavLayoutId } from '@/personalization/types'

const { t } = useI18n()
const router = useRouter()
const prefs = usePersonalizationStore()

const layouts: { id: NavLayoutId; labelKey: string; icon: unknown }[] = [
  { id: 'sidebar', labelKey: 'p11n.navLayoutSidebar', icon: LayoutPanelLeft },
  { id: 'topnav', labelKey: 'p11n.navLayoutTopnav', icon: LayoutPanelTop },
  { id: 'topnav-sidebar', labelKey: 'p11n.navLayoutTopnavSidebar', icon: LayoutGrid },
  { id: 'hybrid', labelKey: 'p11n.navLayoutHybrid', icon: LayoutDashboard },
]

const current = computed(() => prefs.config.navigation.layout)
</script>

<template>
  <Menu as="div" class="relative">
    <MenuButton
      class="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
      :title="t('p11n.workspaceTitle')"
      :aria-label="t('p11n.workspaceTitle')">
      <LayoutGrid :size="17" />
    </MenuButton>
    <MenuItems class="absolute right-0 z-40 mt-2 w-80 rounded-xl bg-white p-2 shadow-pop ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
      <!-- Layout quick switch -->
      <p class="px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{{ t('p11n.navLayout') }}</p>
      <div class="grid grid-cols-2 gap-1 px-1">
        <MenuItem v-for="l in layouts" :key="l.id" v-slot="{ active }">
          <button
            type="button"
            class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs"
            :class="[active ? 'bg-slate-100 dark:bg-slate-800' : '', current === l.id ? 'font-semibold text-primary-700 dark:text-primary-300' : 'text-slate-600 dark:text-slate-300']"
            @click="prefs.setNavLayout(l.id)">
            <component :is="l.icon" :size="14" class="shrink-0" />
            {{ t(l.labelKey) }}
          </button>
        </MenuItem>
      </div>

      <!-- Focus mode -->
      <div class="mt-1 border-t border-slate-100 pt-1 dark:border-slate-800">
        <MenuItem v-slot="{ active }">
          <button
            type="button"
            class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm"
            :class="[active ? 'bg-slate-100 dark:bg-slate-800' : '', 'text-slate-600 dark:text-slate-300']"
            @click="prefs.toggleFocusMode()">
            <Focus :size="15" />
            {{ prefs.focusMode ? t('p11n.focusOff') : t('p11n.focusOn') }}
          </button>
        </MenuItem>
      </div>

      <!-- Saved workspace profiles -->
      <template v-if="prefs.config.workspace.profiles.length > 0">
        <p class="mt-1 border-t border-slate-100 px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
          {{ t('p11n.workspaceTitle') }}
        </p>
        <MenuItem v-for="p in prefs.config.workspace.profiles" :key="p.id" v-slot="{ active }">
          <button
            type="button"
            class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-slate-600 dark:text-slate-300"
            :class="active ? 'bg-slate-100 dark:bg-slate-800' : ''"
            @click="prefs.applyWorkspaceProfile(p)">
            <Icon name="star" :size="14" class="text-gold-400" />
            <span class="min-w-0 flex-1 truncate">{{ p.name }}</span>
          </button>
        </MenuItem>
      </template>

      <!-- Save current + full settings -->
      <div class="mt-1 border-t border-slate-100 pt-1 dark:border-slate-800">
        <MenuItem v-slot="{ active }">
          <button
            type="button"
            class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-600 dark:text-slate-300"
            :class="active ? 'bg-slate-100 dark:bg-slate-800' : ''"
            @click="prefs.saveCurrentAsProfile(`${new Date().toLocaleDateString()} workspace`)">
            <Save :size="15" /> {{ t('p11n.workspaceSaveCurrent') }}
          </button>
        </MenuItem>
        <MenuItem v-slot="{ active }">
          <RouterLink
            to="/settings/appearance"
            class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-primary-700 dark:text-primary-300"
            :class="active ? 'bg-slate-100 dark:bg-slate-800' : ''">
            <Plus :size="15" /> {{ t('p11n.appearance') }}
          </RouterLink>
        </MenuItem>
      </div>
    </MenuItems>
  </Menu>
</template>
