<script setup lang="ts">
/**
 * Generic transaction list page — driven entirely by DocTypeDef.
 * Every module's document lists (journals, bills, orders, work orders…)
 * render through this component: search, filters, stats, bulk actions,
 * row actions, CSV export, pagination.
 */
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useQueryClient } from '@tanstack/vue-query'
import { debounce } from '@/utils/debounce'
import { exportCsv } from '@/utils/export'
import { docRegistryGet } from '@/modules/registry'
import { useDocList, useDocAction } from '@/composables/useResource'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import DataTable from '@/components/data/DataTable.vue'
import PageHeader from '@/components/domain/PageHeader.vue'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import Select from '@/components/ui/Select.vue'
import DateRangePicker from '@/components/ui/DateRangePicker.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import type { BaseDoc } from '@/types'

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()
const qc = useQueryClient()

const docKey = route.meta.docKey as string
const def = docRegistryGet(docKey)

const params = reactive<{ page: number; perPage: number; q: string; sort: string; order: 'asc' | 'desc'; status: string; dateFrom: string; dateTo: string; [k: string]: unknown }>({
  page: 1,
  perPage: 20,
  q: '',
  sort: 'docDate',
  order: 'desc',
  status: String(route.query.status ?? ''),
  dateFrom: '',
  dateTo: '',
})

const search = ref(String(route.query.q ?? ''))
const onSearch = debounce(() => {
  params.q = search.value
  params.page = 1
}, 300)
watch(search, onSearch)
watch(
  () => route.query.status,
  (s) => {
    params.status = String(s ?? '')
    params.page = 1
  },
)

const { data, isLoading, isError, error, refetch } = useDocList(def, params)
const rows = computed(() => (data.value?.items ?? []) as Record<string, unknown>[])
const total = computed(() => data.value?.total ?? 0)

function label(l: { id: string; en: string }): string {
  return locale.value === 'id' ? l.id : l.en
}

/* Stats */
const statCards = computed(() => {
  if (!def.stats) return []
  const sample = rows.value as unknown as BaseDoc[]
  return def.stats(sample)
})

/* Permissions */
const canCreate = computed(() => auth.can(`${def.permissionBase}.create`))
const approveAction = computed(() => def.actions?.find((a) => a.key === 'approve'))

/* Bulk actions */
const selectedIds = ref<string[]>([])
async function bulkApprove() {
  const action = approveAction.value
  if (!action) return
  const eligible = rows.value.filter((r) => action.fromStatuses.includes(String(r.status)) && selectedIds.value.includes(String(r.id)))
  if (eligible.length === 0) {
    toast.info(t('table.noSelection'), t('approval.inboxEmpty'))
    return
  }
  let ok = 0
  for (const row of eligible) {
    try {
      await apiAction({ id: String(row.id), actionKey: action.key })
      ok++
    } catch {
      /* individual errors already toasted */
    }
  }
  if (ok > 0) {
    qc.invalidateQueries({ queryKey: ['docs', def.key] })
    toast.success(t('table.bulkDone', { n: ok }))
  }
}

/* Row action invocation (used by bulk + row menu) */
const { mutateAsync: apiAction } = useDocAction(def)

async function rowAction(row: Record<string, unknown>, actionKey: string) {
  const action = def.actions?.find((a) => a.key === actionKey)
  if (!action) return
  if (!auth.can(action.permission)) {
    toast.error(t('app.notAuthorizedTitle'), action.permission)
    return
  }
  await apiAction({ id: String(row.id), actionKey })
}

/* CSV export — shared utility (visible columns, current page, labeled honestly). */
function onExportCsv() {
  exportCsv(`${def.key}-${new Date().toISOString().slice(0, 10)}`, def.columns.map((c) => ({ key: c.key, label: label(c.label) })), rows.value as Record<string, unknown>[])
}

function rowTo(row: Record<string, unknown>): string {
  return `/${def.routePath}/${row.id}`
}

function clearFilters() {
  params.status = ''
  params.dateFrom = ''
  params.dateTo = ''
  params.q = ''
  params.page = 1
  search.value = ''
  void router.replace({ query: {} })
}
</script>

