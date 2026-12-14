<script setup lang="ts">
/**
 * DatePicker — calendar popover for a single date.
 * Model "YYYY-MM-DD" (same contract as the native date inputs used across
 * the app — drop-in upgrade). Calendar grid with keyboard navigation
 * (arrows / PageUp / PageDown / Enter), Indonesian weekday & month names,
 * min/max constraints, Today and Clear affordances, disabled/readonly.
 */
import { computed, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Popover, PopoverPanel, PopoverButton } from '@headlessui/vue'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { formatDate, isoDate } from '@/utils/format'

const props = withDefaults(
  defineProps<{
    modelValue: string | null
    label?: string
    required?: boolean
    disabled?: boolean
    readonly?: boolean
    error?: string
    help?: string
    placeholder?: string
    min?: string
    max?: string
  }>(),
  {},
)
const emit = defineEmits<{ (e: 'update:modelValue', v: string | null): void }>()
const { t, locale } = useI18n()
const uid = useId()

const WEEKDAYS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/* View state — derived from the model (or today). */
const view = ref(initialView())

function initialView(): { y: number; m: number } {
  const base = props.modelValue ? new Date(`${props.modelValue}T00:00:00`) : new Date()
  return { y: base.getFullYear(), m: base.getMonth() }
}

watch(
  () => props.modelValue,
  () => {
    if (props.modelValue) {
      const d = new Date(`${props.modelValue}T00:00:00`)
      if (!Number.isNaN(d.getTime())) view.value = { y: d.getFullYear(), m: d.getMonth() }
    }
  },
)

function shiftMonth(delta: number) {
  const d = new Date(view.value.y, view.value.m + delta, 1)
  view.value = { y: d.getFullYear(), m: d.getMonth() }
}

const monthLabel = computed(() => {
  const idMonths = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
  const enMonths = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  return `${(locale.value === 'id' ? idMonths : enMonths)[view.value.m]} ${view.value.y}`
})

/** 6×7 grid: leading nulls, then day numbers keyed "YYYY-MM-DD". */
interface DayCell { key: string | null; day: number | null; inMonth: boolean }
const grid = computed<DayCell[]>(() => {
  const first = new Date(view.value.y, view.value.m, 1)
  const startDow = first.getDay()
  const daysInMonth = new Date(view.value.y, view.value.m + 1, 0).getDate()
  const cells: DayCell[] = []
  for (let i = 0; i < startDow; i++) cells.push({ key: null, day: null, inMonth: false })
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ key: isoDate(new Date(view.value.y, view.value.m, d)), day: d, inMonth: true })
  }
  while (cells.length % 7 !== 0) cells.push({ key: null, day: null, inMonth: false })
  return cells
})

function disabledDate(key: string | null): boolean {
  if (!key) return true
  if (props.min && key < props.min) return true
  if (props.max && key > props.max) return true
  return false
}

function pick(key: string) {
  if (disabledDate(key)) return
  emit('update:modelValue', key)
}

function clear() {
  emit('update:modelValue', null)
}

function today() {
  const key = isoDate(new Date())
  if (!disabledDate(key)) emit('update:modelValue', key)
}

const displayText = computed(() => (props.modelValue ? formatDate(props.modelValue) : ''))

/* Keyboard navigation across the grid (arrows, PgUp/PgDn month nav). */
function onGridKeydown(e: KeyboardEvent) {
  if (!props.modelValue) return
  const d = new Date(`${props.modelValue}T00:00:00`)
  let ny = d.getFullYear()
  let nm = d.getMonth()
  let nd = d.getDate()
  if (e.key === 'ArrowLeft') nd -= 1
  else if (e.key === 'ArrowRight') nd += 1
  else if (e.key === 'ArrowUp') nd -= 7
  else if (e.key === 'ArrowDown') nd += 7
  else if (e.key === 'PageDown') { nm += 1 }
  else if (e.key === 'PageUp') { nm -= 1 }
  else return
  e.preventDefault()
  const target = new Date(ny, nm, nd)
  view.value = { y: target.getFullYear(), m: target.getMonth() }
  emit('update:modelValue', isoDate(target))
}
</script>

