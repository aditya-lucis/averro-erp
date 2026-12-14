<script setup lang="ts">
/**
 * Generic transaction detail page — header with status-appropriate actions,
 * info grid, line items, totals, approval trail, audit trail.
 * Posted documents are rendered read-only (financial immutability rule).
 */
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { docRegistryGet } from '@/modules/registry'
import { useDocDetail, useDocAction } from '@/composables/useResource'
import { useAuthStore } from '@/stores/auth'
import { useConfirm } from '@/composables/useConfirm'
import PageHeader from '@/components/domain/PageHeader.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import ApprovalTimeline from '@/components/domain/ApprovalTimeline.vue'
import AuditTrail from '@/components/domain/AuditTrail.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import Icon from '@/components/ui/Icon.vue'
import { formatDate, formatIDR, formatQty } from '@/utils/format'
import { EDITABLE_STATUSES } from '@/constants/statuses'
import type { BaseDoc, ColumnDef } from '@/types'

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const auth = useAuthStore()
const { ask } = useConfirm()

const docKey = route.meta.docKey as string
const def = docRegistryGet(docKey)
const docId = route.params.id as string

const { data, isLoading, isError, error, refetch } = useDocDetail(def, docId)
const doc = computed(() => data.value)
const { mutateAsync: runAction } = useDocAction(def)

const isEditable = computed(() => {
  const editable = def.editableStatuses ?? EDITABLE_STATUSES
  return Boolean(doc.value && editable.includes(doc.value.status) && auth.can(`${def.permissionBase}.create`))
})

function label(l: { id: string; en: string }): string {
  return locale.value === 'id' ? l.id : l.en
}

/** Available actions for the current status + permission. */
const actions = computed(() =>
  (def.actions ?? []).filter((a) => doc.value && a.fromStatuses.includes(doc.value.status) && auth.can(a.permission)),
)

async function invoke(actionKey: string) {
  const action = def.actions?.find((a) => a.key === actionKey)
  if (!action || !doc.value) return
  let comment: string | undefined
  let reason: string | undefined
  if (action.confirm) {
    const res = await ask({
      title: label(action.confirm.title),
      body: label(action.confirm.body),
      danger: ['void', 'reverse', 'reject', 'cancel'].includes(action.key),
      reason: action.confirm.reason,
      reasonRequired: action.confirm.reason,
      confirmLabel: label(action.label),
    })
    if (!res.ok) return
    reason = res.reason
    comment = res.reason
  }
  try {
    await runAction({ id: docId, actionKey, comment, reason })
    await refetch()
  } catch {
    /* toast ditangani oleh useDocAction.onError */
  }
}

/* Line rendering */
const lineColumns = computed(() => def.form?.lines?.columns ?? [])
function cell(row: Record<string, unknown>, col: { key: string; type?: string }): string {
  const v = row[col.key]
  if (v === null || v === undefined || v === '') return '—'
  if (col.type === 'money') return formatIDR(Number(v))
  if (col.type === 'qty') return formatQty(Number(v))
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>
    if ('id' in o && 'en' in o) return locale.value === 'id' ? String(o.id) : String(o.en)
  }
  return String(v)
}

const hasLines = computed(() => (doc.value?.lines ?? []).length > 0)
const lineTotals = computed(() => {
  const lines = (doc.value?.lines ?? []) as Record<string, unknown>[]
  const out: Record<string, number> = {}
  for (const col of lineColumns.value) {
    if (['money', 'qty'].includes(col.type ?? '')) {
      out[col.key] = lines.reduce((s, l) => s + Number(l[col.key] ?? 0), 0)
    }
  }
  return out
})

/* Info fields — every non-status column rendered read-only. */
const infoColumns = computed(() => def.columns.filter((c) => c.type !== 'status'))
function infoValue(col: ColumnDef): string {
  const row = doc.value as unknown as Record<string, unknown> | undefined
  if (!row) return '—'
  const v = col.key.split('.').reduce<unknown>((acc, k) => (acc as Record<string, unknown>)?.[k], row)
  if (v === null || v === undefined || v === '') return '—'
  if (col.type === 'money') return formatIDR(Number(v))
  if (col.type === 'date') return formatDate(String(v))
  if (col.type === 'datetime') return formatDate(String(v), true)
  if (col.type === 'period') return String(v)
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>
    if ('id' in o && 'en' in o) return locale.value === 'id' ? String(o.id) : String(o.en)
  }
  return String(v)
}
void ({} as BaseDoc | undefined)
</script>