<template>
  <div>
    <PageHeader :icon="def.icon" :title="label(def.title)" :count="total" :loading="isLoading">
      <template #actions>
        <Button variant="secondary" size="sm" @click="refetch()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="size-4" aria-hidden="true"><path d="M21 12a9 9 0 11-3-6.7L21 8" /><path d="M21 3v5h-5" /></svg>
          {{ $t('common.refresh') }}
        </Button>
        <Button variant="secondary" size="sm" @click="onExportCsv">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="size-4" aria-hidden="true"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16" /></svg>
          CSV
        </Button>
        <Button v-if="canCreate" variant="primary" size="sm" @click="router.push(`/${def.routePath}/new`)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="size-4" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          {{ $t('common.create') }} {{ label(def.singular) }}
        </Button>
      </template>
    </PageHeader>

    <!-- Stats -->
    <div v-if="statCards.length" class="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard v-for="(s, i) in statCards" :key="i" :label="label(s.label)" :value="s.value" :hint="s.hint ? label(s.hint) : undefined" :tone="s.tone" :icon="s.icon" />
    </div>

    <!-- Filters -->
    <div class="mb-3 flex flex-wrap items-end gap-2.5 rounded-2xl bg-white p-3 shadow-card dark:bg-slate-900 dark:ring-1 dark:ring-slate-800">
      <div class="min-w-52 flex-1">
        <Input v-model="search" :placeholder="t('table.searchPlaceholder')" />
      </div>
      <Select v-model="params.status" class="w-44" :options="[
        { value: '', label: t('common.all') + ' — ' + t('common.status') },
        { value: 'DRAFT', label: 'Draft' },
        { value: 'SUBMITTED', label: t('status.submitted') },
        { value: 'PENDING_APPROVAL', label: 'Pending Approval' },
        { value: 'APPROVED', label: 'Approved' },
        { value: 'POSTED', label: 'Posted' },
        { value: 'REJECTED', label: 'Rejected' },
        { value: 'COMPLETED', label: 'Completed' },
        { value: 'CLOSED', label: 'Closed' },
        { value: 'CANCELLED', label: 'Cancelled' },
        { value: 'VOID', label: 'Void' },
        { value: 'REVERSED', label: 'Reversed' },
      ]" />
      <DateRangePicker class="w-64" :from="params.dateFrom || null" :to="params.dateTo || null"
        @update:from="(v) => ((params.dateFrom = v ?? ''), (params.page = 1))"
        @update:to="(v) => ((params.dateTo = v ?? ''), (params.page = 1))" />
      <Select v-if="def.filters?.some((f) => f.options?.length)" v-model="(params as Record<string, unknown>)[def.filters!.find((f) => f.options?.length)!.key] as string"
        class="w-44"
        :options="[{ value: '', label: label(def.filters!.find((f) => f.options?.length)!.label) }, ...(def.filters!.find((f) => f.options?.length)!.options ?? []).map((o) => ({ value: o.value, label: label(o.label) }))]" />
      <Button variant="ghost" size="sm" @click="clearFilters">
        {{ $t('common.clear') }}
      </Button>
    </div>

    <!-- Table -->
    <DataTable :columns="def.columns" :rows="rows" :loading="isLoading" :error="isError ? String((error as Error)?.message ?? '') : ''"
      selectable :view-key="docKey" sort-key="docDate" :sort-order="params.order" :page="params.page" :per-page="params.perPage" :total="total"
      @sort="(k, o) => ((params.sort = k), (params.order = o))"
      @selection="selectedIds = $event"
      @update:page="params.page = $event"
      @update:perPage="(v) => ((params.perPage = v), (params.page = 1))"
      @row-click="(r) => router.push(rowTo(r))" @retry="refetch()">
      <template #bulk-actions>
        <Button v-if="approveAction && auth.can(approveAction.permission)" variant="subtle" size="sm" @click="bulkApprove">
          {{ $t('table.bulkApprove') }} ({{ selectedIds.length }})
        </Button>
        <slot name="bulk" />
      </template>
      <template #actions="{ row }">
        <div class="flex justify-end gap-1">
          <Button variant="ghost" size="sm" @click.stop="router.push(rowTo(row))">{{ $t('common.view') }}</Button>
          <template v-for="action in (def.actions ?? []).filter((a) => a.fromStatuses.includes(String(row.status)) && auth.can(a.permission))" :key="action.key">
            <Button variant="ghost" size="sm" :class="action.key === 'reject' || action.key === 'void' || action.key === 'reverse' ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'"
              @click.stop="rowAction(row, action.key)">
              {{ label(action.label) }}
            </Button>
          </template>
        </div>
      </template>
    </DataTable>

    <p class="mt-2 text-xs text-slate-400 dark:text-slate-500">
      {{ $t('app.mockNoticeBody') }}
    </p>
  </div>
</template>
