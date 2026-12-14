<script setup lang="ts">
/**
 * RailNav — hybrid layout: a compact vertical icon rail (module level) with a
 * contextual flyout listing the active module's children. Click a module icon
 * to open its flyout; click a child (or press Escape) to close. The active
 * module is highlighted with the brand accent.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import Icon from '@/components/ui/Icon.vue'
import { useNavModel } from '@/navigation/model'

const route = useRoute()
const { groups, labelOf, activeGroup } = useNavModel()

const openKey = ref<string | null>(null)
const railEl = ref<HTMLElement | null>(null)

const openGroup = computed(() => groups.value.find((g) => g.key === openKey.value) ?? null)

function toggle(key: string) {
  openKey.value = openKey.value === key ? null : key
}

function isActive(item: { to: string }): boolean {
  return route.path === item.to || route.path.startsWith(item.to + '/')
}

/* Close the flyout on outside click / Escape; follow route changes. */
function onDocClick(e: MouseEvent) {
  if (railEl.value && !railEl.value.contains(e.target as Node)) openKey.value = null
}
function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') openKey.value = null
}
onMounted(() => {
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onKeydown)
})
watch(
  () => route.path,
  () => {
    openKey.value = null
  },
)
</script>

<template>
  <aside
    ref="railEl"
    data-av-rail
    class="fixed inset-y-0 left-0 z-40 hidden flex-col bg-primary-950 py-3 lg:flex lg:w-14"
    aria-label="Navigasi modul">
    <RouterLink to="/" class="mb-3 flex items-center justify-center rounded-lg p-1 hover:bg-onbrand/10" :title="labelOf(groups[0] ?? { label: 'Home' })">
      <img src="/brand/averro-logo.png" alt="Averro" class="h-7 w-7 object-contain" />
    </RouterLink>

    <nav class="relative flex flex-1 flex-col items-center gap-1 overflow-y-auto" aria-label="Rail modul">
      <button
        v-for="group in groups" :key="group.key" type="button"
        class="relative flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-onbrand/10"
        :class="[openKey === group.key ? 'bg-onbrand/10 text-onbrand' : activeGroup?.key === group.key ? 'text-gold-300' : 'text-slate-400']"
        :title="labelOf(group)"
        :aria-expanded="openKey === group.key"
        @click="toggle(group.key)">
        <span v-if="activeGroup?.key === group.key" class="absolute left-0 h-6 w-0.5 rounded-r-full bg-gold-400" aria-hidden="true" />
        <Icon :name="group.icon" :size="18" />
        <span class="sr-only">{{ labelOf(group) }}</span>
      </button>
    </nav>

    <!-- Contextual flyout -->
    <div
      v-if="openGroup"
      class="absolute left-14 top-3 z-50 max-h-[calc(100vh-6rem)] w-64 overflow-y-auto rounded-xl bg-primary-950 p-2 shadow-pop ring-1 ring-onbrand/10"
      role="menu"
      :aria-label="labelOf(openGroup)">
      <p class="px-2 pb-2 text-[10px] font-semibold uppercase tracking-wider text-gold-300">{{ labelOf(openGroup) }}</p>
      <RouterLink
        :to="openGroup.to"
        class="block rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-onbrand/10 hover:text-onbrand"
        role="menuitem">
        {{ labelOf(openGroup) }}
      </RouterLink>
      <div class="mt-1 space-y-0.5 border-t border-onbrand/10 pt-1">
        <RouterLink
          v-for="child in openGroup.children" :key="child.key" :to="child.to"
          class="flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-[13px] text-slate-400 hover:bg-onbrand/10 hover:text-onbrand"
          :class="isActive(child) ? 'text-gold-300' : ''"
          role="menuitem"
          :aria-current="isActive(child) ? 'page' : undefined">
          <Icon v-if="child.icon" :name="child.icon" :size="14" />
          <span class="truncate">{{ labelOf(child) }}</span>
        </RouterLink>
      </div>
    </div>
  </aside>
</template>
