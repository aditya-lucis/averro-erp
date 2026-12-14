<script setup lang="ts">
/**
 * NavigationSection — navigation layout choice, sidebar start state, menu
 * group behavior, icons, focus mode, and workspace profiles. Switching layouts
 * never touches routing, permissions or breadcrumbs (those live in the shell).
 */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Focus, LayoutDashboard, LayoutGrid, LayoutPanelLeft, LayoutPanelTop, Save, Trash2 } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import Switch from '@/components/ui/Switch.vue'
import RadioGroup from '@/components/ui/RadioGroup.vue'
import Choice from './Choice.vue'
import { usePersonalizationStore } from '@/personalization/store'
import type { NavLayoutId } from '@/personalization/types'

const { t } = useI18n()
const prefs = usePersonalizationStore()

const layouts: { id: NavLayoutId; labelKey: string; descKey: string; icon: unknown }[] = [
  { id: 'sidebar', labelKey: 'p11n.navLayoutSidebar', descKey: 'p11n.navLayoutSidebarDesc', icon: LayoutPanelLeft },
  { id: 'topnav', labelKey: 'p11n.navLayoutTopnav', descKey: 'p11n.navLayoutTopnavDesc', icon: LayoutPanelTop },
  { id: 'topnav-sidebar', labelKey: 'p11n.navLayoutTopnavSidebar', descKey: 'p11n.navLayoutTopnavSidebarDesc', icon: LayoutGrid },
  { id: 'hybrid', labelKey: 'p11n.navLayoutHybrid', descKey: 'p11n.navLayoutHybridDesc', icon: LayoutDashboard },
]

const nav = computed(() => prefs.config.navigation)
const sidebarLayout = computed(() => nav.value.layout === 'sidebar' || nav.value.layout === 'topnav-sidebar' || nav.value.layout === 'hybrid')

/* ── Workspace profiles ────────────────────────────────────────────── */
const profileName = ref('')

function saveProfile() {
  const name = profileName.value.trim()
  if (!name) return
  prefs.saveCurrentAsProfile(name)
  profileName.value = ''
}
</script>

<template>
  <div class="space-y-4">
    <Card :title="t('p11n.navLayout')">
      <div class="grid gap-3 sm:grid-cols-2">
        <div v-for="l in layouts" :key="l.id">
          <Choice
            :selected="nav.layout === l.id"
            :title="t(l.labelKey)"
            :desc="t(l.descKey)"
            @select="prefs.setNavLayout(l.id)">
            <span class="mt-2 block rounded-lg bg-slate-50 p-2 dark:bg-slate-800/60" aria-hidden="true">
              <component :is="l.icon" :size="16" class="text-slate-400" />
            </span>
          </Choice>
        </div>
      </div>

      <div class="mt-4 space-y-3">
        <Switch
          :model-value="nav.collapsed"
          :label="t('p11n.navCollapsedStart')"
          :disabled="!sidebarLayout"
          @update:model-value="prefs.setSidebarCollapsed(Boolean($event))" />
        <RadioGroup
          :model-value="nav.customization.groupMode"
          :label="t('p11n.navGroupMode')"
          :options="[
            { value: 'expandable', label: t('p11n.navGroupExpandable') },
            { value: 'always', label: t('p11n.navGroupAlways') },
          ]"
          @update:model-value="prefs.patch({ navigation: { customization: { groupMode: String($event) } } })" />
        <Switch
          :model-value="nav.customization.showIcons"
          :label="t('p11n.navShowIcons')"
          @update:model-value="prefs.patch({ navigation: { customization: { showIcons: Boolean($event) } } })" />
        <Switch
          :model-value="prefs.focusMode"
          :label="t('p11n.focusMode')"
          :help="prefs.focusMode ? t('p11n.focusOn') : t('p11n.focusOff')"
          @update:model-value="prefs.toggleFocusMode()" />
      </div>
    </Card>

    <Card :title="t('p11n.workspaceTitle')" :subtitle="t('p11n.workspaceHint')">
      <div class="flex flex-wrap items-end gap-2">
        <div class="min-w-48 flex-1">
          <Input
            v-model="profileName"
            :label="t('p11n.workspaceNamePlaceholder')"
            :placeholder="t('p11n.workspaceNamePlaceholder')"
            @keyup.enter="saveProfile" />
        </div>
        <Button variant="secondary" :disabled="!profileName.trim()" @click="saveProfile">
          <Save :size="14" /> {{ t('p11n.workspaceSaveCurrent') }}
        </Button>
      </div>

      <ul v-if="prefs.config.workspace.profiles.length" class="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
        <li v-for="p in prefs.config.workspace.profiles" :key="p.id" class="flex items-center gap-3 py-2.5">
          <Focus :size="14" class="shrink-0 text-gold-400" />
          <span class="min-w-0 flex-1">
            <span class="block truncate text-sm text-slate-700 dark:text-slate-200">{{ p.name }}</span>
            <span class="block text-xs text-slate-400">{{ t(`p11n.navLayout`) }}: {{ t(layouts.find((l) => l.id === p.navLayout)?.labelKey ?? 'p11n.navLayoutSidebar') }} · {{ t(`p11n.density${p.density.charAt(0).toUpperCase()}${p.density.slice(1)}`) }}</span>
          </span>
          <Button variant="ghost" size="sm" @click="prefs.applyWorkspaceProfile(p)">{{ t('p11n.workspaceApply') }}</Button>
          <Button variant="ghost" size="sm" :aria-label="t('common.delete')" @click="prefs.deleteWorkspaceProfile(p.id)">
            <Trash2 :size="14" class="text-rose-500" />
          </Button>
        </li>
      </ul>
    </Card>
  </div>
</template>
