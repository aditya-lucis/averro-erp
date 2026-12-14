<script setup lang="ts">
/**
 * Averro Select System — Searchable SINGLE select.
 * Variants supported through one consistent API:
 *  - local searchable options (filter by label / sub / group / value)
 *  - grouped options (option.group → section headers; searchable across groups)
 *  - remote/debounced search with loading, error + retry, infinite scroll
 *  - creatable options (emits `create`)
 *  - disabled options (listed but not selectable)
 * Full keyboard navigation via Headless UI Combobox (arrows / Home / End,
 * Enter selects, Escape closes, type-ahead in the search input).
 */
import { computed, ref, toRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { Combobox, ComboboxInput, ComboboxOptions, ComboboxOption, ComboboxButton } from '@headlessui/vue'
import { Check, ChevronsUpDown, Plus, RefreshCw } from 'lucide-vue-next'
import { filterOptions, groupOptions, useRemoteOptions, type RemoteSearch, type SelectOption } from '@/components/ui/select/core'

const props = withDefaults(
  defineProps<{
    modelValue: string | null
    options?: SelectOption[]
    label?: string
    placeholder?: string
    required?: boolean
    disabled?: boolean
    error?: string
    clearable?: boolean
    /** External loading state for local option sources. */
    loading?: boolean
    /** Remote search function — enables remote variant (debounced). */
    remote?: RemoteSearch
    debounceMs?: number
    /** Allow creating a new option from the typed query (emits `create`). */
    creatable?: boolean
    /** Render section headers for `option.group`. */
    grouped?: boolean
    name?: string
  }>(),
  { options: () => [], placeholder: '', debounceMs: 350 },
)
const emit = defineEmits<{
  (e: 'update:modelValue', v: string | null): void
  (e: 'create', label: string): void
}>()

const { t } = useI18n()
const isRemote = computed(() => typeof props.remote === 'function')
const remoteRef = toRef(props, 'remote')
const remoteState = useRemoteOptions(remoteRef, props.debounceMs)

/* Locally created options (creatable mode) so the new value renders after creation. */
const created = ref<SelectOption[]>([])
const query = computed(() => (isRemote.value ? remoteState.query.value : localQuery.value))
const localQuery = ref('')

const allLocal = computed<SelectOption[]>(() => [...props.options, ...created.value])
const filteredLocal = computed(() => filterOptions(allLocal.value, localQuery.value))
const visible = computed<SelectOption[]>(() => (isRemote.value ? remoteState.pages.value : filteredLocal.value))
const groupedVisible = computed(() => (props.grouped ? groupOptions(visible.value) : null))
const selected = computed(() => allLocal.value.find((o) => o.value === props.modelValue) ?? null)

/* Creatable candidate: non-empty query with no exact match. */
const creatableOption = computed<SelectOption | null>(() => {
  if (!props.creatable || !query.value.trim()) return null
  const q = query.value.trim().toLowerCase()
  if (visible.value.some((o) => o.label.toLowerCase() === q || o.value.toLowerCase() === q)) return null
  return { value: query.value.trim(), label: query.value.trim() }
})

const loading = computed(() => (isRemote.value ? remoteState.loading.value : props.loading))

function onQueryChange(e: Event) {
  const value = (e.target as HTMLInputElement).value
  if (isRemote.value) remoteState.query.value = value
  else localQuery.value = value
}

function display(o: unknown): string {
  return (o as SelectOption | null)?.label ?? ''
}

function select(o: unknown) {
  const opt = o as SelectOption | null
  if (!opt || opt.disabled) return
  emit('update:modelValue', opt.value)
}

function onCreate() {
  const opt = creatableOption.value
  if (!opt) return
  created.value = [...created.value.filter((c) => c.value !== opt.value), opt]
  emit('create', opt.label)
  emit('update:modelValue', opt.value)
}

function clear() {
  emit('update:modelValue', null)
}

/* Infinite scroll: load the next remote page when near the bottom. */
function onListScroll(e: Event) {
  if (!isRemote.value) return
  const el = e.target as HTMLElement
  if (el.scrollTop + el.clientHeight >= el.scrollHeight - 48) remoteState.loadMore()
}

function onInputKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') clear()
}
</script>

