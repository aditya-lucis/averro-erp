<script setup lang="ts">
/**
 * SidebarSection — menu customization: reorder groups (drag & drop with a
 * keyboard alternative), pin favorites, hide groups/items, and personal menu
 * groups. Purely visual: hiding a menu never changes authorization — route
 * guards and the backend stay authoritative.
 */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowDown, ArrowUp, ChevronDown, Eye, EyeOff, GripVertical, Pencil, Plus, Star, Trash2 } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import MultiSelect from '@/components/ui/MultiSelect.vue'
import Icon from '@/components/ui/Icon.vue'
import { usePersonalizationStore } from '@/personalization/store'
import { useNavModel } from '@/navigation/model'
import type { SelectOption } from '@/components/ui/select/core'

const { t } = useI18n()
const prefs = usePersonalizationStore()
const navModel = useNavModel()

/* Unwrap composable refs into top-level computeds (template auto-unwrap). */
const orderedGroups = computed(() => navModel.orderedGroups.value)
const personalGroups = computed(() => navModel.personalGroups.value)
const permittedGroups = computed(() => navModel.permittedGroups.value)

const cust = computed(() => prefs.config.navigation.customization)
const hiddenSet = computed(() => new Set(cust.value.hidden))
const pinnedSet = computed(() => new Set(cust.value.pinned))

