<script setup lang="ts">
/**
 * TopNav — horizontal module navigation for the 'topnav' and
 * 'topnav-sidebar' layouts. Modules render as a scrollable top row with
 * dropdown menus for their children. The active module is highlighted.
 * Hidden below lg (mobile uses the drawer navigation).
 */
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/vue'
import { ChevronDown } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import Icon from '@/components/ui/Icon.vue'
import { useRoute } from 'vue-router'
import { useNavModel } from '@/navigation/model'
import { usePersonalizationStore } from '@/personalization/store'

const { t } = useI18n()
const route = useRoute()
const prefs = usePersonalizationStore()
const { groups, pinned, labelOf, activeGroup } = useNavModel()

function isActiveItem(item: { to: string }): boolean {
  return route.path === item.to || route.path.startsWith(item.to + '/')
}
</script>

<template>
  <div data-av-topnav class="sticky top-0 z-40 hidden bg-primary-950 text-slate-200 lg:block">
    <div class="mx-auto flex h-14 max-w-[1920px] items-center gap-1 px-4">
      <!-- Brand -->
      <RouterLink to="/" class="mr-3 flex items-center gap-2.5 rounded-lg px-1.5 py-1 hover:bg-onbrand/10" :aria-label="t('nav.dashboard')">
        <span class="flex size-8 items-center justify-center overflow-hidden rounded-lg bg-onbrand p-0.5">
          <img src="/brand/averro-logo.png" alt="Averro" class="h-6 w-auto object-contain" />
        </span>
        <span class="font-display text-sm font-bold tracking-wide text-onbrand">AVERRO</span>
      </RouterLink>

      <div class="h-8 w-px shrink-0 bg-onbrand/10" aria-hidden="true" />

      <!-- Module menus (scrollable) -->
      <nav class="flex flex-1 items-center gap-0.5 overflow-x-auto" aria-label="Navigasi modul">
        <Menu v-for="group in groups" :key="group.key" as="div" class="relative shrink-0">
          <MenuButton
            class="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors hover:bg-onbrand/10 hover:text-onbrand"
            :class="activeGroup?.key === group.key ? 'bg-onbrand/10 text-gold-300' : 'text-slate-300'">
            <Icon v-if="prefs.config.navigation.customization.showIcons" :name="group.icon" :size="16" />
            <span class="whitespace-nowrap">{{ labelOf(group) }}</span>
            <ChevronDown :size="13" class="text-slate-500" />
          </MenuButton>
          <MenuItems class="absolute left-0 z-50 mt-2 w-72 rounded-xl bg-primary-900 p-1.5 shadow-pop ring-1 ring-onbrand/10">
            <MenuItem v-if="group.children.length === 0" v-slot="{ active }">
              <RouterLink
                :to="group.to"
                class="block rounded-lg px-3 py-2 text-sm text-slate-300"
                :class="active ? 'bg-onbrand/10 text-onbrand' : ''">
                {{ labelOf(group) }}
              </RouterLink>
            </MenuItem>
            <template v-else>
              <MenuItem v-for="child in group.children" :key="child.key" v-slot="{ active }">
                <RouterLink
                  :to="child.to"
                  class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-300"
                  :class="[active ? 'bg-onbrand/10 text-onbrand' : '', isActiveItem(child) ? 'text-gold-300' : '']"
                  :aria-current="isActiveItem(child) ? 'page' : undefined">
                  <Icon v-if="child.icon" :name="child.icon" :size="14" class="shrink-0 text-slate-400" />
                  <span class="truncate">{{ labelOf(child) }}</span>
                </RouterLink>
              </MenuItem>
            </template>
          </MenuItems>
        </Menu>
      </nav>

      <!-- Pinned favorites as direct links -->
      <div v-if="pinned.length > 0" class="flex shrink-0 items-center gap-0.5 border-l border-onbrand/10 pl-2">
        <RouterLink
          v-for="item in pinned.slice(0, 4)" :key="item.key" :to="item.to"
          :title="labelOf(item)"
          class="flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs text-slate-400 transition-colors hover:bg-onbrand/10 hover:text-onbrand"
          :class="isActiveItem(item) ? 'text-gold-300' : ''">
          <Icon v-if="item.icon" :name="item.icon" :size="14" />
          <span class="hidden xl:inline">{{ labelOf(item) }}</span>
        </RouterLink>
      </div>
    </div>
  </div>
</template>
