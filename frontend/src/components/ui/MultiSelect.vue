<script setup lang="ts">
/**
 * Averro Select System — Searchable MULTI select.
 * Chips with individual removal, select-all / clear-all, optional maximum,
 * search within options, grouped sections, remote debounced search with
 * infinite scroll, creatable options, disabled options, loading / empty /
 * error states — same visual language and keyboard model as SearchSelect.
 */
import { computed, ref, toRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { Combobox, ComboboxInput, ComboboxOptions, ComboboxOption, ComboboxButton } from '@headlessui/vue'
import { Check, ChevronsUpDown, Plus, RefreshCw, X } from 'lucide-vue-next'
import { useSelection, filterOptions, groupOptions, useRemoteOptions, type RemoteSearch, type SelectOption } from '@/components/ui/select/core'

const props = withDefaults(
  defineProps<{
    modelValue: string[]
    options?: SelectOption[]
    label?: string
    placeholder?: string
    required?: boolean
    disabled?: boolean
    error?: string
    /** Maximum number of selections (undefined = unlimited). */
    max?: number
    /** Show "select all visible" affordance. */
    selectAll?: boolean
    /** External loading state for local option sources. */
    loading?: boolean
    remote?: RemoteSearch
    debounceMs?: number
    creatable?: boolean
    grouped?: boolean
    name?: string
  }>(),
  { options: () => [], placeholder: '', debounceMs: 350 },
)
const emit = defineEmits<{
  (e: 'update:modelValue', v: string[]): void
  (e: 'create', label: string): void
}>()

const { t } = useI18n()
const model = computed({
  get: () => props.modelValue,
  set: (v: string[]) => emit('update:modelValue', v),
})
const selection = useSelection(model, toRef(props, 'max'))

const isRemote = computed(() => typeof props.remote === 'function')
const remoteRef = toRef(props, 'remote')
const remoteState = useRemoteOptions(remoteRef, props.debounceMs)

const created = ref<SelectOption[]>([])
const localQuery = ref('')
const allLocal = computed<SelectOption[]>(() => [...props.options, ...created.value])
const filteredLocal = computed(() => filterOptions(allLocal.value, localQuery.value))
const visible = computed<SelectOption[]>(() => (isRemote.value ? remoteState.pages.value : filteredLocal.value))
const groupedVisible = computed(() => (props.grouped ? groupOptions(visible.value) : null))
const query = computed(() => (isRemote.value ? remoteState.query.value : localQuery.value))
const loading = computed(() => (isRemote.value ? remoteState.loading.value : props.loading))

/** Labels for chips: fall back to the raw value when metadata is absent. */
const selectedOptions = computed<SelectOption[]>(() =>
  model.value.map((v) => allLocal.value.find((o) => o.value === v) ?? remoteState.pages.value.find((o) => o.value === v) ?? { value: v, label: v }),
)

const creatableOption = computed<SelectOption | null>(() => {
  if (!props.creatable || !query.value.trim()) return null
  const q = query.value.trim().toLowerCase()
  if (visible.value.some((o) => o.label.toLowerCase() === q || o.value.toLowerCase() === q)) return null
  return { value: query.value.trim(), label: query.value.trim() }
})

const allVisibleSelected = computed(() => visible.value.length > 0 && visible.value.every((o) => o.disabled || model.value.includes(o.value)))

function onQueryChange(e: Event) {
  const value = (e.target as HTMLInputElement).value
  if (isRemote.value) remoteState.query.value = value
  else localQuery.value = value
}

function onCreate() {
  const opt = creatableOption.value
  if (!opt) return
  created.value = [...created.value.filter((c) => c.value !== opt.value), opt]
  emit('create', opt.label)
  selection.toggle(opt.value)
}

function onListScroll(e: Event) {
  if (!isRemote.value) return
  const el = e.target as HTMLElement
  if (el.scrollTop + el.clientHeight >= el.scrollHeight - 48) remoteState.loadMore()
}
</script>

<template>
  <div class="w-full">
    <div class="mb-1 flex items-center justify-between">
      <label v-if="label" class="block text-sm font-medium text-slate-700 dark:text-slate-300">
        {{ label }} <span v-if="required" class="text-rose-500">*</span>
      </label>
      <span v-if="modelValue.length" class="text-xs text-slate-400">{{ t('common.selected', { n: modelValue.length }) }}</span>
    </div>
    <Combobox v-model="model" :disabled="disabled" multiple>
      <div class="relative">
        <ComboboxButton as="div" class="relative block w-full">
          <div :class="['flex min-h-[38px] w-full flex-wrap items-center gap-1.5 rounded-lg border-0 bg-white px-2.5 py-1.5 text-sm ring-1 ring-inset focus-within:ring-2 focus-within:ring-inset focus-within:ring-primary-600 disabled:bg-slate-100 dark:bg-slate-900 dark:disabled:bg-slate-800', error ? 'ring-rose-400 dark:ring-rose-600' : 'ring-slate-300 dark:ring-slate-700']">
            <span v-for="opt in selectedOptions" :key="opt.value"
              class="inline-flex max-w-full items-center gap-1 rounded-md bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-700 ring-1 ring-inset ring-primary-200 dark:bg-primary-950/60 dark:text-primary-300 dark:ring-primary-800">
              <span class="truncate">{{ opt.label }}</span>
              <button type="button" class="shrink-0 rounded text-primary-400 hover:text-primary-700 dark:hover:text-primary-200"
                :aria-label="`${t('common.remove')} ${opt.label}`" @click.prevent.stop="selection.remove(opt.value)">
                <X :size="11" />
              </button>
            </span>
            <span v-if="modelValue.length === 0" class="truncate text-slate-400">{{ placeholder || t('form.selectOption') }}</span>
            <span class="ml-auto flex shrink-0 items-center gap-1">
              <button v-if="modelValue.length" type="button" class="rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                :aria-label="t('select.clearAll')" @click.prevent.stop="selection.clearAll()">
                <X :size="13" />
              </button>
              <ChevronsUpDown :size="15" class="text-slate-400" />
            </span>
          </div>
        </ComboboxButton>
        <ComboboxOptions class="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-xl bg-white py-1 text-sm shadow-pop ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700" @scroll.passive="onListScroll">
          <!-- Search -->
          <div class="sticky top-0 z-10 border-b border-slate-100 bg-white px-2 py-1.5 dark:border-slate-800 dark:bg-slate-900">
            <ComboboxInput class="w-full rounded-md border-0 bg-slate-100 px-2.5 py-1.5 text-sm text-slate-900 ring-1 ring-inset ring-transparent placeholder:text-slate-400 focus:ring-2 focus:ring-primary-600 dark:bg-slate-800 dark:text-slate-100"
              :placeholder="t('select.search')" :name="name" :display-value="() => query" @change="onQueryChange" />
          </div>
          <!-- Bulk affordances -->
          <div v-if="selectAll || modelValue.length" class="flex items-center justify-between px-2.5 py-1.5">
            <button v-if="selectAll && visible.length" type="button" class="text-xs font-medium text-primary-600 hover:underline dark:text-primary-400"
              @click.prevent.stop="allVisibleSelected ? selection.clearAll() : selection.selectAllVisible(visible)">
              {{ allVisibleSelected ? t('select.clearAll') : t('select.selectAll') }}
            </button>
            <span v-else />
            <span class="text-[10px] text-slate-400">{{ t('common.selected', { n: modelValue.length }) }}</span>
          </div>
          <!-- Error -->
          <div v-if="isRemote && remoteState.error.value" class="px-3 py-2">
            <p class="text-xs text-rose-600 dark:text-rose-400">{{ remoteState.error.value }}</p>
            <button type="button" class="mt-1 flex items-center gap-1 text-xs font-medium text-primary-600 hover:underline dark:text-primary-400"
              @click.prevent.stop="remoteState.refresh()">
              <RefreshCw :size="12" /> {{ t('common.retry') }}
            </button>
          </div>
          <div v-else-if="loading" class="flex items-center gap-2 px-3 py-2 text-slate-400">
            <span class="size-3 animate-spin rounded-full border-2 border-slate-300 border-t-primary-600" :aria-label="t('common.loading')" />
            <span class="text-xs">{{ t('select.loading') }}</span>
          </div>
          <div v-else-if="visible.length === 0 && !creatableOption" class="px-3 py-2 text-slate-400">{{ t('form.noOptions') }}</div>
          <!-- Creatable -->
          <ComboboxOption v-if="creatableOption" :value="creatableOption" v-slot="{ active }" as="template">
            <li :class="['flex cursor-pointer items-center gap-2 px-3 py-2', active ? 'bg-primary-50 dark:bg-primary-950/60' : '']" @click.prevent="onCreate">
              <Plus :size="15" class="shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span class="truncate text-slate-700 dark:text-slate-200">{{ t('select.createLabel', { q: creatableOption.label }) }}</span>
            </li>
          </ComboboxOption>
          <!-- Grouped -->
          <template v-if="groupedVisible">
            <template v-for="group in groupedVisible" :key="group.label">
              <p v-if="group.label" class="px-3 pb-0.5 pt-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">{{ group.label }}</p>
              <ComboboxOption v-for="o in group.options" :key="o.value" :value="o" :disabled="o.disabled" v-slot="{ active, selected }" as="template">
                <li :class="['flex cursor-pointer items-center justify-between gap-2 px-3 py-2', active ? 'bg-primary-50 dark:bg-primary-950/60' : '', o.disabled ? 'cursor-not-allowed opacity-50' : '']" :aria-disabled="o.disabled || undefined">
                  <span class="min-w-0">
                    <span :class="['block truncate', selected ? 'font-semibold text-primary-700 dark:text-primary-300' : 'text-slate-700 dark:text-slate-200']">{{ o.label }}</span>
                    <span v-if="o.sub" class="block truncate text-xs text-slate-400">{{ o.sub }}</span>
                  </span>
                  <Check v-if="selected" :size="15" class="shrink-0 text-primary-600 dark:text-primary-400" />
                </li>
              </ComboboxOption>
            </template>
          </template>
          <!-- Flat -->
          <template v-else>
            <ComboboxOption v-for="o in visible" :key="o.value" :value="o" :disabled="o.disabled" v-slot="{ active, selected }" as="template">
              <li :class="['flex cursor-pointer items-center justify-between gap-2 px-3 py-2', active ? 'bg-primary-50 dark:bg-primary-950/60' : '', o.disabled ? 'cursor-not-allowed opacity-50' : '']" :aria-disabled="o.disabled || undefined">
                <slot name="option" :option="o" :active="active" :selected="selected">
                  <span class="min-w-0">
                    <span :class="['block truncate', selected ? 'font-semibold text-primary-700 dark:text-primary-300' : 'text-slate-700 dark:text-slate-200']">{{ o.label }}</span>
                    <span v-if="o.sub" class="block truncate text-xs text-slate-400">{{ o.sub }}</span>
                  </span>
                </slot>
                <Check v-if="selected" :size="15" class="shrink-0 text-primary-600 dark:text-primary-400" />
              </li>
            </ComboboxOption>
          </template>
          <li v-if="isRemote && remoteState.hasMore.value" class="px-3 py-1.5 text-center">
            <button type="button" class="text-xs font-medium text-primary-600 hover:underline dark:text-primary-400" @click.prevent.stop="remoteState.loadMore()">
              {{ t('select.loadMore') }}
            </button>
          </li>
        </ComboboxOptions>
      </div>
    </Combobox>
    <p v-if="error" class="mt-1 text-xs text-rose-600 dark:text-rose-400">{{ error }}</p>
  </div>
</template>
