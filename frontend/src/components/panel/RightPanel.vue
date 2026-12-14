<script setup lang="ts">
/**
 * RightPanel — the contextual side panel. Renders the user's chosen widgets
 * (ordered, permission-filtered), supports collapsed strip mode and a drag
 * resize handle. Width persists via the personalization store.
 * Hidden below xl (mobile stays focused on content).
 */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { PanelRightClose, PanelRightOpen } from 'lucide-vue-next'
import Icon from '@/components/ui/Icon.vue'
import { usePersonalizationStore } from '@/personalization/store'
import { useAuthStore } from '@/stores/auth'
import { PANEL_WIDGETS } from './registry'
import type { PanelWidgetId } from '@/personalization/types'

const { t } = useI18n()
const prefs = usePersonalizationStore()
const auth = useAuthStore()

const collapsed = ref(false)
const resizing = ref(false)

/** The panel starts below the top-nav row in horizontal layouts. */
const panelTop = computed(() =>
  prefs.config.navigation.layout === 'topnav' || prefs.config.navigation.layout === 'topnav-sidebar' ? 'top-28' : 'top-14',
)

const widgets = computed(() => {
  const out: PanelWidgetId[] = []
  for (const id of prefs.config.rightPanel.widgets) {
    const def = PANEL_WIDGETS[id]
    if (!def) continue
    if (def.permission && !auth.can(def.permission)) continue
    out.push(id)
  }
  return out
})

const width = computed(() => prefs.config.rightPanel.width)

/* Drag-to-resize (pointer events; works with touch + keyboard fallback in settings). */
let startX = 0
let startW = 0
function onResizeStart(e: PointerEvent) {
  resizing.value = true
  startX = e.clientX
  startW = width.value
  window.addEventListener('pointermove', onResizeMove)
  window.addEventListener('pointerup', onResizeEnd)
}
function onResizeMove(e: PointerEvent) {
  const delta = startX - e.clientX
  prefs.setPanelWidth(startW + delta)
}
function onResizeEnd() {
  resizing.value = false
  window.removeEventListener('pointermove', onResizeMove)
  window.removeEventListener('pointerup', onResizeEnd)
}
</script>

<template>
  <aside
    v-if="prefs.config.rightPanel.enabled && !prefs.focusMode"
    data-av-panel
    class="fixed bottom-0 right-0 z-20 hidden flex-col border-l border-slate-200 bg-white transition-[width] dark:border-slate-800 dark:bg-slate-900 xl:flex"
    :class="panelTop"
    :style="{ width: collapsed ? '3rem' : `${width}px` }"
    aria-label="Panel kontekstual">
    <!-- Resize handle -->
    <div
      v-if="!collapsed"
      class="absolute inset-y-0 left-0 z-10 w-1.5 cursor-col-resize hover:bg-primary-500/30"
      role="separator"
      :aria-label="t('p11n.panelResize')"
      aria-orientation="vertical"
      @pointerdown.prevent="onResizeStart" />

    <!-- Collapsed strip -->
    <div v-if="collapsed" class="flex flex-col items-center gap-1 py-3">
      <button
        type="button"
        class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
        :title="t('p11n.panelToggle')"
        @click="collapsed = false">
        <PanelRightOpen :size="16" />
        <span class="sr-only">{{ t('p11n.panelToggle') }}</span>
      </button>
      <button
        v-for="id in widgets" :key="id" type="button"
        class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
        :title="t(PANEL_WIDGETS[id].labelKey)"
        @click="collapsed = false">
        <Icon :name="PANEL_WIDGETS[id].icon" :size="16" />
        <span class="sr-only">{{ t(PANEL_WIDGETS[id].labelKey) }}</span>
      </button>
    </div>

    <!-- Expanded panel -->
    <template v-else>
      <div class="flex h-12 shrink-0 items-center justify-between border-b border-slate-100 px-3 dark:border-slate-800">
        <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">{{ t('p11n.panelToggle') }}</p>
        <button
          type="button"
          class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          :title="t('common.close')"
          @click="collapsed = true">
          <PanelRightClose :size="16" />
          <span class="sr-only">{{ t('common.close') }}</span>
        </button>
      </div>
      <div class="flex-1 overflow-y-auto px-2 py-3">
        <p v-if="widgets.length === 0" class="px-2 py-8 text-center text-xs text-slate-400">{{ t('p11n.panelEmpty') }}</p>
        <section v-for="id in widgets" :key="id" class="mb-4 last:mb-0">
          <h3 class="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {{ t(PANEL_WIDGETS[id].labelKey) }}
          </h3>
          <component :is="PANEL_WIDGETS[id].component" />
        </section>
      </div>
    </template>
  </aside>
</template>
