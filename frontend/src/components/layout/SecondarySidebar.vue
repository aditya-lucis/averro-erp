<script setup lang="ts">
/**
 * SecondarySidebar — left panel for the 'topnav-sidebar' layout. Shows the
 * active module's children (module home + item links), driven by the same
 * useNavModel resolution as every other layout.
 */
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import Icon from '@/components/ui/Icon.vue'
import { useNavModel } from '@/navigation/model'
import { usePersonalizationStore } from '@/personalization/store'

const route = useRoute()
const prefs = usePersonalizationStore()
const { groups, labelOf, activeGroup } = useNavModel()

const activeGroupChildren = computed(() => activeGroup.value?.children ?? [])
const showIcons = computed(() => prefs.config.navigation.customization.showIcons)

function isActive(item: { to: string }): boolean {
  return route.path === item.to || route.path.startsWith(item.to + '/')
}

/** Groups without an active route context — quick switching from the bottom. */
const otherGroups = computed(() => groups.value.filter((g) => g.key !== activeGroup.value?.key))
</script>

<template>
  <aside
    data-av-sidebar
    class="fixed bottom-0 left-0 top-14 z-30 hidden w-56 flex-col overflow-y-auto border-r border-slate-200 bg-white px-2 py-3 dark:border-slate-800 dark:bg-slate-900 lg:flex"
    aria-label="Navigasi modul">
    <p v-if="activeGroup" class="px-2.5 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
      {{ labelOf(activeGroup) }}
    </p>
    <RouterLink
      :to="activeGroup?.to ?? '/'"
      class="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium"
      :class="isActive({ to: activeGroup?.to ?? '/' }) ? 'bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'">
      <Icon v-if="showIcons && activeGroup" :name="activeGroup.icon" :size="16" />
      <span class="truncate">{{ activeGroup ? labelOf(activeGroup) : '' }}</span>
    </RouterLink>
    <div class="mt-1 space-y-0.5">
      <RouterLink
        v-for="child in activeGroupChildren" :key="child.key" :to="child.to"
        class="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors"
        :class="isActive(child)
          ? 'bg-primary-50 font-medium text-primary-700 dark:bg-primary-950 dark:text-primary-300'
          : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'"
        :aria-current="isActive(child) ? 'page' : undefined">
        <Icon v-if="showIcons && child.icon" :name="child.icon" :size="14" />
        <span class="truncate">{{ labelOf(child) }}</span>
      </RouterLink>
    </div>

    <!-- Module quick switcher -->
    <div class="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
      <p class="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        {{ 'Modul' }}
      </p>
      <RouterLink
        v-for="g in otherGroups" :key="g.key" :to="g.to"
        class="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300">
        <Icon v-if="showIcons" :name="g.icon" :size="14" />
        <span class="truncate">{{ labelOf(g) }}</span>
      </RouterLink>
    </div>
  </aside>
</template>
