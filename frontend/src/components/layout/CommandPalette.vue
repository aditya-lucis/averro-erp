<script setup lang="ts">
/**
 * CommandPalette — Ctrl+K power tool. Lists permitted navigation targets
 * plus live search results across documents, items and partners.
 */
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import { useAuthStore } from '@/stores/auth'
import Icon from '@/components/ui/Icon.vue'
import { useHotkeys } from '@/composables/useHotkeys'
import { navGroups } from '@/modules/registry'
import type { L } from '@/types'

const router = useRouter()
const { t, te, locale } = useI18n()
const auth = useAuthStore()

const open = ref(false)
const query = ref('')
const cursor = ref(0)

interface PaletteItem {
  kind: string
  label: string
  sub?: string
  icon: string
  to: string
}

function labelOf(item: { label: L | string }): string {
  if (typeof item.label === 'string') return te(item.label) ? t(item.label) : item.label
  return locale.value === 'id' ? item.label.id : item.label.en
}

/* Navigation entries (permission filtered) */
const navItems = computed<PaletteItem[]>(() => {
  const out: PaletteItem[] = []
  for (const group of navGroups) {
    if (!auth.can(group.permission)) continue
    out.push({ kind: t('nav.dashboard'), label: labelOf(group), icon: group.icon, to: group.to })
    for (const child of group.children) {
      if (child.permission && !auth.can(child.permission)) continue
      out.push({ kind: labelOf(group), label: labelOf(child), icon: child.icon ?? 'file', to: child.to })
    }
  }
  return out
})

const filteredNav = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return navItems.value.slice(0, 8)
  return navItems.value.filter((n) => n.label.toLowerCase().includes(q) || n.kind.toLowerCase().includes(q)).slice(0, 10)
})

/* Global search results (docs/items/partners) */
const { data: searchResults, isFetching } = useQuery({
  queryKey: computed(() => ['search', query.value]),
  queryFn: () => api.get<{ items: { kind: L; label: string; sub: string; to: string }[] }>('search', { params: { q: query.value } }),
  enabled: computed(() => query.value.trim().length >= 2),
  staleTime: 20_000,
})

const results = computed<PaletteItem[]>(() =>
  (searchResults.value?.items ?? []).map((r) => ({
    kind: locale.value === 'id' ? r.kind.id : r.kind.en,
    label: r.label,
    sub: r.sub,
    icon: 'search',
    to: r.to,
  })),
)

const items = computed(() => [...filteredNav.value, ...results.value.slice(0, 12)])
const grouped = computed(() => {
  const map = new Map<string, PaletteItem[]>()
  for (const it of items.value) {
    const list = map.get(it.kind) ?? []
    list.push(it)
    map.set(it.kind, list)
  }
  return [...map.entries()]
})
const flat = computed(() => grouped.value.flatMap(([, list]) => list))

function select(item?: PaletteItem) {
  const target = item ?? flat.value[cursor.value]
  if (!target) return
  open.value = false
  query.value = ''
  router.push(target.to)
}

function onOverlayKeydown(e: KeyboardEvent) {
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    cursor.value = Math.min(cursor.value + 1, flat.value.length - 1)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    cursor.value = Math.max(cursor.value - 1, 0)
  } else if (e.key === 'Enter') {
    e.preventDefault()
    select()
  } else if (e.key === 'Escape') {
    open.value = false
  }
}

/* Centralized hotkey registration (useHotkeys handles listener cleanup). */
const { register } = useHotkeys()
register({
  'mod+k': () => {
    open.value = !open.value
  },
})

watch(open, (v) => {
  if (v) {
    cursor.value = 0
    setTimeout(() => document.getElementById('command-input')?.focus(), 30)
  }
})
watch(query, () => (cursor.value = 0))
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-[70] flex items-start justify-center p-4 pt-24" @keydown="onOverlayKeydown">
      <div class="fixed inset-0 bg-primary-950/50 backdrop-blur-[2px]" @click="open = false" aria-hidden="true" />
      <div class="relative w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-pop dark:bg-slate-900 dark:ring-1 dark:ring-slate-700 animate-slide-up"
        role="dialog" aria-modal="true" :aria-label="t('app.commandPalette')">
        <div class="flex items-center gap-3 border-b border-slate-100 px-4 dark:border-slate-800">
          <Icon name="search" :size="17" />
          <input id="command-input" v-model="query" type="text" class="h-12 flex-1 border-0 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 dark:text-slate-100"
            :placeholder="`${t('app.commandPalette')} — ${t('app.search')}`" />
          <kbd class="rounded border border-slate-200 px-1.5 text-[10px] text-slate-400 dark:border-slate-700">ESC</kbd>
        </div>
        <div class="max-h-80 overflow-y-auto p-2">
          <div v-if="items.length === 0" class="px-4 py-8 text-center text-sm text-slate-400">
            {{ isFetching ? t('common.loading') : t('table.emptySearch') }}
          </div>
          <div v-for="(group, gi) in grouped" :key="gi">
            <p class="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{{ group[0] }}</p>
            <button v-for="(item, ii) in group[1]" :key="`${gi}-${ii}`" type="button"
              :class="['flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm', flat.indexOf(item) === cursor ? 'bg-primary-50 text-primary-800 dark:bg-primary-950/60 dark:text-primary-200' : 'text-slate-700 dark:text-slate-300']"
              @click="select(item)" @mousemove="cursor = flat.indexOf(item)">
              <Icon :name="item.icon" :size="15" />
              <span class="min-w-0 flex-1">
                <span class="block truncate font-medium">{{ item.label }}</span>
                <span v-if="item.sub" class="block truncate text-xs text-slate-400">{{ item.sub }}</span>
              </span>
              <span v-if="flat.indexOf(item) === cursor" class="text-[10px] text-slate-400">↵</span>
            </button>
          </div>
        </div>
        <div class="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-400 dark:border-slate-800">
          {{ t('app.shortcutHint') }}
        </div>
      </div>
    </div>
  </Teleport>
</template>