<template>
  <div>
    <div v-if="isLoading" class="flex h-64 items-center justify-center">
      <svg class="size-8 animate-spin text-primary-600" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
      </svg>
    </div>
    <ErrorState v-else-if="isError" :detail="String((error as Error)?.message ?? '')" @retry="refetch()" />
    <div v-else-if="doc" class="space-y-5">
      <!-- Header -->
      <PageHeader :icon="def.icon" :title="`${label(def.singular)} ${doc.docNumber}`" :subtitle="formatDate(doc.docDate)">
        <template #actions>
          <Button variant="secondary" size="sm" @click="router.push(`/${def.routePath}`)">
            {{ $t('common.back') }}
          </Button>
          <Button v-if="isEditable" variant="primary" size="sm" @click="router.push(`/${def.routePath}/${doc.id}/edit`)">
            {{ $t('common.edit') }}
          </Button>
          <template v-for="action in actions" :key="action.key">
            <Button :variant="['void', 'reverse', 'reject', 'cancel'].includes(action.key) ? 'danger' : action.variant === 'primary' ? 'primary' : 'outline'"
              size="sm" @click="invoke(action.key)">
              <Icon v-if="action.icon" :name="action.icon" :size="14" />
              {{ label(action.label) }}
            </Button>
          </template>
        </template>
      </PageHeader>

      <!-- Posted lock notice -->
      <p v-if="['POSTED', 'REVERSED', 'VOID', 'CLOSED', 'COMPLETED'].includes(doc.status)"
        class="flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-400">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="size-4 shrink-0" aria-hidden="true">
          <rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 018 0v4" />
        </svg>
        {{ doc.status === 'POSTED' ? t('journal.locked') : t('common.history') }} · {{ doc.journalRef ? `GL: ${doc.journalRef}` : '' }}
      </p>

      <div class="grid gap-5 xl:grid-cols-3">
        <div class="space-y-5 xl:col-span-2">
          <!-- Info grid -->
          <Card :title="t('common.overview')">
            <dl class="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-3">
              <div v-for="col in infoColumns" :key="col.key" class="min-w-0">
                <dt class="text-xs font-medium uppercase tracking-wide text-slate-400">{{ label(col.label) }}</dt>
                <dd class="mt-1 truncate text-sm font-medium text-slate-800 dark:text-slate-200" :title="infoValue(col)">
                  {{ infoValue(col) }}
                </dd>
              </div>
              <div>
                <dt class="text-xs font-medium uppercase tracking-wide text-slate-400">{{ t('common.status') }}</dt>
                <dd class="mt-1"><StatusBadge :status="doc.status" /></dd>
              </div>
            </dl>
            <p v-if="doc.description" class="mt-4 border-t border-slate-100 pt-3 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">
              {{ doc.description }}
            </p>
          </Card>

          <!-- Lines -->
          <Card v-if="hasLines" :title="def.form?.lines?.label.id ?? t('common.lines')" :pad="false">
            <div class="overflow-x-auto">
              <table class="min-w-full divide-y divide-slate-100 text-sm dark:divide-slate-800">
                <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
                  <tr>
                    <th class="px-4 py-2.5 font-medium" v-for="col in lineColumns" :key="col.key">{{ label(col.label) }}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
                  <tr v-for="(line, i) in (doc.lines as Record<string, unknown>[])" :key="i" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td class="px-4 py-2.5" v-for="col in lineColumns" :key="col.key"
                      :class="['money', 'qty'].includes(col.type ?? '') ? 'tnum text-right font-medium' : 'text-slate-700 dark:text-slate-300'">
                      {{ cell(line, col) }}
                    </td>
                  </tr>
                </tbody>
                <tfoot class="border-t-2 border-slate-200 bg-slate-50/80 text-sm font-semibold dark:border-slate-700 dark:bg-slate-950/40">
                  <tr>
                    <td class="px-4 py-2.5 text-xs uppercase tracking-wide text-slate-400" :colspan="Math.max(1, lineColumns.length - Object.keys(lineTotals).length)">
                      {{ t('common.total') }}
                    </td>
                    <td v-for="(v, k) in lineTotals" :key="k" class="tnum px-4 py-2.5 text-right">
                      {{ (lineColumns.find((c) => c.key === k)?.type === 'money') ? formatIDR(v) : formatQty(v) }}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <div class="flex flex-wrap items-center justify-end gap-6 border-t border-slate-100 px-4 py-3 dark:border-slate-800">
              <div class="text-sm">
                <span class="text-slate-500">{{ t('common.grandTotal') }}: </span>
                <span class="tnum font-display text-lg font-bold text-primary-700 dark:text-primary-300">{{ formatIDR(doc.amount) }}</span>
              </div>
            </div>
          </Card>
        </div>

        <!-- Side column -->
        <div class="space-y-5">
          <Card :title="t('approval.title')">
            <ApprovalTimeline :steps="doc.approvalTrail ?? []" />
          </Card>
          <Card :title="t('audit.title')">
            <AuditTrail :events="doc.auditTrail ?? []" />
          </Card>
        </div>
      </div>
    </div>
  </div>
</template>