<template>
  <div class="w-full">
    <label v-if="label" :for="uid" class="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
      {{ label }} <span v-if="required" class="text-rose-500">*</span>
    </label>
    <Popover v-slot="{ open }" class="relative block w-full">
      <!-- Whole trigger is a button: click AND label-click open the calendar
           (label `for` targets this button — button is labelable). -->
      <PopoverButton :id="uid" :disabled="disabled || readonly" :aria-label="t('form.chooseMonth')"
        class="relative flex w-full items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:rounded-lg disabled:cursor-not-allowed">
        <input type="text" :value="displayText" :disabled="disabled" :placeholder="placeholder ?? t('form.selectOption')"
          class="tnum w-full cursor-pointer rounded-lg border-0 bg-white py-2 pl-3 pr-9 text-sm text-slate-900 ring-1 ring-inset placeholder:text-slate-400 disabled:bg-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700 dark:disabled:bg-slate-800"
          :class="error ? 'ring-rose-400' : 'ring-slate-300'"
          tabindex="-1" readonly aria-hidden="true" />
        <CalendarDays :size="15" class="pointer-events-none absolute right-3 text-slate-400" />
      </PopoverButton>
      <PopoverPanel v-if="open" class="absolute right-0 z-40 mt-1 w-72 rounded-xl bg-white p-3 shadow-pop ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
        <div class="mb-2 flex items-center justify-between">
          <button type="button" class="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" :aria-label="t('common.prev')" @click="shiftMonth(-1)">
            <ChevronLeft :size="16" />
          </button>
          <p class="text-sm font-semibold text-slate-700 dark:text-slate-200">{{ monthLabel }}</p>
          <button type="button" class="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" :aria-label="t('common.next')" @click="shiftMonth(1)">
            <ChevronRight :size="16" />
          </button>
        </div>
        <div class="grid grid-cols-7 gap-y-0.5 text-center text-[10px] font-semibold uppercase text-slate-400" aria-hidden="true">
          <span v-for="d in (locale === 'id' ? WEEKDAYS_ID : WEEKDAYS_EN)" :key="d">{{ d.slice(0, 3) }}</span>
        </div>
        <div class="mt-1 grid grid-cols-7 gap-y-0.5" role="grid" @keydown="onGridKeydown">
          <template v-for="cell in grid" :key="cell.key ?? `blank-${cell.day ?? 'x'}`">
            <button v-if="cell.key" type="button"
              :class="['tnum rounded-md py-1.5 text-xs font-medium transition-colors', disabledDate(cell.key) ? 'cursor-not-allowed text-slate-300 dark:text-slate-600' : 'text-slate-700 hover:bg-primary-50 dark:text-slate-300 dark:hover:bg-primary-950/60', modelValue === cell.key ? 'bg-primary-600 font-bold text-white hover:bg-primary-600 dark:text-white' : '', isoDate(new Date()) === cell.key ? 'ring-1 ring-inset ring-gold-400' : '']"
              :aria-current="modelValue === cell.key ? 'date' : undefined" :disabled="disabledDate(cell.key)"
              @click="pick(cell.key!)">
              {{ cell.day }}
            </button>
            <span v-else />
          </template>
        </div>
        <div class="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 dark:border-slate-800">
          <button type="button" class="text-xs font-medium text-primary-600 hover:underline dark:text-primary-400" @click="today">{{ t('form.today') }}</button>
          <button type="button" class="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300" @click="clear">{{ t('form.clearDate') }}</button>
        </div>
      </PopoverPanel>
    </Popover>
    <p v-if="error" class="mt-1 text-xs text-rose-600 dark:text-rose-400">{{ error }}</p>
    <p v-else-if="help" class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ help }}</p>
  </div>
</template>
