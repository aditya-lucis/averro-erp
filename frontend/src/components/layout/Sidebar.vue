<script setup lang="ts">
/**
 * Sidebar — customizable left navigation (traditional layout).
 * Supports: user ordering, hidden items, pinned favorites, personal groups,
 * group mode (expandable / always), icon visibility, collapsed rail,
 * density and configurable width. Permission-aware via useNavModel —
 * customization can only ever REMOVE visibility, never grant it.
 */
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ChevronDown, PanelLeftClose, PanelLeftOpen, Star } from 'lucide-vue-next'
import Icon from '@/components/ui/Icon.vue'
import { usePersonalizationStore } from '@/personalization/store'
import { useNavModel } from '@/navigation/model'

defineProps<{ open: boolean; /** Hide on lg+ (drawer-only usage in non-sidebar layouts). */ desktopHidden?: boolean }>()
const emit = defineEmits<{ (e: 'close'): void }>()

const route = useRoute()
const { t } = useI18n()
const prefs = usePersonalizationStore()
const { groups, pinned, personalGroups, labelOf, activeGroup } = useNavModel()

const customization = computed(() => prefs.config.navigation.customization)
const collapsed = computed(() => prefs.config.navigation.collapsed)
const showIcons = computed(() => customization.value.showIcons)
const groupAlways = computed(() => customization.value.groupMode === 'always')
const density = computed(() => prefs.config.display.density)

/** Menu item vertical padding per UI density. */
const itemPad = computed(() => ({ compact: 'py-1', comfortable: 'py-1.5', spacious: 'py-2' })[density.value])
const groupPad = computed(() => ({ compact: 'py-1.5', comfortable: 'py-2', spacious: 'py-2.5' })[density.value])

const expandedKeys = computed<string[]>(() =>
  groupAlways.value ? groups.value.map((g) => g.key) : prefs.config.navigation.expandedGroups,
)

function isExpanded(key: string): boolean {
  return groupAlways.value || expandedKeys.value.includes(key)
}

function toggleGroup(key: string) {
  const cur = prefs.config.navigation.expandedGroups
  prefs.setExpandedGroups(cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key])
}

function isActive(item: { to: string }): boolean {
  return route.path === item.to || route.path.startsWith(item.to + '/')
}

/* Auto-expand the group containing the active route (accordion behavior). */
watch(
  () => activeGroup.value?.key,
  (key) => {
    if (!key || groupAlways.value) return
    if (!prefs.config.navigation.expandedGroups.includes(key)) {
      prefs.setExpandedGroups([...prefs.config.navigation.expandedGroups, key])
    }
  },
  { immediate: true },
)

function togglePin(key: string) {
  prefs.togglePinned(key)
}
</script>

