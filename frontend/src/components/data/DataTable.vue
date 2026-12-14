<script setup lang="ts">
/**
 * DataTable — the enterprise table used by every module.
 * Capabilities: server-side pagination (events), sorting, column
 * visibility, column resizing (drag, persisted per view), saved views
 * (localStorage per `viewKey`), row selection + bulk action bar, status /
 * pill rendering, loading skeletons, empty & error states, responsive
 * horizontal scroll, sticky header, virtual scrolling for large datasets
 * (auto above 500 rows).
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToastStore } from '@/stores/toast'
import { Check, ArrowUpDown, ArrowDown, ArrowUp, EyeOff, Bookmark, Trash2, X } from 'lucide-vue-next'
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import Badge from '@/components/ui/Badge.vue'
import Pagination from '@/components/ui/Pagination.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import { formatDate, formatIDR, formatNumber, formatMonth, formatQty } from '@/utils/format'
import type { ColumnDef } from '@/types'

const props = withDefaults(
  defineProps<{
    columns: ColumnDef[]
    rows: Record<string, unknown>[]
    rowKey?: string
    loading?: boolean
    error?: string
    selectable?: boolean
    sortKey?: string
    sortOrder?: 'asc' | 'desc'
    page?: number
    perPage?: number
    total?: number
    dense?: boolean
    /** Persistence key for saved views & column widths (e.g. docKey). */
    viewKey?: string
    /** Override virtual scrolling (auto-activates above 500 rows). */
    virtual?: boolean
    /** Sticky table header inside the scroll container. */
    stickyHeader?: boolean
  }>(),
  { rowKey: 'id', loading: false, page: 1, perPage: 20, total: 0, stickyHeader: true },
)
const emit = defineEmits<{
  (e: 'sort', key: string, order: 'asc' | 'desc'): void
  (e: 'row-click', row: Record<string, unknown>): void
  (e: 'selection', ids: string[]): void
  (e: 'update:page', v: number): void
  (e: 'update:perPage', v: number): void
  (e: 'retry'): void
}>()
const { locale, t } = useI18n()
const toast = useToastStore()

/* ── Column visibility ───────────────────────────────────────────── */
const hiddenKeys = ref<string[]>(props.columns.filter((c) => c.hidden).map((c) => c.key))
watch(
  () => props.columns,
  (cols) => (hiddenKeys.value = cols.filter((c) => c.hidden).map((c) => c.key)),
)
const visibleColumns = computed(() => props.columns.filter((c) => !hiddenKeys.value.includes(c.key)))
const allIds = computed(() => props.rows.map((r) => String(r[props.rowKey])))

/* ── Column widths / resizing ─────────────────────────────────────── */
const widths = ref<Record<string, number>>({})
const VIRTUAL_MIN = 500
const virtualOn = computed(() => props.virtual ?? props.rows.length > VIRTUAL_MIN)

let resizing: { key: string; startX: number; startW: number } | null = null
function startResize(e: PointerEvent, col: ColumnDef) {
  resizing = { key: col.key, startX: e.clientX, startW: widths.value[col.key] ?? defaultWidth(col) }
  document.body.style.cursor = 'col-resize'
  window.addEventListener('pointermove', onResizeMove)
  window.addEventListener('pointerup', stopResize)
}
function onResizeMove(e: PointerEvent) {
  if (!resizing) return
  const w = Math.max(60, Math.min(720, resizing.startW + e.clientX - resizing.startX))
  widths.value[resizing.key] = Math.round(w)
}
function stopResize() {
  resizing = null
  document.body.style.cursor = ''
  window.removeEventListener('pointermove', onResizeMove)
  window.removeEventListener('pointerup', stopResize)
}
onBeforeUnmount(stopResize)
function defaultWidth(col: ColumnDef): number {
  return ['money', 'qty', 'number', 'percent'].includes(col.type ?? '') ? 140 : 180
}

/* ── Saved views (persisted per viewKey) ──────────────────────────── */
interface SavedView { name: string; hiddenKeys: string[]; widths: Record<string, number> }
const savedViews = ref<SavedView[]>([])
const newViewName = ref('')

