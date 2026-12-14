<script setup lang="ts">
/**
 * DashboardGrid — the personalized dashboard canvas.
 * · View mode: renders the active view's widgets (permission-filtered).
 * · Edit mode: drag-and-drop reordering (with keyboard alternative),
 *   width/height cycling, remove, and an add-widget catalog.
 * Edits apply live and persist immediately (dashboard layout is a quick
 * interaction, not a staged settings change).
 */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ChevronDown, ChevronUp, GripVertical, Maximize2, Pencil, Plus, X } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Icon from '@/components/ui/Icon.vue'
import { usePersonalizationStore } from '@/personalization/store'
import { useAuthStore } from '@/stores/auth'
import { DASHBOARD_WIDGETS, SPAN_CLASS, SPAN_STEPS, HEIGHT_STEPS } from './registry'
import type { DashboardWidgetId, WidgetPlacement } from '@/personalization/types'

const { t } = useI18n()
const prefs = usePersonalizationStore()
const auth = useAuthStore()

const editMode = ref(false)
const adding = ref(false)

const view = computed(() => prefs.activeDashboardView)

/** Widgets the user can see in this view (permission-filtered). */
const placements = computed(() => (view.value?.widgets ?? []).filter((w) => !!DASHBOARD_WIDGETS[w.id]))
const visiblePlacements = computed(() => (editMode.value ? placements.value : placements.value.filter((w) => hasPermission(w.id))))

function hasPermission(id: DashboardWidgetId): boolean {
  const def = DASHBOARD_WIDGETS[id]
  return !def.permission || auth.can(def.permission)
}

function persist(widgets: WidgetPlacement[]) {
  if (view.value) {
    prefs.patchDashboardWidgets(view.value.id, widgets)
    void prefs.save()
  }
}

/* ── Drag & drop (native HTML5; keyboard alternative below) ────────── */
const dragIndex = ref<number | null>(null)
const dropIndex = ref<number | null>(null)

function onDragStart(index: number) {
  dragIndex.value = index
}
function onDragOver(index: number) {
  if (dragIndex.value === null) return
  dropIndex.value = index
}
function onDrop() {
  if (dragIndex.value === null || dropIndex.value === null || dragIndex.value === dropIndex.value) {
    dragIndex.value = null
    dropIndex.value = null
    return
  }
  const list = [...placements.value]
  const [moved] = list.splice(dragIndex.value, 1)
  list.splice(dropIndex.value, 0, moved)
  persist(list)
  dragIndex.value = null
  dropIndex.value = null
}
function movePlacement(index: number, dir: -1 | 1) {
  const target = index + dir
  if (target < 0 || target >= placements.value.length) return
  const list = [...placements.value]
  ;[list[index], list[target]] = [list[target], list[index]]
  persist(list)
}

/* ── Resize / remove ────────────────────────────────────────────────── */
function cycleWidth(index: number) {
  const list = [...placements.value]
  const cur = list[index].w
  list[index] = { ...list[index], w: SPAN_STEPS[(SPAN_STEPS.indexOf(cur) + 1) % SPAN_STEPS.length] }
  persist(list)
}
function cycleHeight(index: number) {
  const list = [...placements.value]
  const cur = list[index].h
  list[index] = { ...list[index], h: HEIGHT_STEPS[(HEIGHT_STEPS.indexOf(cur) + 1) % HEIGHT_STEPS.length] }
  persist(list)
}
function removeWidget(index: number) {
  persist(placements.value.filter((_, i) => i !== index))
}

/* ── Add-widget catalog ─────────────────────────────────────────────── */
function widgetInUse(id: DashboardWidgetId): boolean {
  return placements.value.some((w) => w.id === id)
}
function addWidget(id: DashboardWidgetId) {
  const def = DASHBOARD_WIDGETS[id]
  if (widgetInUse(id)) return
  persist([...placements.value, { id, w: def.defaultSize.w, h: def.defaultSize.h }])
}
</script>

