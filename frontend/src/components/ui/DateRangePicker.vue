<script setup lang="ts">
/**
 * DateRangePicker — from/to pair sharing one calendar popover.
 * Model { from: string|null, to: string|null } (ISO dates). Clicking sets
 * `from` first then `to` (and swaps when reversed); range days highlight.
 */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Popover, PopoverPanel, PopoverButton } from '@headlessui/vue'
import { CalendarRange, ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { formatDate, isoDate } from '@/utils/format'

const props = withDefaults(
  defineProps<{
    from: string | null
    to: string | null
    label?: string
    disabled?: boolean
    error?: string
    help?: string
  }>(),
  {},
)
const emit = defineEmits<{
  (e: 'update:from', v: string | null): void
  (e: 'update:to', v: string | null): void
}>()
const { t, locale } = useI18n()

const WEEKDAYS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const view = ref(initialView())
function initialView() {
  const base = props.from ? new Date(`${props.from}T00:00:00`) : new Date()
  return { y: base.getFullYear(), m: base.getMonth() }
}

function shiftMonth(delta: number) {
  const d = new Date(view.value.y, view.value.m + delta, 1)
  view.value = { y: d.getFullYear(), m: d.getMonth() }
}

const monthLabel = computed(() => {
  const idMonths = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
  const enMonths = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  return `${(locale.value === 'id' ? idMonths : enMonths)[view.value.m]} ${view.value.y}`
})

interface DayCell { key: string; day: number }
const grid = computed<DayCell[]>(() => {
  const startDow = new Date(view.value.y, view.value.m, 1).getDay()
  const daysInMonth = new Date(view.value.y, view.value.m + 1, 0).getDate()
  const cells: DayCell[] = []
  for (let i = 0; i < startDow; i++) cells.push({ key: '', day: 0 })
  for (let d = 1; d <= daysInMonth; d++) cells.push({ key: isoDate(new Date(view.value.y, view.value.m, d)), day: d })
  return cells
})

function inRange(key: string): boolean {
  return Boolean(props.from && props.to && key > props.from && key < props.to)
}

function pick(key: string) {
  if (!props.from || (props.from && props.to)) {
    emit('update:from', key)
    emit('update:to', null)
  } else if (key < props.from) {
    emit('update:from', key)
  } else {
    emit('update:to', key)
  }
}

function clear() {
  emit('update:from', null)
  emit('update:to', null)
}

const displayText = computed(() => {
  const f = props.from ? formatDate(props.from) : '—'
  const to = props.to ? formatDate(props.to) : '—'
  return `${f} → ${to}`
})
</script>

<template>
  <div class="w-full">
    <label v-if="label" class="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">{{ label }}</label>
    <Popover class="relative">
      <PopoverButton :disabled="disabled"
        :class="['flex w-full items-center gap-2 rounded-lg border-0 bg-white py-2 pl-3 pr-3 text-left text-sm text-slate-900 ring-1 ring-inset focus:ring-2 focus:ring-inset focus:ring-primary-600 disabled:bg-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700', error ? 'ring-rose-400' : 'ring-slate-300']">
        <CalendarRange :size="15" class="shrink-0 text-slate-400" />
        <span class="tnum truncate">{{ displayText }}</span>
      </PopoverButton>
      <PopoverPanel class="absolute z-40 mt-1 w-72 rounded-xl bg-white p-3 shadow-pop ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
        <div class="mb-2 flex items-center justify-between">
          <button type="button" class="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" @click="shiftMonth(-1)">
            <ChevronLeft :size="16" />
          </button>
          <p class="text-sm font-semibold text-slate-700 dark:text-slate-200">{{ monthLabel }}</p>
          <button type="button" class="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" @click="shiftMonth(1)">
            <ChevronRight :size="16" />
          </button>
        </div>
        <div class="grid grid-cols-7 gap-y-0.5 text-center text-[10px] font-semibold uppercase text-slate-400" aria-hidden="true">
          <span v-for="d in (locale === 'id' ? WEEKDAYS_ID : WEEKDAYS_EN)" :key="d">{{ d.slice(0, 3) }}</span>
        </div>
        <div class="mt-1 grid grid-cols-7 gap-y-0.5">
          <template v-for="cell in grid" :key="cell.key || `b${cell.day}`">
            <button v-if="cell.key" type="button"
              :class="['tnum rounded-md py-1.5 text-xs font-medium transition-colors', inRange(cell.key) ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/60 dark:text-primary-300' : 'text-slate-700 hover:bg-primary-50 dark:text-slate-300 dark:hover:bg-primary-950/60', cell.key === from || cell.key === to ? 'bg-primary-600 font-bold text-white hover:bg-primary-600 dark:text-white' : '']"
              @click="pick(cell.key)">
              {{ cell.day }}
            </button>
            <span v-else />
          </template>
        </div>
        <div class="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 dark:border-slate-800">
          <span class="text-xs text-slate-400">{{ t('form.fromLabel') }}: {{ from ? formatDate(from) : '—' }}</span>
          <button type="button" class="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300" @click="clear">{{ t('form.clearDate') }}</button>
        </div>
      </PopoverPanel>
    </Popover>
    <p v-if="error" class="mt-1 text-xs text-rose-600 dark:text-rose-400">{{ error }}</p>
    <p v-else-if="help" class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ help }}</p>
  </div>
</template>
