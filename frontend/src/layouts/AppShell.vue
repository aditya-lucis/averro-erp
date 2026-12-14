<script setup lang="ts">
/**
 * AppShell — layout host. Renders the user's chosen navigation layout
 * (sidebar / topnav / topnav-sidebar / hybrid), the right contextual panel,
 * focus mode and content-width preferences. All layout state comes from the
 * personalization store; routing, guards and permissions are unaffected.
 */
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import Sidebar from '@/components/layout/Sidebar.vue'
import TopNav from '@/components/layout/TopNav.vue'
import SecondarySidebar from '@/components/layout/SecondarySidebar.vue'
import RailNav from '@/components/layout/RailNav.vue'
import Topbar from '@/components/layout/Topbar.vue'
import RightPanel from '@/components/panel/RightPanel.vue'
import CommandPalette from '@/components/layout/CommandPalette.vue'
import { usePersonalizationStore } from '@/personalization/store'
import { useAuthStore } from '@/stores/auth'

const prefs = usePersonalizationStore()
const auth = useAuthStore()
const mobileNavOpen = ref(false)

onMounted(() => {
  document.documentElement.lang = localStorage.getItem('averro.locale') || 'id'
  if (auth.user) void prefs.load(auth.user.id, auth.companyId)
})

/* Re-load per-user preferences when the identity changes (login/logout). */
watch(
  () => auth.user?.id,
  (id) => {
    if (id) void prefs.load(id, auth.companyId)
  },
)

const layout = computed(() => prefs.config.navigation.layout)
const collapsed = computed(() => prefs.config.navigation.collapsed)
const panelActive = computed(() => prefs.config.rightPanel.enabled && !prefs.focusMode)

/** Left padding of the main column per layout. */
const mainPadding = computed(() => {
  if (prefs.focusMode) return ''
  switch (layout.value) {
    case 'topnav':
      return ''
    case 'topnav-sidebar':
      return 'lg:pl-56'
    case 'hybrid':
      return 'lg:pl-14'
    default:
      return collapsed.value ? 'lg:pl-16' : 'lg:pl-[var(--av-sidebar-w)]'
  }
})

const contentMax = computed(
  () => ({ standard: 'max-w-[1440px]', wide: 'max-w-[1700px]', full: 'max-w-none' })[prefs.config.display.contentWidth] ?? 'max-w-[1700px]',
)

/** Topbar sticky offset — below the top-nav row when a topnav layout is active. */
const topbarTop = computed(() => (layout.value === 'topnav' || layout.value === 'topnav-sidebar' ? 'top-14' : 'top-0'))

/* Close the mobile drawer on route change (standard drawer pattern). */
const route = useRoute()
watch(
  () => route.path,
  () => {
    mobileNavOpen.value = false
  },
)
</script>

<template>
  <div class="min-h-screen">
    <!-- Top module row (topnav layouts) -->
    <TopNav v-if="layout === 'topnav' || layout === 'topnav-sidebar'" />

    <div class="flex min-h-screen flex-col">
      <!-- Traditional sidebar layout -->
      <Sidebar v-if="layout === 'sidebar'" :open="mobileNavOpen" @close="mobileNavOpen = false" />

      <!-- Mobile drawer for the other layouts (sidebar pattern, desktop hidden) -->
      <Sidebar
        v-if="layout !== 'sidebar'"
        :open="mobileNavOpen"
        desktop-hidden
        @close="mobileNavOpen = false" />

      <!-- Secondary sidebar (topnav-sidebar layout) -->
      <SecondarySidebar v-if="layout === 'topnav-sidebar'" />

      <!-- Hybrid icon rail -->
      <RailNav v-if="layout === 'hybrid'" />

      <!-- Main column -->
      <div
        data-av-main
        :class="[mainPadding, panelActive ? 'xl:pr-[var(--av-panel-w)]' : '']"
        class="flex min-h-screen flex-1 flex-col transition-[padding] duration-200"
        :style="panelActive ? { '--av-panel-w': `${prefs.config.rightPanel.width}px` } : undefined">
        <Topbar :class="topbarTop" @toggle-sidebar="mobileNavOpen = true" />
        <main class="mx-auto w-full flex-1 px-4 py-[var(--av-page-gap)] lg:px-8" :class="contentMax">
          <RouterView />
        </main>
        <footer class="mx-auto flex w-full flex-wrap items-center justify-between gap-2 px-4 pb-6 pt-2 text-xs text-slate-400 lg:px-8 dark:text-slate-600">
          <span>Averro ERP Suite · demo build · {{ new Date().getFullYear() }}</span>
          <span>Where Wisdom Drives Business · Integrated · Intelligent · Trusted</span>
        </footer>
      </div>

      <!-- Right contextual panel -->
      <RightPanel />
    </div>
    <CommandPalette />
  </div>
</template>