<template>
  <div>
    <!-- Toolbar -->
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <p class="text-xs text-slate-400">{{ t('p11n.dashboardViewsHint') }}</p>
      <div class="flex items-center gap-2">
        <Button v-if="!editMode" variant="secondary" size="sm" @click="editMode = true">
          <Pencil :size="13" /> {{ t('p11n.dashboardEdit') }}
        </Button>
        <template v-else>
          <Button variant="secondary" size="sm" @click="adding = !adding">
            <Plus :size="13" /> {{ t('p11n.dashboardAddWidget') }}
          </Button>
          <Button variant="secondary" size="sm" @click="view && (prefs.resetDashboardView(view.id), void prefs.save())">
            {{ t('p11n.dashboardReset') }}
          </Button>
          <Button variant="primary" size="sm" @click="editMode = false">
            {{ t('p11n.dashboardDone') }}
          </Button>
        </template>
      </div>
    </div>

    <!-- Add-widget catalog -->
    <Card v-if="adding && editMode" pad-class="p-4" class="mb-4">
      <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <button
          v-for="def in Object.values(DASHBOARD_WIDGETS)" :key="def.id" type="button"
          class="flex items-center gap-2.5 rounded-xl border p-3 text-left text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          :class="widgetInUse(def.id) || !hasPermission(def.id)
            ? 'border-slate-100 text-slate-400 dark:border-slate-800'
            : 'border-slate-200 text-slate-700 hover:border-primary-300 hover:bg-primary-50/40 dark:border-slate-700 dark:text-slate-200 dark:hover:border-primary-700 dark:hover:bg-primary-950/30'"
          :disabled="widgetInUse(def.id) || !hasPermission(def.id)"
          @click="addWidget(def.id)">
          <Icon :name="def.id === 'quick-links' ? 'dashboard' : 'chart'" :size="15" class="shrink-0 text-slate-400" />
          <span class="min-w-0 flex-1">
            <span class="block truncate font-medium">{{ t(def.labelKey) }}</span>
            <span class="mt-0.5 block text-[10px] text-slate-400">
              {{ widgetInUse(def.id) ? t('common.active') : hasPermission(def.id) ? t('p11n.dashboardAddWidget') : t('p11n.dashboardHiddenPerm') }}
            </span>
          </span>
        </button>
      </div>
    </Card>

    <!-- Empty view -->
    <Card v-if="visiblePlacements.length === 0" class="mb-4">
      <p class="py-10 text-center text-sm text-slate-400">{{ t('p11n.dashboardNoWidgets') }}</p>
    </Card>

    <!-- Grid -->
    <div class="grid grid-cols-12 gap-[var(--av-page-gap)]">
      <div
        v-for="(w, index) in visiblePlacements"
        :key="w.id"
        class="col-span-12"
        :class="SPAN_CLASS[w.w]">
        <div
          class="h-full"
          :class="[editMode && dropIndex === index && dragIndex !== index ? 'opacity-50 ring-2 ring-primary-400 ring-offset-2 rounded-2xl' : '']"
          :draggable="editMode"
          @dragstart="onDragStart(index)"
          @dragover.prevent="onDragOver(index)"
          @drop.prevent="onDrop">
          <div class="relative h-full">
            <!-- Edit-mode controls -->
            <div
              v-if="editMode"
              class="absolute -top-2 right-2 z-10 flex items-center gap-0.5 rounded-lg bg-slate-700 px-1 py-0.5 text-white shadow-raised">
              <span class="cursor-grab px-1 text-slate-300" :title="t('p11n.dashboardWidgetDrag')" aria-hidden="true">
                <GripVertical :size="13" />
              </span>
              <button type="button" class="rounded p-0.5 hover:bg-white/20" :title="t('p11n.dashboardWidth')" :aria-label="t('p11n.dashboardWidth')" @click="cycleWidth(index)">
                <Maximize2 :size="12" />
              </button>
              <button type="button" class="rounded p-0.5 hover:bg-white/20" :title="t('p11n.dashboardHeight')" :aria-label="t('p11n.dashboardHeight')" @click="cycleHeight(index)">
                <ChevronUp :size="12" />
              </button>
              <button type="button" class="rounded p-0.5 hover:bg-white/20" :title="t('common.prev')" :aria-label="t('common.prev')" @click="movePlacement(index, -1)">
                <ChevronDown :size="12" class="-rotate-90" />
              </button>
              <button type="button" class="rounded p-0.5 hover:bg-white/20" :title="t('common.next')" :aria-label="t('common.next')" @click="movePlacement(index, 1)">
                <ChevronDown :size="12" class="rotate-[-90deg]" style="transform: rotate(-90deg)" />
              </button>
              <button type="button" class="rounded p-0.5 hover:bg-white/20" :title="t('p11n.dashboardRemoveWidget')" :aria-label="t('p11n.dashboardRemoveWidget')" @click="removeWidget(index)">
                <X :size="12" />
              </button>
            </div>
            <Card :title="t(DASHBOARD_WIDGETS[w.id].labelKey)" class="h-full">
              <template #actions>
                <span v-if="editMode" class="text-[10px] tabular-nums text-slate-400">{{ w.w }}/{{ w.h }}</span>
              </template>
              <component
                :is="DASHBOARD_WIDGETS[w.id].component"
                v-bind="DASHBOARD_WIDGETS[w.id].props"
                :height="w.h" />
            </Card>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