<template>
  <div class="w-full" :data-error="!!error">
    <label v-if="label" class="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
      {{ label }} <span v-if="required" class="text-rose-500">*</span>
    </label>
    <Combobox :model-value="selected" :disabled="disabled" @update:model-value="select">
      <div class="relative">
        <div class="relative flex items-center">
          <ComboboxInput :display-value="display" class="w-full rounded-lg border-0 bg-white py-2 pl-3 pr-9 text-sm text-slate-900 ring-1 ring-inset placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-primary-600 disabled:bg-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700 dark:disabled:bg-slate-800"
            :placeholder="placeholder || t('form.selectOption')" :name="name" @change="onQueryChange" @keydown="onInputKeydown" />
          <ComboboxButton class="absolute right-2 text-slate-400" :aria-label="t('common.open')">
            <ChevronsUpDown :size="15" />
          </ComboboxButton>
        </div>
        <ComboboxOptions class="absolute z-30 mt-1 max-h-60 w-full overflow-auto rounded-xl bg-white py-1 text-sm shadow-pop ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700" @scroll.passive="onListScroll">
          <!-- Remote error -->
          <div v-if="isRemote && remoteState.error.value" class="px-3 py-2">
            <p class="text-xs text-rose-600 dark:text-rose-400">{{ remoteState.error.value }}</p>
            <button type="button" class="mt-1 flex items-center gap-1 text-xs font-medium text-primary-600 hover:underline dark:text-primary-400"
              @click.prevent.stop="remoteState.refresh()">
              <RefreshCw :size="12" /> {{ t('common.retry') }}
            </button>
          </div>
          <!-- Loading -->
          <div v-else-if="loading" class="flex items-center gap-2 px-3 py-2 text-slate-400">
            <span class="size-3 animate-spin rounded-full border-2 border-slate-300 border-t-primary-600" :aria-label="t('common.loading')" />
            <span class="text-xs">{{ t('select.loading') }}</span>
          </div>
          <!-- Empty -->
          <div v-else-if="visible.length === 0 && !creatableOption" class="px-3 py-2 text-slate-400">{{ t('form.noOptions') }}</div>
          <!-- Creatable -->
          <ComboboxOption v-if="creatableOption" :value="creatableOption" v-slot="{ active }" as="template">
            <li :class="['flex cursor-pointer items-center gap-2 px-3 py-2', active ? 'bg-primary-50 dark:bg-primary-950/60' : '']" @click.prevent="onCreate">
              <Plus :size="15" class="shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span class="truncate text-slate-700 dark:text-slate-200">{{ t('select.createLabel', { q: creatableOption.label }) }}</span>
            </li>
          </ComboboxOption>
          <!-- Grouped rendering -->
          <template v-if="groupedVisible">
            <template v-for="group in groupedVisible" :key="group.label">
              <p v-if="group.label" class="px-3 pb-0.5 pt-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                {{ group.label }}
              </p>
              <ComboboxOption v-for="o in group.options" :key="o.value" :value="o" :disabled="o.disabled" v-slot="{ active }" as="template">
                <li :class="['flex cursor-pointer items-center justify-between gap-2 px-3 py-2', active ? 'bg-primary-50 dark:bg-primary-950/60' : '', o.disabled ? 'cursor-not-allowed opacity-50' : '']"
                  :aria-disabled="o.disabled || undefined">
                  <span class="min-w-0">
                    <span :class="['block truncate', selected?.value === o.value ? 'font-semibold text-primary-700 dark:text-primary-300' : 'text-slate-700 dark:text-slate-200']">{{ o.label }}</span>
                    <span v-if="o.sub" class="block truncate text-xs text-slate-400">{{ o.sub }}</span>
                  </span>
                  <Check v-if="selected?.value === o.value" :size="15" class="shrink-0 text-primary-600 dark:text-primary-400" />
                </li>
              </ComboboxOption>
            </template>
          </template>
          <!-- Flat rendering -->
          <template v-else>
            <ComboboxOption v-for="o in visible" :key="o.value" :value="o" :disabled="o.disabled" v-slot="{ active }" as="template">
              <li :class="['flex cursor-pointer items-center justify-between gap-2 px-3 py-2', active ? 'bg-primary-50 dark:bg-primary-950/60' : '', o.disabled ? 'cursor-not-allowed opacity-50' : '']"
                :aria-disabled="o.disabled || undefined">
                <slot name="option" :option="o" :active="active" :selected="selected?.value === o.value">
                  <span class="min-w-0">
                    <span :class="['block truncate', selected?.value === o.value ? 'font-semibold text-primary-700 dark:text-primary-300' : 'text-slate-700 dark:text-slate-200']">{{ o.label }}</span>
                    <span v-if="o.sub" class="block truncate text-xs text-slate-400">{{ o.sub }}</span>
                  </span>
                </slot>
                <Check v-if="selected?.value === o.value" :size="15" class="shrink-0 text-primary-600 dark:text-primary-400" />
              </li>
            </ComboboxOption>
          </template>
          <!-- Load more (remote) -->
          <li v-if="isRemote && remoteState.hasMore.value" class="px-3 py-1.5 text-center">
            <button type="button" class="text-xs font-medium text-primary-600 hover:underline dark:text-primary-400" @click.prevent.stop="remoteState.loadMore()">
              {{ t('select.loadMore') }}
            </button>
          </li>
        </ComboboxOptions>
      </div>
    </Combobox>
    <div class="mt-1 flex items-center justify-between">
      <p v-if="error" class="text-xs text-rose-600 dark:text-rose-400">{{ error }}</p>
      <button v-else-if="clearable && modelValue" type="button"
        class="ml-auto text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
        @click="clear">{{ $t('common.clear') }}</button>
    </div>
  </div>
</template>