function loadViews() {
  if (!props.viewKey) return
  try {
    savedViews.value = JSON.parse(localStorage.getItem(`averro.view.${props.viewKey}`) ?? '[]') as SavedView[]
  } catch {
    savedViews.value = []
  }
}
function persistViews() {
  if (!props.viewKey) return
  localStorage.setItem(`averro.view.${props.viewKey}`, JSON.stringify(savedViews.value))
}
onMounted(loadViews)

function saveCurrentView() {
  const name = newViewName.value.trim()
  if (!name || !props.viewKey) return
  const dup = savedViews.value.find((v) => v.name === name)
  const view: SavedView = { name, hiddenKeys: [...hiddenKeys.value], widths: { ...widths.value } }
  if (dup) Object.assign(dup, view)
  else savedViews.value = [...savedViews.value, view]
  persistViews()
  newViewName.value = ''
  toast.success(t('table.viewSaved'), name)
}
function applyView(view: SavedView) {
  hiddenKeys.value = [...view.hiddenKeys]
  widths.value = { ...view.widths }
  toast.info(t('table.viewApplied'), view.name)
}
function deleteView(name: string) {
  savedViews.value = savedViews.value.filter((v) => v.name !== name)
  persistViews()
  toast.info(t('table.viewDeleted'), name)
}

/* ── Selection ─────────────────────────────────────────────────────── */
const selected = ref<string[]>([])
watch(allIds, () => (selected.value = []))
watch(selected, (v) => emit('selection', v))
const allSelected = computed(() => allIds.value.length > 0 && selected.value.length === allIds.value.length)

function toggleAll() {
  selected.value = allSelected.value ? [] : [...allIds.value]
}
function toggleRow(id: string) {
  selected.value = selected.value.includes(id) ? selected.value.filter((x) => x !== id) : [...selected.value, id]
}
function clearSelection() {
  selected.value = []
}

/* ── Sorting ─────────────────────────────────────────────────────── */
function onSort(key: string) {
  const next: 'asc' | 'desc' = props.sortKey === key && props.sortOrder === 'asc' ? 'desc' : 'asc'
  emit('sort', key, next)
}

/* ── Cell rendering ──────────────────────────────────────────────── */
function cellText(row: Record<string, unknown>, col: ColumnDef): string {
  const v = row[col.key]
  if (v === null || v === undefined || v === '') return '—'
  if (typeof v === 'boolean') return v ? t('common.yes_small') : t('common.no_small')
  if (typeof v === 'object') {
    const obj = v as Record<string, unknown>
    if ('id' in obj && 'en' in obj) return locale.value === 'id' ? String(obj.id) : String(obj.en)
    return JSON.stringify(v)
  }
  return String(v)
}

function displayValue(row: Record<string, unknown>, col: ColumnDef): string {
  const v = row[col.key]
  if (v === null || v === undefined || v === '') return '—'
  switch (col.type) {
    case 'money':
      return formatIDR(Number(v))
    case 'qty':
      return formatQty(Number(v))
    case 'number':
      return formatNumber(Number(v))
    case 'percent':
      return `${formatNumber(Number(v), 1)}%`
    case 'date':
      return formatDate(String(v))
    case 'datetime':
      return formatDate(String(v), true)
    case 'period':
      return formatMonth(String(v), locale.value as 'id' | 'en')
    default:
      return cellText(row, col)
  }
}

function pillInfo(row: Record<string, unknown>, col: ColumnDef): { label: string; class: string } | null {
  if (!col.pills) return null
  const v = String(row[col.key] ?? '')
  const p = col.pills[v]
  if (!p) return null
  const label = p.label ? (locale.value === 'id' ? p.label.id : p.label.en) : v
  return { label, class: p.class }
}

