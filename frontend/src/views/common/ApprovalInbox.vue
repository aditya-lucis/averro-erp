<script setup lang="ts">
/** Approval inbox — all documents pending the current user's approval, across modules. */
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { api } from '@/api'
import PageHeader from '@/components/domain/PageHeader.vue'
import DataTable from '@/components/data/DataTable.vue'
import Button from '@/components/ui/Button.vue'
import { useToastStore } from '@/stores/toast'
import { formatIDR } from '@/utils/format'
import { docRegistryList } from '@/modules/registry'
import type { ColumnDef, DocTypeDef } from '@/types'

const router = useRouter()
const { t, locale } = useI18n()
const toast = useToastStore()
const qc = useQueryClient()

interface InboxRow extends Record<string, unknown> {
  id: string
  docNumber: string
  docDate: string
  amount: number
  status: string
  docKey?: string
  counterparty?: { name?: string }
  __type: string
  __party: string
  __def: DocTypeDef
}

const { data, isLoading, refetch } = useQuery({
  queryKey: ['approvals', 'inbox'],
  queryFn: async () => {
    const res = await api.get<{ items: Record<string, unknown>[]; total: number }>('approvals/inbox')
    const items = res.items.map((r) => {
      const def = docRegistryList().find((d) => d.key === r.docKey) ?? docRegistryList()[0]
      const row = r as unknown as InboxRow
      row.__type = locale.value === 'id' ? def.title.id : def.title.en
      row.__party = row.counterparty?.name ?? ''
      row.__def = def
      return row
    })
    return { items, total: res.total }
  },
})

const columns: ColumnDef[] = [
  { key: 'docNumber', label: { id: 'Dokumen', en: 'Document' }, type: 'text' },
  { key: '__type', label: { id: 'Jenis', en: 'Type' }, type: 'text' },
  { key: 'docDate', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
  { key: '__party', label: { id: 'Mitra', en: 'Counterparty' }, type: 'text' },
  { key: 'amount', label: { id: 'Nilai', en: 'Amount' }, type: 'money' },
  { key: 'status', label: { id: 'Status', en: 'Status' }, type: 'status' },
]

const rows = computed(() => (data.value?.items ?? []) as unknown as Record<string, unknown>[])

async function act(row: InboxRow, verb: 'approve' | 'reject') {
  const def = row.__def
  let reason: string | undefined
  if (verb === 'reject') {
    reason = window.prompt(t('approval.reasonRequired')) ?? ''
    if (!reason) return
  }
  try {
    await api.post(`${def.resource}/${row.id}/${verb}`, { body: { comment: reason ?? '', reason }, idempotency: true })
    toast.success(`${row.docNumber} — ${verb === 'approve' ? t('approval.approved') : t('approval.rejected')}`)
    qc.invalidateQueries({ queryKey: ['approvals'] })
    await refetch()
  } catch (e) {
    toast.error((e as Error).message, 'Operasi gagal')
  }
}

void formatIDR
</script>

<template>
  <div>
    <PageHeader icon="clipboardCheck" :title="t('approval.inbox')" :count="data?.total ?? 0">
      <template #actions>
        <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
      </template>
    </PageHeader>

    <DataTable :columns="columns" :rows="rows" :loading="isLoading" :total="data?.total ?? 0" :page="1" :per-page="50"
      @row-click="(r) => router.push(`/${(r as unknown as InboxRow).__def.routePath}/${(r as unknown as InboxRow).id}`)">
      <template #actions="{ row }">
        <div class="flex justify-end gap-1">
          <Button variant="ghost" size="sm" class="text-emerald-700 dark:text-emerald-400" @click.stop="act(row as unknown as InboxRow, 'approve')">
            {{ t('common.approve') }}
          </Button>
          <Button variant="ghost" size="sm" class="text-rose-600 dark:text-rose-400" @click.stop="act(row as unknown as InboxRow, 'reject')">
            {{ t('common.reject') }}
          </Button>
        </div>
      </template>
    </DataTable>
    <p v-if="rows.length === 0 && !isLoading" class="mt-4 text-center text-sm text-slate-400">
      {{ t('approval.inboxEmpty') }}
    </p>
  </div>
</template>
