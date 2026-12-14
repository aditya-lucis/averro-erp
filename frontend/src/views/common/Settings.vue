<script setup lang="ts">
/**
 * Settings — the centralized Appearance & Personalization page: 11 categories
 * (Themes, Colors, Navigation, Sidebar, Navbar, Right Panel, Dashboard,
 * Typography, Layout Density, Accessibility, Reset). Every change applies to
 * the document immediately as a LIVE PREVIEW; the sticky bar offers
 * Save / Discard, and the Reset category restores defaults.
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  Accessibility, Check, Droplet, LayoutDashboard, Navigation, PanelLeft, PanelRight, PanelTop,
  Palette, RotateCcw, Rows3, Type, X,
} from 'lucide-vue-next'
import Button from '@/components/ui/Button.vue'
import { usePersonalizationStore } from '@/personalization/store'
import { notify } from '@/services/notify'
import ThemesSection from '@/components/settings/ThemesSection.vue'
import ColorsSection from '@/components/settings/ColorsSection.vue'
import NavigationSection from '@/components/settings/NavigationSection.vue'
import SidebarSection from '@/components/settings/SidebarSection.vue'
import NavbarSection from '@/components/settings/NavbarSection.vue'
import PanelSection from '@/components/settings/PanelSection.vue'
import DashboardSection from '@/components/settings/DashboardSection.vue'
import TypographySection from '@/components/settings/TypographySection.vue'
import DensitySection from '@/components/settings/DensitySection.vue'
import AccessibilitySection from '@/components/settings/AccessibilitySection.vue'
import ResetSection from '@/components/settings/ResetSection.vue'

const { t } = useI18n()
const prefs = usePersonalizationStore()

const categories = [
  { id: 'themes', labelKey: 'p11n.catThemes', icon: Palette },
  { id: 'colors', labelKey: 'p11n.catColors', icon: Droplet },
  { id: 'navigation', labelKey: 'p11n.catNavigation', icon: Navigation },
  { id: 'sidebar', labelKey: 'p11n.catSidebar', icon: PanelLeft },
  { id: 'navbar', labelKey: 'p11n.catNavbar', icon: PanelTop },
  { id: 'right-panel', labelKey: 'p11n.catRightPanel', icon: PanelRight },
  { id: 'dashboard', labelKey: 'p11n.catDashboard', icon: LayoutDashboard },
  { id: 'typography', labelKey: 'p11n.catTypography', icon: Type },
  { id: 'density', labelKey: 'p11n.catDensity', icon: Rows3 },
  { id: 'accessibility', labelKey: 'p11n.catAccessibility', icon: Accessibility },
  { id: 'reset', labelKey: 'p11n.catReset', icon: RotateCcw },
]

/* ── Scrollspy ─────────────────────────────────────────────────────── */
const activeSection = ref('themes')
let observer: IntersectionObserver | null = null

onMounted(() => {
  observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) activeSection.value = e.target.id
      }
    },
    { rootMargin: '-72px 0px -65% 0px' },
  )
  for (const c of categories) {
    const el = document.getElementById(c.id)
    if (el) observer.observe(el)
  }
})

onBeforeUnmount(() => observer?.disconnect())

/* ── Save / discard (the shared preview lifecycle) ─────────────────── */
const saving = ref(false)

async function save() {
  saving.value = true
  try {
    await prefs.save()
    notify.success(t('p11n.prefsSaved'), prefs.scope === 'server' ? t('p11n.savedServer') : t('p11n.savedLocal'))
  } finally {
    saving.value = false
  }
}

function discard() {
  prefs.discard()
  notify.info(t('p11n.prefsDiscarded'))
}
</script>