<template>
  <!-- Mobile backdrop -->
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-40 bg-primary-950/40 lg:hidden" @click="emit('close')" aria-hidden="true" />
  </Teleport>

  <aside
    data-av-sidebar
    :class="[
      'fixed inset-y-0 left-0 z-50 flex flex-col bg-primary-950 text-slate-200 transition-all duration-200',
      'lg:z-30 lg:translate-x-0',
      open ? 'translate-x-0' : '-translate-x-full',
      collapsed ? 'lg:w-16' : 'lg:w-[var(--av-sidebar-w)]',
      desktopHidden ? 'lg:hidden' : '',
    ]"
    aria-label="Navigasi modul">
    <!-- Brand -->
    <div class="flex h-16 shrink-0 items-center gap-3 border-b border-onbrand/10 px-3">
      <span
        class="flex h-10 w-full items-center justify-center overflow-hidden rounded-lg bg-onbrand p-1 lg:w-auto"
        :class="collapsed ? '' : 'lg:mx-auto'">
        <img src="/brand/averro-logo.png" alt="Averro" :class="collapsed ? 'h-8 w-8 object-contain' : 'h-8 w-auto object-contain'" />
      </span>
      <div v-if="!collapsed" class="hidden lg:block">
        <p class="font-display text-sm font-bold tracking-wide text-onbrand">AVERRO</p>
        <p class="text-[10px] text-gold-300">Where Wisdom Drives Business</p>
      </div>
      <button type="button" class="absolute right-3 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-onbrand/10 hover:text-onbrand lg:hidden" @click="emit('close')">
        <span class="sr-only">Tutup navigasi</span>
      </button>
    </div>

    <!-- Navigation -->
    <nav class="flex-1 overflow-y-auto px-2 py-3">
      <!-- Pinned favorites -->
      <template v-if="pinned.length > 0">
        <p v-if="!collapsed" class="px-2.5 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          {{ t('p11n.navPinnedSection') }}
        </p>
        <div class="mb-2 border-b border-onbrand/10 pb-2">
          <RouterLink
            v-for="item in pinned" :key="item.key" :to="item.to"
            :title="collapsed ? labelOf(item) : undefined"
            :class="[
              'group flex items-center gap-2 rounded-lg px-2.5 text-[13px] transition-colors hover:bg-onbrand/10 hover:text-onbrand',
              itemPad,
              isActive(item) ? 'bg-onbrand/10 text-onbrand' : 'text-slate-400',
              collapsed ? 'justify-center' : '',
            ]">
            <Icon v-if="showIcons && item.icon" :name="item.icon" :size="14" />
            <span v-if="!collapsed" class="truncate">{{ labelOf(item) }}</span>
          </RouterLink>
        </div>
      </template>

      <!-- Personal groups -->
      <template v-for="pg in personalGroups" :key="pg.key">
        <p v-if="!collapsed" class="px-2.5 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          {{ pg.label }}
        </p>
        <div class="mb-2 border-b border-onbrand/10 pb-2">
          <RouterLink
            v-for="item in pg.items" :key="item.key" :to="item.to"
            :title="collapsed ? labelOf(item) : undefined"
            :class="[
              'flex items-center gap-2 rounded-lg px-2.5 text-[13px] text-slate-400 transition-colors hover:bg-onbrand/10 hover:text-onbrand',
              itemPad,
              isActive(item) ? 'bg-onbrand/10 text-onbrand' : '',
              collapsed ? 'justify-center' : '',
            ]">
            <Icon v-if="showIcons && item.icon" :name="item.icon" :size="14" />
            <span v-if="!collapsed" class="truncate">{{ labelOf(item) }}</span>
          </RouterLink>
        </div>
      </template>

      <!-- Module groups (user-ordered, permission-filtered) -->
      <template v-for="group in groups" :key="group.key">
        <button
          type="button"
          class="group flex w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-medium text-slate-300 hover:bg-onbrand/5 hover:text-onbrand"
          :class="[groupPad, collapsed ? 'justify-center' : '']"
          :title="collapsed ? labelOf(group) : undefined"
          :aria-expanded="group.children.length === 0 ? undefined : isExpanded(group.key)"
          @click="collapsed ? $router.push(group.to) : toggleGroup(group.key)">
          <span
            v-if="showIcons"
            :class="[
              'flex size-8 shrink-0 items-center justify-center rounded-lg',
              isExpanded(group.key) || collapsed ? 'bg-onbrand/10 text-gold-300' : 'text-slate-400',
            ]">
            <Icon :name="group.icon" :size="17" />
          </span>
          <span v-if="!collapsed" class="flex-1 truncate">{{ labelOf(group) }}</span>
          <ChevronDown
            v-if="!collapsed && group.children.length"
            :size="14"
            class="shrink-0 text-slate-500 transition-transform"
            :class="isExpanded(group.key) ? 'rotate-180' : ''" />
        </button>

        <!-- Children -->
        <div v-if="!collapsed && isExpanded(group.key)" class="mb-1 ml-4 border-l border-onbrand/10 pl-2">
          <RouterLink
            v-for="child in group.children" v-show="true" :key="child.key" :to="child.to"
            class="relative flex items-center gap-2 rounded-lg px-2.5 text-[13px] text-slate-400 transition-colors hover:bg-onbrand/5 hover:text-onbrand"
            :class="[itemPad, isActive(child) ? 'bg-onbrand/10 text-onbrand' : '']"
            :aria-current="isActive(child) ? 'page' : undefined">
            <span v-if="isActive(child)" class="absolute left-0 h-4 w-0.5 -translate-x-2.5 rounded-full bg-gold-400" aria-hidden="true" />
            <Icon v-if="showIcons && child.icon" :name="child.icon" :size="14" />
            <span class="flex-1 truncate">{{ labelOf(child) }}</span>
            <button
              type="button"
              class="shrink-0 rounded p-0.5 opacity-0 transition-opacity hover:text-gold-300 focus-visible:opacity-100 group-hover/navitem:opacity-100"
              :class="{ 'opacity-100': customization.pinned.includes(child.key) }"
              :title="customization.pinned.includes(child.key) ? t('p11n.navUnpin') : t('p11n.navPin')"
              :aria-label="customization.pinned.includes(child.key) ? t('p11n.navUnpin') : t('p11n.navPin')"
              @click.prevent.stop="togglePin(child.key)">
              <Star :size="12" :class="customization.pinned.includes(child.key) ? 'fill-gold-400 text-gold-400' : 'text-slate-500'" />
            </button>
          </RouterLink>
        </div>
      </template>
    </nav>

    <!-- Footer -->
    <div class="shrink-0 border-t border-onbrand/10 p-2">
      <div v-if="!collapsed" class="mb-2 px-2">
        <span class="inline-flex items-center gap-1.5 rounded-md bg-amber-400/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-amber-300 ring-1 ring-inset ring-amber-400/30">
          <span class="size-1.5 animate-pulse rounded-full bg-amber-400" aria-hidden="true" />
          {{ t('app.mockBadge') }}
        </span>
      </div>
      <button
        type="button"
        class="hidden w-full items-center justify-center rounded-lg p-2 text-slate-500 hover:bg-onbrand/5 hover:text-onbrand lg:flex"
        :title="collapsed ? t('app.shortcutHint') : t('p11n.navLayoutSidebar')"
        @click="prefs.toggleSidebarCollapsed()">
        <PanelLeftClose v-if="!collapsed" :size="16" />
        <PanelLeftOpen v-else :size="16" />
        <span class="sr-only">{{ collapsed ? t('p11n.navShow') : t('p11n.navHide') }}</span>
      </button>
    </div>
  </aside>
</template>
