<script setup lang="ts">
/**
 * PanelSection — right contextual panel: enable/disable, width, and widget
 * visibility/order. Widgets requiring a permission the user lacks are shown
 * locked (the panel host hides them at render time regardless).
 */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowDown, ArrowUp, Eye, EyeOff, Lock, Plus, X } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Switch from '@/components/ui/Switch.vue'
import Icon from '@/components/ui/Icon.vue'
import { usePersonalizationStore } from '@/personalization/store'
import { useAuthStore } from '@/stores/auth'
import { PANEL_WIDGETS, PANEL_WIDGET_ORDER } from '@/components/panel/registry'
import type { PanelWidgetId } from '@/personalization/types'

const { t } = useI18n()
const prefs = usePersonalizationStore()
const auth = useAuthStore()

const panel = computed(() => prefs.config.rightPanel)

/** Enabled widgets in render order. */
const enabled = computed<PanelWidgetId[]>(() => panel.value.widgets)

/** Disabled widgets in registry order. */
const disabled = computed<PanelWidgetId[]>(() => PANEL_WIDGET_ORDER.filter((id) => !enabled.value.includes(id)))

function canUse(id: PanelWidgetId): boolean {
  const perm = PANEL_WIDGETS[id].permission
  return !perm || auth.can(perm)
}

function toggle(id: PanelWidgetId) {
  if (!canUse(id)) return
  const next = enabled.value.includes(id)
    ? enabled.value.filter((w) => w !== id)
    : [...enabled.value, id]
  prefs.setPanelWidgets(next)
}

function move(id: PanelWidgetId, dir: -1 | 1) {
  const list = [...enabled.value]
  const from = list.indexOf(id)
  const to = from + dir
  if (from < 0 || to < 0 || to >= list.length) return
  ;[list[from], list[to]] = [list[to], list[from]]
  prefs.setPanelWidgets(list)
}

/* Drag reorder among enabled widgets. */
const dragId = ref<PanelWidgetId | null>(null)
const dropId = ref<PanelWidgetId | null>(null)

function onDrop(target: PanelWidgetId) {
  if (dragId.value && dragId.value !== target) {
    const list = [...enabled.value]
    const from = list.indexOf(dragId.value)
    const to = list.indexOf(target)
    if (from >= 0 && to >= 0) {
      const [moved] = list.splice(from, 1)
      list.splice(to, 0, moved!)
      prefs.setPanelWidgets(list)
    }
  }
  dragId.value = null
  dropId.value = null
}

function setWidth(v: number) {
  prefs.setPanelWidth(v)
}
</script>

<template>
  <Card :title="t('p11n.catRightPanel')">
    <Switch
      :model-value="panel.enabled"
      :label="t('p11n.panelEnabled')"
      @update:model-value="prefs.setPanelEnabled(Boolean($event))" />

    <div class="mt-4">
      <div class="mb-1 flex items-center justify-between">
        <span class="text-sm text-slate-700 dark:text-slate-300">{{ t('p11n.panelWidth') }}</span>
        <span class="text-xs tabular-nums text-slate-400">{{ panel.width }}px</span>
      </div>
      <input
        type="range"
        min="300"
        max="440"
        step="4"
        :value="panel.width"
        :disabled="!panel.enabled"
        class="w-full accent-primary-600 disabled:opacity-40"
        :aria-label="t('p11n.panelWidth')"
        @change="setWidth(Number(($event.target as HTMLInputElement).value))" />
    </div>

    <div class="mt-5">
      <p class="mb-1 text-sm font-medium text-slate-700 dark:text-slate-300">{{ t('p11n.panelWidgets') }}</p>
      <p class="mb-2 text-xs text-slate-500 dark:text-slate-400">{{ t('p11n.panelWidgetsHint') }}</p>

      <!-- Enabled widgets (reorderable) -->
      <ul v-if="enabled.length" class="space-y-1">
        <li
          v-for="id in enabled"
          :key="id"
          class="flex items-center gap-2 rounded-xl border px-2.5 py-2 transition-colors"
          :class="dropId === id && dragId && dragId !== id
            ? 'border-primary-400 ring-1 ring-primary-300'
            : 'border-slate-200 dark:border-slate-700'"
          draggable="true"
          @dragstart="dragId = id"
          @dragover.prevent="dropId = id"
          @drop.prevent="onDrop(id)">
          <Icon :name="PANEL_WIDGETS[id].icon" :size="14" class="shrink-0 text-slate-400" />
          <span class="min-w-0 flex-1 truncate text-sm text-slate-700 dark:text-slate-200">{{ t(PANEL_WIDGETS[id].labelKey) }}</span>
          <button
            type="button"
            class="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            :aria-label="t('common.prev')"
            :title="t('common.prev')"
            @click="move(id, -1)">
            <ArrowUp :size="13" />
          </button>
          <button
            type="button"
            class="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            :aria-label="t('common.next')"
            :title="t('common.next')"
            @click="move(id, 1)">
            <ArrowDown :size="13" />
          </button>
          <button
            type="button"
            class="rounded p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            :title="t('p11n.navHide')"
            :aria-label="t('p11n.navHide')"
            @click="toggle(id)">
            <X :size="14" />
          </button>
        </li>
      </ul>

      <!-- Disabled widgets -->
      <div v-if="disabled.length" class="mt-2 space-y-1">
        <button
          v-for="id in disabled"
          :key="id"
          type="button"
          :disabled="!canUse(id)"
          class="flex w-full items-center gap-2 rounded-xl border border-dashed px-2.5 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          :class="canUse(id)
            ? 'border-slate-300 text-slate-500 hover:border-slate-400 dark:border-slate-600 dark:text-slate-400'
            : 'border-slate-200 text-slate-400 dark:border-slate-800'"
          @click="toggle(id)">
          <EyeOff :size="14" class="shrink-0 text-slate-300 dark:text-slate-600" />
          <span class="min-w-0 flex-1 truncate">{{ t(PANEL_WIDGETS[id].labelKey) }}</span>
          <Lock v-if="!canUse(id)" :size="13" class="shrink-0 text-slate-300 dark:text-slate-600" />
          <Plus v-else :size="13" class="shrink-0 text-slate-400" />
        </button>
      </div>

      <p v-else-if="!enabled.length" class="mt-1 text-xs text-slate-400">{{ t('p11n.panelEmpty') }}</p>
    </div>
  </Card>
</template>