<template>
  <div class="mx-auto max-w-[1400px]">
    <!-- Mobile category chips — sticky in flow below the 56px topbar, so it
         can never overlap the page header or the cards. -->
    <div class="sticky top-14 z-30 -mx-4 border-b border-slate-200 bg-white/95 px-4 py-2 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95 lg:hidden">
      <div class="flex gap-1.5 overflow-x-auto" role="tablist" :aria-label="t('p11n.title')">
        <a
          v-for="c in categories"
          :key="c.id"
          :href="`#${c.id}`"
          class="shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors"
          :class="activeSection === c.id
            ? 'bg-primary-600 text-white'
            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'">
          {{ t(c.labelKey) }}
        </a>
      </div>
    </div>

    <!-- Header -->
    <div class="mb-5 mt-4 flex flex-wrap items-end justify-between gap-3 lg:mt-0">
      <div>
        <h1 class="font-display text-xl font-bold text-slate-900 dark:text-slate-50">{{ t('p11n.title') }}</h1>
        <p class="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{{ t('p11n.subtitle') }}</p>
      </div>
      <div class="flex items-center gap-2">
        <span class="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          <Check :size="12" /> {{ prefs.scope === 'server' ? t('p11n.savedServer') : t('p11n.savedLocal') }}
        </span>
      </div>
    </div>

    <p class="mb-5 rounded-xl bg-gold-50 px-4 py-2.5 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
      {{ t('p11n.livePreviewNote') }}
    </p>

    <div class="flex gap-8">
      <!-- Category nav (desktop) -->
      <nav class="sticky top-20 hidden h-fit w-52 shrink-0 lg:block" :aria-label="t('p11n.title')">
        <ul class="space-y-0.5">
          <li v-for="c in categories" :key="c.id">
            <a
              :href="`#${c.id}`"
              class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors"
              :class="activeSection === c.id
                ? 'bg-primary-50 font-semibold text-primary-700 dark:bg-primary-950/40 dark:text-primary-300'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'"
              :aria-current="activeSection === c.id ? 'true' : undefined">
              <component :is="c.icon" :size="15" class="shrink-0" />
              {{ t(c.labelKey) }}
            </a>
          </li>
        </ul>
      </nav>

      <!-- Sections — bottom padding clears the sticky save/discard bar. -->
      <div class="min-w-0 flex-1 space-y-6 pb-24 lg:pb-0" :class="{ 'lg:pb-20': prefs.dirty }">
        <section id="themes" class="scroll-mt-28 lg:scroll-mt-24"><ThemesSection /></section>
        <section id="colors" class="scroll-mt-28 lg:scroll-mt-24"><ColorsSection /></section>
        <section id="navigation" class="scroll-mt-28 lg:scroll-mt-24"><NavigationSection /></section>
        <section id="sidebar" class="scroll-mt-28 lg:scroll-mt-24"><SidebarSection /></section>
        <section id="navbar" class="scroll-mt-28 lg:scroll-mt-24"><NavbarSection /></section>
        <section id="right-panel" class="scroll-mt-28 lg:scroll-mt-24"><PanelSection /></section>
        <section id="dashboard" class="scroll-mt-28 lg:scroll-mt-24"><DashboardSection /></section>
        <section id="typography" class="scroll-mt-28 lg:scroll-mt-24"><TypographySection /></section>
        <section id="density" class="scroll-mt-28 lg:scroll-mt-24"><DensitySection /></section>
        <section id="accessibility" class="scroll-mt-28 lg:scroll-mt-24"><AccessibilitySection /></section>
        <section id="reset" class="scroll-mt-28 lg:scroll-mt-24"><ResetSection /></section>
      </div>
    </div>

    <!-- Sticky dirty bar — the container is pointer-transparent so it never
         blocks clicks on the page strip behind it. -->
    <div
      v-if="prefs.dirty"
      class="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4"
      role="status"
      aria-live="polite">
      <div class="pointer-events-auto flex items-center gap-3 rounded-2xl bg-slate-900 px-4 py-3 shadow-pop ring-1 ring-white/10 dark:bg-slate-800">
        <span class="flex size-2 shrink-0 rounded-full bg-gold-400" aria-hidden="true" />
        <span class="text-sm text-slate-100">{{ t('p11n.dirtyBar') }}</span>
        <Button variant="primary" size="sm" :loading="saving" @click="save">{{ t('common.save') }}</Button>
        <Button variant="ghost" size="sm" class="!text-slate-300 hover:!bg-white/10" @click="discard">
          <X :size="13" /> {{ t('common.cancel') }}
        </Button>
      </div>
    </div>
  </div>
</template>