const expanded = ref<Set<string>>(new Set())
function toggleExpand(key: string) {
  const next = new Set(expanded.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  expanded.value = next
}

/* ── Group reorder: native drag + keyboard alternative ──────────────── */
const dragKey = ref<string | null>(null)
const dropKey = ref<string | null>(null)

function currentOrder(): string[] {
  return orderedGroups.value.map((g) => g.key)
}

function onDrop(targetKey: string) {
  if (dragKey.value && dragKey.value !== targetKey) {
    const keys = currentOrder()
    const from = keys.indexOf(dragKey.value)
    const to = keys.indexOf(targetKey)
    if (from >= 0 && to >= 0) {
      const [moved] = keys.splice(from, 1)
      keys.splice(to, 0, moved!)
      prefs.setNavGroupOrder(keys)
    }
  }
  dragKey.value = null
  dropKey.value = null
}

function moveGroup(key: string, dir: -1 | 1) {
  const keys = currentOrder()
  const from = keys.indexOf(key)
  const to = from + dir
  if (from < 0 || to < 0 || to >= keys.length) return
  ;[keys[from], keys[to]] = [keys[to], keys[from]]
  prefs.setNavGroupOrder(keys)
}

/* ── Personal groups ───────────────────────────────────────────────── */
const newGroupLabel = ref('')
const newGroupItems = ref<string[]>([])
const creating = ref(false)

const itemOptions = computed<SelectOption[]>(() =>
  permittedGroups.value.flatMap((g) =>
    g.children.map((c) => ({
      value: c.key,
      label: navModel.labelOf(c),
      sub: navModel.labelOf(g),
    })),
  ),
)

function createGroup() {
  const label = newGroupLabel.value.trim()
  if (!label || newGroupItems.value.length === 0) return
  prefs.addPersonalGroup(label, newGroupItems.value)
  newGroupLabel.value = ''
  newGroupItems.value = []
  creating.value = false
}

const renaming = ref<string | null>(null)
const renameLabel = ref('')

function startRename(key: string, current: string) {
  renaming.value = key
  renameLabel.value = current
}

function commitRename(key: string) {
  const label = renameLabel.value.trim()
  if (label) prefs.renamePersonalGroup(key, label)
  renaming.value = null
}
</script>

<template>
  <div class="space-y-4">
    <Card :title="t('p11n.catSidebar')">
      <p class="mb-3 text-xs text-slate-500 dark:text-slate-400">{{ t('p11n.navCustomizeItems') }}</p>
      <p class="mb-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
        {{ t('p11n.navAuthNote') }}
      </p>

      <ul class="space-y-1.5">
        <li
          v-for="g in orderedGroups"
          :key="g.key"
          class="rounded-xl border transition-colors"
          :class="dropKey === g.key && dragKey && dragKey !== g.key
            ? 'border-primary-400 ring-1 ring-primary-300'
            : 'border-slate-200 dark:border-slate-700'"
          draggable="true"
          @dragstart="dragKey = g.key"
          @dragover.prevent="dropKey = g.key"
          @drop.prevent="onDrop(g.key)">
          <div class="flex items-center gap-1.5 p-2">
            <span class="cursor-grab text-slate-300 dark:text-slate-600" :title="t('p11n.dashboardWidgetDrag')" aria-hidden="true">
              <GripVertical :size="14" />
            </span>
            <button
              type="button"
              class="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              :aria-label="t('common.prev')"
              :title="t('common.prev')"
              @click="moveGroup(g.key, -1)">
              <ArrowUp :size="13" />
            </button>
            <button
              type="button"
              class="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              :aria-label="t('common.next')"
              :title="t('common.next')"
              @click="moveGroup(g.key, 1)">
              <ArrowDown :size="13" />
            </button>

            <button
              type="button"
              class="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm"
              :class="hiddenSet.has(g.key) ? 'text-slate-400' : 'text-slate-700 dark:text-slate-200'"
              :aria-expanded="expanded.has(g.key)"
              @click="toggleExpand(g.key)">
              <Icon :name="g.icon" :size="14" class="shrink-0" />
              <span class="min-w-0 flex-1 truncate font-medium">{{ navModel.labelOf(g) }}</span>
              <span class="text-xs text-slate-400">{{ g.children.length }}</span>
              <ChevronDown :size="14" class="shrink-0 transition-transform" :class="expanded.has(g.key) ? 'rotate-180' : ''" />
            </button>

            <button
              type="button"
              class="rounded p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
              :class="hiddenSet.has(g.key) ? 'text-slate-300 dark:text-slate-600' : 'text-slate-400'"
              :title="hiddenSet.has(g.key) ? t('p11n.navShow') : t('p11n.navHide')"
              :aria-label="hiddenSet.has(g.key) ? t('p11n.navShow') : t('p11n.navHide')"
              @click="prefs.toggleHiddenNav(g.key)">
              <EyeOff v-if="hiddenSet.has(g.key)" :size="14" />
              <Eye v-else :size="14" />
            </button>
          </div>

          <!-- Items of the group -->
          <div v-if="expanded.has(g.key)" class="border-t border-slate-100 px-2 py-2 dark:border-slate-800">
            <ul class="space-y-0.5">
              <li
                v-for="c in g.children"
                :key="c.key"
                class="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm"
                :class="hiddenSet.has(c.key) ? 'text-slate-300 dark:text-slate-600' : 'text-slate-600 dark:text-slate-300'">
                <span class="w-4 shrink-0" />
                <span class="min-w-0 flex-1 truncate">{{ navModel.labelOf(c) }}</span>
                <button
                  type="button"
                  class="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
                  :class="pinnedSet.has(c.key) ? 'text-gold-400' : 'text-slate-300 dark:text-slate-600'"
                  :title="pinnedSet.has(c.key) ? t('p11n.navUnpin') : t('p11n.navPin')"
                  :aria-label="pinnedSet.has(c.key) ? t('p11n.navUnpin') : t('p11n.navPin')"
                  @click="prefs.togglePinned(c.key)">
                  <Star :size="13" />
                </button>
                <button
                  type="button"
                  class="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  :title="hiddenSet.has(c.key) ? t('p11n.navShow') : t('p11n.navHide')"
                  :aria-label="hiddenSet.has(c.key) ? t('p11n.navShow') : t('p11n.navHide')"
                  @click="prefs.toggleHiddenNav(c.key)">
                  <EyeOff v-if="hiddenSet.has(c.key)" :size="13" />
                  <Eye v-else :size="13" />
                </button>
              </li>
            </ul>
          </div>
        </li>
      </ul>

      <div class="mt-4 flex items-center justify-between gap-2">
        <p class="text-xs text-slate-400">
          {{ t('p11n.navPinnedSection') }}: {{ cust.pinned.length }} · {{ t('p11n.navHide') }}: {{ cust.hidden.length }}
        </p>
        <Button variant="ghost" size="sm" @click="prefs.resetNavCustomization()">{{ t('p11n.navReset') }}</Button>
      </div>
    </Card>

    <!-- Personal groups -->
    <Card :title="t('p11n.navPersonalGroups')">
      <Button v-if="!creating" variant="outline" size="sm" @click="creating = true">
        <Plus :size="14" /> {{ t('p11n.navAddGroup') }}
      </Button>

      <div v-else class="space-y-3">
        <Input
          v-model="newGroupLabel"
          :label="t('p11n.navNewGroup')"
          :placeholder="t('p11n.navNewGroup')"
          @keyup.enter="createGroup" />
        <MultiSelect
          v-model="newGroupItems"
          :options="itemOptions"
          :label="t('p11n.navAddGroupItems')"
          :placeholder="t('common.search')"
          :max="12" />
        <div class="flex items-center gap-2">
          <Button variant="primary" size="sm" :disabled="!newGroupLabel.trim() || newGroupItems.length === 0" @click="createGroup">
            {{ t('common.create') }}
          </Button>
          <Button variant="ghost" size="sm" @click="creating = false; newGroupLabel = ''; newGroupItems = []">
            {{ t('common.cancel') }}
          </Button>
        </div>
      </div>

      <ul v-if="personalGroups.length" class="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
        <li v-for="pg in personalGroups" :key="pg.key" class="flex items-center gap-2 py-2.5">
          <div class="min-w-0 flex-1">
            <template v-if="renaming === pg.key">
              <Input
                v-model="renameLabel"
                :aria-label="t('p11n.navNewGroup')"
                @keyup.enter="commitRename(pg.key)"
                @keyup.esc="renaming = null" />
            </template>
            <template v-else>
              <span class="block truncate text-sm font-medium text-slate-700 dark:text-slate-200">{{ pg.label }}</span>
              <span class="block truncate text-xs text-slate-400">
                {{ pg.items.map((i) => navModel.labelOf(i)).join(' · ') }}
              </span>
            </template>
          </div>
          <Button v-if="renaming !== pg.key" variant="ghost" size="sm" :aria-label="t('p11n.dashboardRename')" @click="startRename(pg.key, pg.label)">
            <Pencil :size="14" />
          </Button>
          <Button v-else variant="primary" size="sm" @click="commitRename(pg.key)">{{ t('common.save') }}</Button>
          <Button variant="ghost" size="sm" :aria-label="t('p11n.navGroupRemove')" @click="prefs.removePersonalGroup(pg.key)">
            <Trash2 :size="14" class="text-rose-500" />
          </Button>
        </li>
      </ul>
    </Card>
  </div>
</template>
