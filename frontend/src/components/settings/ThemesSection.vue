<script setup lang="ts">
/**
 * ThemesSection — preset gallery. Clicking a card applies it immediately as a
 * live preview; persistence happens through the shared Save/Discard bar.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Card from '@/components/ui/Card.vue'
import { usePersonalizationStore } from '@/personalization/store'
import { THEME_PRESETS } from '@/theme/presets'

const { t, locale } = useI18n()
const prefs = usePersonalizationStore()

const active = computed(() => prefs.config.theme.preset)

function apply(id: 'light' | 'dark' | 'system' | 'midnight' | 'ocean' | 'forest' | 'graphite' | 'sandstone' | 'tidal' | 'custom') {
  prefs.setTheme(id)
}

/* Bilingual preset labels (presets carry L objects). */
const l = (v: { id: string; en: string }) => (locale.value === 'en' ? v.en : v.id)

const customSwatch = computed(() => {
  const c = prefs.config.theme.custom
  return [c?.primary ?? '#1d3a72', c?.accent ?? '#cfa84b', c?.surface ?? '#ffffff']
})
</script>

<template>
  <Card :title="t('p11n.catThemes')">
    <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <!-- System -->
      <button
        type="button"
        :aria-pressed="active === 'system'"
        class="flex flex-col gap-2 rounded-xl border p-3 text-left transition-colors"
        :class="active === 'system'
          ? 'border-primary-500 bg-primary-50/60 ring-1 ring-primary-400 dark:border-primary-500 dark:bg-primary-950/30'
          : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'"
        @click="apply('system')">
        <span class="flex h-10 overflow-hidden rounded-lg ring-1 ring-inset ring-black/5 dark:ring-white/10" aria-hidden="true">
          <span class="flex-1 bg-slate-100" />
          <span class="flex-1 bg-slate-900" />
        </span>
        <span class="flex items-center gap-1.5 text-sm font-medium" :class="active === 'system' ? 'text-primary-800 dark:text-primary-200' : 'text-slate-700 dark:text-slate-200'">
          {{ t('app.system') }}
          <svg v-if="active === 'system'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" class="size-3.5 shrink-0" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
        </span>
        <span class="text-xs text-slate-500 dark:text-slate-400">{{ t('p11n.themeSystemNote') }}</span>
      </button>

      <!-- Concrete presets -->
      <button
        v-for="p in THEME_PRESETS"
        :key="p.id"
        type="button"
        :aria-pressed="active === p.id"
        class="flex flex-col gap-2 rounded-xl border p-3 text-left transition-colors"
        :class="active === p.id
          ? 'border-primary-500 bg-primary-50/60 ring-1 ring-primary-400 dark:border-primary-500 dark:bg-primary-950/30'
          : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'"
        @click="apply(p.id)">
        <span class="flex h-10 gap-1 overflow-hidden rounded-lg p-1 ring-1 ring-inset ring-black/5 dark:ring-white/10" :style="{ background: p.swatch.bg }" aria-hidden="true">
          <span class="flex flex-1 flex-col justify-center gap-1">
            <span class="h-1.5 w-4/5 rounded-full" :style="{ background: p.swatch.primary }" />
            <span class="h-1.5 w-3/5 rounded-full" :style="{ background: p.swatch.accent }" />
          </span>
          <span class="flex-1 rounded-md" :style="{ background: p.swatch.surface }" />
        </span>
        <span class="flex items-center gap-1.5 text-sm font-medium" :class="active === p.id ? 'text-primary-800 dark:text-primary-200' : 'text-slate-700 dark:text-slate-200'">
          {{ l(p.label) }}
          <svg v-if="active === p.id" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" class="size-3.5 shrink-0" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
        </span>
        <span class="text-xs text-slate-500 dark:text-slate-400">{{ l(p.description) }}</span>
      </button>

      <!-- Custom entry point -->
      <button
        type="button"
        :aria-pressed="active === 'custom'"
        class="flex flex-col gap-2 rounded-xl border border-dashed p-3 text-left transition-colors"
        :class="active === 'custom'
          ? 'border-primary-500 bg-primary-50/60 ring-1 ring-primary-400 dark:border-primary-500 dark:bg-primary-950/30'
          : 'border-slate-300 hover:border-slate-400 dark:border-slate-600 dark:hover:border-slate-500'"
        @click="apply('custom')">
        <span class="flex h-10 items-center justify-center gap-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60" aria-hidden="true">
          <span
            v-for="c in customSwatch"
            :key="c"
            class="size-4 rounded-full ring-1 ring-inset ring-black/10 dark:ring-white/20"
            :style="{ background: c }" />
        </span>
        <span class="flex items-center gap-1.5 text-sm font-medium" :class="active === 'custom' ? 'text-primary-800 dark:text-primary-200' : 'text-slate-700 dark:text-slate-200'">
          {{ t('p11n.customBuilder') }}<template v-if="prefs.config.theme.custom?.name"> · {{ prefs.config.theme.custom.name }}</template>
        </span>
        <span class="text-xs text-slate-500 dark:text-slate-400">{{ t('p11n.catColors') }} →</span>
      </button>
    </div>
  </Card>
</template>
