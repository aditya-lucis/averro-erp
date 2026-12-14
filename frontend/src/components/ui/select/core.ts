/**
 * Averro Select System — shared, type-safe option contracts and pure logic.
 * One consistent API across single / multi / grouped / remote variants
 * (no per-module reimplementations).
 */
import { ref, shallowRef, watch, type Ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToastStore } from '@/stores/toast'

/** A single selectable option. `group` enables grouped rendering. */
export interface SelectOption {
  value: string
  label: string
  /** Secondary line shown under the label (code, city, position…). */
  sub?: string
  /** Option present in the list but not selectable. */
  disabled?: boolean
  /** Group header this option belongs to (grouped select). */
  group?: string
}

/** Pre-grouped structure (alternative to `option.group`). */
export interface SelectGroup {
  label: string
  options: SelectOption[]
}

/** Result page returned by a remote search function. */
export interface RemotePage {
  items: SelectOption[]
  /** When true, the dropdown offers "load more" (infinite scrolling). */
  hasMore?: boolean
}

/**
 * Remote search contract — receives the query, zero-based page and an
 * AbortSignal; resolves one page of options. Debounced by the component.
 */
export type RemoteSearch = (ctx: { query: string; page: number; signal: AbortSignal }) => Promise<RemotePage>

/** Pure filter over local options (label + sub + group name), capped. */
export function filterOptions(options: SelectOption[], query: string, limit = 200): SelectOption[] {
  const q = query.trim().toLowerCase()
  if (!q) return options.slice(0, limit)
  return options
    .filter((o) => o.label.toLowerCase().includes(q) || (o.sub ?? '').toLowerCase().includes(q) || (o.group ?? '').toLowerCase().includes(q) || o.value.toLowerCase().includes(q))
    .slice(0, limit)
}

/** Group a flat option list into sections, preserving first-seen order. */
export function groupOptions(options: SelectOption[]): SelectGroup[] {
  const out: SelectGroup[] = []
  const index = new Map<string, SelectGroup>()
  for (const o of options) {
    const key = o.group ?? ''
    let g = index.get(key)
    if (!g) {
      g = { label: key, options: [] }
      index.set(key, g)
      out.push(g)
    }
    g.options.push(o)
  }
  return out
}

/**
 * Shared remote-search state — debounced query → pages, with loading,
 * error, retry and infinite-scroll continuation. Returns plain refs so
 * both SearchSelect and MultiSelect consume the same contract.
 */
export function useRemoteOptions(remote: Ref<RemoteSearch | undefined>, debounceMs = 350) {
  const { t } = useI18n()

  const query = ref('')
  const pages = shallowRef<SelectOption[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const hasMore = ref(false)
  const page = ref(0)
  const total = ref(0)

  let controller: AbortController | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let seq = 0

  async function fetchPage(nextPage: number, append: boolean) {
    const fn = remote.value
    if (!fn) return
    const mySeq = ++seq
    controller?.abort()
    controller = new AbortController()
    loading.value = true
    error.value = null
    try {
      const res = await fn({ query: query.value, page: nextPage, signal: controller.signal })
      if (mySeq !== seq) return // stale response — a newer search is already in flight
      const items = res.items ?? []
      pages.value = append ? [...pages.value, ...items] : items
      hasMore.value = Boolean(res.hasMore)
      page.value = nextPage
      total.value = pages.value.length
    } catch (e) {
      if (controller.signal.aborted) return
      if (mySeq !== seq) return
      pages.value = append ? pages.value : []
      hasMore.value = false
      error.value = (e as { title?: string; detail?: string })?.detail ?? (e as { title?: string }).title ?? t('select.searchFailed')
    } finally {
      if (mySeq === seq) loading.value = false
    }
  }

  function refresh() {
    void fetchPage(0, false)
  }

  function loadMore() {
    if (!loading.value && hasMore.value) void fetchPage(page.value + 1, true)
  }

  watch(query, () => {
    if (!remote.value) return
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => refresh(), debounceMs)
  })

  watch(remote, (fn) => {
    if (fn) refresh()
  }, { immediate: true })

  return { query, pages, loading, error, hasMore, total, refresh, loadMore, fetchPage }
}

/**
 * Multi-select selection state — add/remove/toggle with an optional
 * maximum and "select all visible" support.
 */
export function useSelection(modelValue: Ref<string[]>, max?: Ref<number | undefined>) {
  const { t } = useI18n()
  const toast = useToastStore()
  const limit = () => max?.value

  function set(values: string[]) {
    if (limit() !== undefined && values.length > (limit() as number)) {
      toast.warning(t('select.maxReached', { n: limit() as number }))
      modelValue.value = values.slice(0, limit() as number)
      return
    }
    modelValue.value = values
  }

  function toggle(value: string) {
    const current = modelValue.value
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value]
    set(next)
  }

  function remove(value: string) {
    modelValue.value = modelValue.value.filter((v) => v !== value)
  }

  function selectAllVisible(visible: SelectOption[]) {
    const add = visible.filter((o) => !o.disabled && !modelValue.value.includes(o.value)).map((o) => o.value)
    set([...modelValue.value, ...add])
  }

  function clearAll() {
    modelValue.value = []
  }

  return { set, toggle, remove, selectAllVisible, clearAll }
}
