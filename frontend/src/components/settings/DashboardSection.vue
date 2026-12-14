<script setup lang="ts">
/**
 * DashboardSection — dashboard view management (create / rename / duplicate /
 * delete / reset / activate). Widget arrangement itself lives on the Dashboard
 * page (drag & drop there); this is the view-level control.
 */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Check, Copy, Pencil, Plus, Trash2 } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import { usePersonalizationStore } from '@/personalization/store'
import { cloneJson } from '@/personalization/schema'

const { t } = useI18n()
const prefs = usePersonalizationStore()

const dashboard = computed(() => prefs.config.dashboard)

const newName = ref('')
const creating = ref(false)

function create() {
  const name = newName.value.trim()
  if (!name) return
  const id = `view-${Date.now().toString(36)}`
  prefs.upsertDashboardView({ id, name, widgets: [] })
  newName.value = ''
  creating.value = false
}

const renaming = ref<string | null>(null)
const renameLabel = ref('')

function startRename(id: string, current: string) {
  renaming.value = id
  renameLabel.value = current
}

function commitRename(id: string) {
  const name = renameLabel.value.trim()
  if (name) prefs.renameDashboardView(id, name)
  renaming.value = null
}

function duplicate(id: string, name: string) {
  const src = dashboard.value.views.find((v) => v.id === id)
  if (!src) return
  prefs.upsertDashboardView({
    id: `view-${Date.now().toString(36)}`,
    name: `${name} 2`,
    widgets: cloneJson(src.widgets),
  })
}

function removeView(id: string) {
  if (dashboard.value.views.length <= 1) return
  prefs.removeDashboardView(id)
}
</script>

<template>
  <Card :title="t('p11n.catDashboard')" :subtitle="t('p11n.dashboardManageHint')">
    <ul class="space-y-1.5">
      <li
        v-for="v in dashboard.views"
        :key="v.id"
        class="flex items-center gap-2 rounded-xl border px-3 py-2.5"
        :class="dashboard.activeViewId === v.id
          ? 'border-primary-400 bg-primary-50/40 dark:border-primary-600 dark:bg-primary-950/20'
          : 'border-slate-200 dark:border-slate-700'">
        <!-- Active marker -->
        <button
          type="button"
          class="flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors"
          :class="dashboard.activeViewId === v.id ? 'border-primary-600 bg-primary-600' : 'border-slate-300 dark:border-slate-600'"
          :title="t('p11n.workspaceApply')"
          :aria-label="t('p11n.workspaceApply')"
          :aria-pressed="dashboard.activeViewId === v.id"
          @click="prefs.setActiveDashboardView(v.id)">
          <Check v-if="dashboard.activeViewId === v.id" :size="11" class="text-white" />
        </button>

        <div class="min-w-0 flex-1">
          <template v-if="renaming === v.id">
            <Input
              v-model="renameLabel"
              :aria-label="t('p11n.dashboardRename')"
              @keyup.enter="commitRename(v.id)"
              @keyup.esc="renaming = null" />
          </template>
          <template v-else>
            <span class="block truncate text-sm font-medium" :class="dashboard.activeViewId === v.id ? 'text-primary-800 dark:text-primary-200' : 'text-slate-700 dark:text-slate-200'">
              {{ v.name }}
            </span>
            <span class="block text-xs text-slate-400">{{ v.widgets.length }} widget</span>
          </template>
        </div>

        <Button v-if="renaming !== v.id" variant="ghost" size="sm" :aria-label="t('p11n.dashboardRename')" @click="startRename(v.id, v.name)">
          <Pencil :size="14" />
        </Button>
        <Button v-else variant="primary" size="sm" @click="commitRename(v.id)">{{ t('common.save') }}</Button>
        <Button variant="ghost" size="sm" :aria-label="t('p11n.dashboardDuplicate')" :title="t('p11n.dashboardDuplicate')" @click="duplicate(v.id, v.name)">
          <Copy :size="14" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          :disabled="dashboard.views.length <= 1"
          :aria-label="t('p11n.dashboardDelete')"
          :title="t('p11n.dashboardDelete')"
          @click="removeView(v.id)">
          <Trash2 :size="14" class="text-rose-500" />
        </Button>
        <Button variant="outline" size="sm" :title="t('p11n.dashboardReset')" @click="prefs.resetDashboardView(v.id)">
          {{ t('p11n.dashboardReset') }}
        </Button>
      </li>
    </ul>

    <div class="mt-4">
      <Button v-if="!creating" variant="outline" size="sm" @click="creating = true">
        <Plus :size="14" /> {{ t('p11n.dashboardNewView') }}
      </Button>
      <div v-else class="flex items-end gap-2">
        <div class="min-w-48 flex-1">
          <Input
            v-model="newName"
            :placeholder="t('p11n.dashboardNewView')"
            :aria-label="t('p11n.dashboardNewView')"
            @keyup.enter="create" />
        </div>
        <Button variant="primary" size="sm" :disabled="!newName.trim()" @click="create">{{ t('common.create') }}</Button>
        <Button variant="ghost" size="sm" @click="creating = false; newName = ''">{{ t('common.cancel') }}</Button>
      </div>
    </div>
  </Card>
</template>