const alignClass = (col: ColumnDef) =>
  col.align === 'right' || (['money', 'qty', 'number', 'percent'].includes(col.type ?? '') ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left')

/* ── Virtual scrolling (window over large datasets) ───────────────── */
const ROW_H = 44
const scrollEl = ref<HTMLElement | null>(null)
const scrollTop = ref(0)
const viewportH = ref(640)

function onScroll(e: Event) {
  scrollTop.value = (e.target as HTMLElement).scrollTop
}
function trackViewport() {
  if (scrollEl.value) viewportH.value = scrollEl.value.clientHeight
}

const vStart = computed(() => Math.max(0, Math.floor(scrollTop.value / ROW_H) - 6))
const vCount = computed(() => Math.ceil(viewportH.value / ROW_H) + 12)
const vRows = computed(() => (virtualOn.value ? props.rows.slice(vStart.value, vStart.value + vCount.value) : props.rows))
const padTop = computed(() => (virtualOn.value ? vStart.value * ROW_H : 0))
const padBottom = computed(() => (virtualOn.value ? Math.max(0, (props.rows.length - vStart.value - vCount.value) * ROW_H) : 0))

onMounted(() => {
  trackViewport()
  window.addEventListener('resize', trackViewport)
})
onBeforeUnmount(() => window.removeEventListener('resize', trackViewport))
</script>

<template>
  <div class="overflow-hidden rounded-2xl bg-white shadow-card dark:bg-slate-900 dark:ring-1 dark:ring-slate-800">
    <!-- Toolbar: bulk bar / views / column visibility -->
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2 dark:border-slate-800">
      <div class="flex items-center gap-2">
        <!-- Bulk actions bar -->
        <div v-if="selectable && selected.length > 0" class="flex items-center gap-2 rounded-lg bg-primary-50 px-2.5 py-1.5 dark:bg-primary-950/50">
          <span class="text-xs font-semibold text-primary-700 dark:text-primary-300">{{ t('common.selected', { n: selected.length }) }}</span>
          <slot name="bulk-actions" :selected="selected" />
          <button type="button" class="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400"
            @click="clearSelection">
            <X :size="12" /> {{ t('table.clearSelection') }}
          </button>
        </div>
        <slot v-else name="toolbar-left" />
      </div>

      <div class="flex items-center gap-2">
        <!-- Saved views -->
        <Menu v-if="viewKey" as="div" class="relative">
          <MenuButton class="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">
            <Bookmark :size="14" /> {{ t('common.savedViews') }}
            <span v-if="savedViews.length" class="rounded-full bg-slate-100 px-1.5 text-[10px] dark:bg-slate-800">{{ savedViews.length }}</span>
          </MenuButton>
          <MenuItems class="absolute right-0 z-30 mt-1 w-64 rounded-xl bg-white p-1.5 shadow-pop ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
            <div class="flex items-center gap-1.5 px-1 pb-1.5">
              <input v-model="newViewName" type="text" :placeholder="t('table.viewNamePlaceholder')"
                class="w-full rounded-lg border-0 bg-slate-100 px-2 py-1.5 text-xs ring-1 ring-inset ring-transparent focus:ring-primary-500 dark:bg-slate-800 dark:text-slate-200"
                @keydown.enter.prevent="saveCurrentView" />
              <button type="button" class="shrink-0 rounded-lg bg-primary-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-primary-700" @click="saveCurrentView">
                {{ t('common.saveView') }}
              </button>
            </div>
            <p v-if="savedViews.length === 0" class="px-2 py-2 text-xs text-slate-400">{{ t('common.noData') }}</p>
            <MenuItem v-for="v in savedViews" :key="v.name" v-slot="{ active }">
              <div :class="['flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5', active ? 'bg-slate-100 dark:bg-slate-800' : '']">
                <button type="button" class="min-w-0 flex-1 truncate text-left text-sm text-slate-700 dark:text-slate-200" @click="applyView(v)">
                  {{ v.name }} <span class="text-[10px] text-slate-400">({{ columns.length - v.hiddenKeys.length }} {{ t('common.columns').toLowerCase() }})</span>
                </button>
                <button type="button" class="shrink-0 rounded p-1 text-slate-300 hover:text-rose-600 dark:hover:text-rose-400" :aria-label="`${t('common.deleteView')} ${v.name}`" @click.stop="deleteView(v.name)">
                  <Trash2 :size="13" />
                </button>
              </div>
            </MenuItem>
          </MenuItems>
        </Menu>

        <!-- Column visibility -->
        <Menu as="div" class="relative">
          <MenuButton class="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">
            <EyeOff :size="14" /> {{ t('common.columns') }}
          </MenuButton>
          <MenuItems class="absolute right-0 z-30 mt-1 w-56 rounded-xl bg-white p-1 shadow-pop ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
            <MenuItem v-for="col in columns" :key="col.key" v-slot="{ active }">
              <button type="button"
                :class="['flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm', active ? 'bg-slate-100 dark:bg-slate-800' : '']"
                @click="hiddenKeys.includes(col.key) ? (hiddenKeys = hiddenKeys.filter((k) => k !== col.key)) : (hiddenKeys = [...hiddenKeys, col.key])">
                <span class="truncate text-slate-700 dark:text-slate-200">{{ locale === 'id' ? col.label.id : col.label.en }}</span>
                <span class="text-xs" :class="hiddenKeys.includes(col.key) ? 'text-slate-400' : 'text-emerald-600'">
                  {{ hiddenKeys.includes(col.key) ? t('table.hideColumn') : t('table.showColumn') }}
                </span>
              </button>
            </MenuItem>
          </MenuItems>
        </Menu>
      </div>
    </div>

    <!-- Error -->
    <div v-if="error" class="p-4">
      <ErrorState :detail="error" @retry="emit('retry')" />
    </div>

    <!-- Table -->
    <div v-else :class="['overflow-x-auto', virtualOn ? 'overflow-y-auto max-h-[640px]' : '']" ref="scrollEl" @scroll.passive="onScroll">
      <table class="min-w-full divide-y divide-slate-100 text-sm dark:divide-slate-800">
        <colgroup>
          <col v-if="selectable" style="width: 40px" />
          <col v-for="col in visibleColumns" :key="col.key" :style="{ width: widths[col.key] ? `${widths[col.key]}px` : col.width ?? undefined }" />
          <col v-if="$slots.actions" style="width: 96px" />
        </colgroup>
        <thead :class="['bg-slate-50/80 dark:bg-slate-950/40', stickyHeader ? 'sticky top-0 z-10' : '']">
          <tr>
            <th v-if="selectable" scope="col" class="w-10 px-4 py-2.5">
              <input type="checkbox" :checked="allSelected" :indeterminate="selected.length > 0 && !allSelected"
                class="size-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 dark:border-slate-600 dark:bg-slate-800"
                :aria-label="t('table.selectedRows', { n: selected.length })" @change="toggleAll" />
            </th>
            <th v-for="col in visibleColumns" :key="col.key" scope="col"
              :class="['relative px-4 py-2.5 font-medium', dense ? 'text-[11px]' : 'text-xs', 'uppercase tracking-wide text-slate-500 dark:text-slate-400', alignClass(col), col.sortable === false ? '' : 'cursor-pointer select-none hover:text-slate-700 dark:hover:text-slate-200']"
              @click="col.sortable !== false && onSort(col.key)">
              <span class="inline-flex items-center gap-1">
                {{ locale === 'id' ? col.label.id : col.label.en }}
                <component :is="sortKey === col.key ? (sortOrder === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown" v-if="col.sortable !== false" :size="12" :class="sortKey === col.key ? 'text-primary-600' : 'text-slate-300 dark:text-slate-600'" />
              </span>
              <!-- Column resize handle -->
              <span role="separator" aria-orientation="vertical" :title="t('table.resizeHint')"
                class="absolute right-0 top-1/2 h-5 w-1.5 -translate-y-1/2 cursor-col-resize touch-none rounded-full bg-slate-200 opacity-40 transition-opacity hover:bg-primary-400/70 hover:opacity-100 dark:bg-slate-700"
                @pointerdown.stop.prevent="startResize($event, col)" @click.stop />
            </th>
            <th v-if="$slots.actions" scope="col" class="w-24 px-4 py-2.5 text-right text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {{ t('common.actions') }}
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <!-- Virtual padding top -->
          <tr v-if="padTop" :style="{ height: `${padTop}px` }" aria-hidden="true">
            <td :colspan="visibleColumns.length + (selectable ? 1 : 0) + ($slots.actions ? 1 : 0)" class="p-0" />
          </tr>
          <!-- Skeleton rows -->
          <template v-if="loading">
            <tr v-for="i in 8" :key="`sk-${i}`" class="animate-pulse">
              <td v-if="selectable" class="px-4 py-3"><div class="size-4 rounded bg-slate-100 dark:bg-slate-800" /></td>
              <td v-for="col in visibleColumns" :key="col.key" class="px-4 py-3">
                <div class="h-4 rounded bg-slate-100 dark:bg-slate-800" :style="{ width: `${40 + ((i * 13) % 50)}%` }" />
              </td>
              <td v-if="$slots.actions" class="px-4 py-3"><div class="h-4 w-10 rounded bg-slate-100 dark:bg-slate-800" /></td>
            </tr>
          </template>
          <!-- Data rows -->
          <template v-else>
            <tr v-for="row in vRows" :key="String(row[rowKey])"
              :class="['group transition-colors hover:bg-primary-50/50 dark:hover:bg-primary-950/25', selected.includes(String(row[rowKey])) ? 'bg-primary-50/70 dark:bg-primary-950/40' : '']"
              @click="emit('row-click', row)">
              <td v-if="selectable" class="px-4 py-2.5" @click.stop>
                <input type="checkbox" :checked="selected.includes(String(row[rowKey]))"
                  class="size-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 dark:border-slate-600 dark:bg-slate-800"
                  :aria-label="`Select ${row.docNumber ?? row[rowKey]}`" @change="toggleRow(String(row[rowKey]))" />
              </td>
              <td v-for="col in visibleColumns" :key="col.key" :class="[dense ? 'px-4 py-1.5' : 'px-4 py-2.5', alignClass(col), col.type === 'status' ? '' : 'text-slate-700 dark:text-slate-300']">
                <StatusBadge v-if="col.type === 'status'" :status="String(row[col.key] ?? 'DRAFT')" :short="dense" />
                <template v-else-if="pillInfo(row, col)">
                  <Badge :class="pillInfo(row, col)!.class" tone="default">{{ pillInfo(row, col)!.label }}</Badge>
                </template>
                <template v-else-if="col.type === 'bool'">
                  <Check v-if="row[col.key]" :size="15" class="text-emerald-600" />
                  <span v-else class="text-slate-400">{{ t('common.na') }}</span>
                </template>
                <span v-else :class="['block truncate max-w-xs', ['money', 'qty', 'number', 'percent'].includes(col.type ?? '') ? 'tnum font-medium text-slate-800 dark:text-slate-200' : '']"
                  :title="displayValue(row, col)">
                  {{ displayValue(row, col) }}
                </span>
              </td>
              <td v-if="$slots.actions" class="whitespace-nowrap px-4 py-2.5 text-right" @click.stop>
                <slot name="actions" :row="row" />
              </td>
            </tr>
          </template>
          <!-- Virtual padding bottom -->
          <tr v-if="padBottom" :style="{ height: `${padBottom}px` }" aria-hidden="true">
            <td :colspan="visibleColumns.length + (selectable ? 1 : 0) + ($slots.actions ? 1 : 0)" class="p-0" />
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Virtual mode hint -->
    <p v-if="virtualOn && !loading" class="border-t border-slate-100 px-4 py-1.5 text-[10px] text-slate-400 dark:border-slate-800 dark:text-slate-500">
      {{ t('table.virtualized', { n: vCount, total: rows.length }) }}
    </p>

    <!-- Empty -->
    <div v-if="!loading && !error && rows.length === 0" class="p-4">
      <EmptyState :hint="t('table.emptySearch')" />
    </div>

    <!-- Pagination -->
    <Pagination v-if="total > 0" :page="page" :per-page="perPage" :total="total"
      @update:page="emit('update:page', $event)" @update:perPage="emit('update:perPage', $event)" />
  </div>
</template>
