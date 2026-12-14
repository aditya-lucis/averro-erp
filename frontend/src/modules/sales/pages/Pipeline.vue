<script setup lang="ts">
/**
 * CRM Pipeline — leads, opportunities, activities in one workbench.
 * Lead → convert → opportunity → quotation (CPQ) → SO.
 */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { api } from '@/api'
import { ApiError } from '@/api/types'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import Badge from '@/components/ui/Badge.vue'
import Tabs from '@/components/ui/Tabs.vue'
import DataTable from '@/components/data/DataTable.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import { useToastStore } from '@/stores/toast'
import { formatIDR } from '@/utils/format'
import type { ColumnDef } from '@/types'

interface Lead { id: string; name: string; company: string; source: string; stage: 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'CONVERTED' | 'LOST'; owner: string; value: number; note: string }
interface Opportunity { id: string; name: string; customer: string; stage: 'PROSPECT' | 'PROPOSAL' | 'NEGOTIATION' | 'WON' | 'LOST'; value: number; probability: number; closeDate: string; owner: string }
interface Activity { id: string; type: 'CALL' | 'EMAIL' | 'MEETING' | 'TASK'; subject: string; relatedTo: string; due: string; done: boolean; owner: string }

const { t } = useI18n()
const toast = useToastStore()
const qc = useQueryClient()

const leadsQ = useQuery({ queryKey: ['crm', 'leads'], queryFn: () => api.get<Lead[]>('sales/leads') })
const oppsQ = useQuery({ queryKey: ['crm', 'opportunities'], queryFn: () => api.get<Opportunity[]>('sales/opportunities') })
const actsQ = useQuery({ queryKey: ['crm', 'activities'], queryFn: () => api.get<Activity[]>('sales/activities') })

const leads = computed(() => leadsQ.data.value ?? [])
const opps = computed(() => oppsQ.data.value ?? [])
const acts = computed(() => actsQ.data.value ?? [])

const q = ref('')
const matches = (s: string) => !q.value.trim() || s.toLowerCase().includes(q.value.trim().toLowerCase())

const leadCols: ColumnDef[] = [
  { key: 'name', label: { id: 'Lead', en: 'Lead' }, type: 'text' },
  { key: 'company', label: { id: 'Perusahaan', en: 'Company' }, type: 'text' },
  { key: 'source', label: { id: 'Sumber', en: 'Source' }, type: 'text' },
  { key: 'stage', label: { id: 'Tahap', en: 'Stage' }, type: 'text' },
  { key: 'value', label: { id: 'Estimasi', en: 'Estimate' }, type: 'money' },
  { key: 'owner', label: { id: 'Pemilik', en: 'Owner' }, type: 'text' },
]
const oppCols: ColumnDef[] = [
  { key: 'name', label: { id: 'Peluang', en: 'Opportunity' }, type: 'text' },
  { key: 'customer', label: { id: 'Pelanggan', en: 'Customer' }, type: 'text' },
  { key: 'stage', label: { id: 'Tahap', en: 'Stage' }, type: 'text' },
  { key: 'value', label: { id: 'Nilai', en: 'Value' }, type: 'money' },
  { key: 'probability', label: { id: 'Probabilitas', en: 'Probability' }, type: 'percent' },
  { key: 'closeDate', label: { id: 'Tutup', en: 'Close' }, type: 'date' },
]
const actCols: ColumnDef[] = [
  { key: 'type', label: { id: 'Jenis', en: 'Type' }, type: 'text' },
  { key: 'subject', label: { id: 'Subjek', en: 'Subject' }, type: 'text' },
  { key: 'relatedTo', label: { id: 'Terkait', en: 'Related' }, type: 'text' },
  { key: 'due', label: { id: 'Jatuh Tempo', en: 'Due' }, type: 'date' },
  { key: 'owner', label: { id: 'Pemilik', en: 'Owner' }, type: 'text' },
]

const stageTone: Record<string, 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'> = {
  NEW: 'default', CONTACTED: 'info', QUALIFIED: 'warning', CONVERTED: 'success', LOST: 'danger',
  PROSPECT: 'info', PROPOSAL: 'warning', NEGOTIATION: 'primary', WON: 'success',
}

const converting = ref<string | null>(null)
async function convertLead(lead: Lead) {
  converting.value = lead.id
  try {
    await api.post(`sales/leads/${lead.id}/convert`, { body: {} })
    await qc.invalidateQueries({ queryKey: ['crm'] })
    toast.success(`Lead ${lead.name} dikonversi menjadi peluang`)
  } catch (e) {
    const err = e as ApiError
    toast.error(err.title || 'Konversi gagal', err.detail)
  } finally {
    converting.value = null
  }
}

const openPipeline = computed(() => opps.value.filter((o) => !['WON', 'LOST'].includes(o.stage)))
const weighted = computed(() => openPipeline.value.reduce((s, o) => s + (o.value * o.probability) / 100, 0))
const wonValue = computed(() => opps.value.filter((o) => o.stage === 'WON').reduce((s, o) => s + o.value, 0))
const winRate = computed(() => {
  const closed = opps.value.filter((o) => ['WON', 'LOST'].includes(o.stage)).length
  return opps.value.length && closed ? Math.round((opps.value.filter((o) => o.stage === 'WON').length / closed) * 100) : 0
})
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">Pipeline CRM</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Lead → Peluang → Penawaran → Sales Order</p>
      </div>
      <div class="w-56"><Input v-model="q" placeholder="Filter semua daftar…" /></div>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Peluang Terbuka" :value="String(openPipeline.length)" icon="bulb" />
      <KpiCard label="Nilai Tertimbang" :value="formatIDR(weighted)" icon="wallet" hint="Nilai × probabilitas" />
      <KpiCard label="Menang (YTD)" :value="formatIDR(wonValue)" icon="trophy" tone="positive" />
      <KpiCard label="Win Rate" :value="`${winRate}%`" icon="gauge" tone="warning" />
    </div>

    <Card>
      <Tabs
        :tabs="[
          { key: 'leads', label: 'Lead', badge: leads.filter((l) => !['CONVERTED', 'LOST'].includes(l.stage)).length },
          { key: 'opps', label: 'Peluang', badge: openPipeline.length },
          { key: 'acts', label: 'Aktivitas', badge: acts.filter((a) => !a.done).length },
        ]"
      >
        <template #leads>
          <DataTable :columns="leadCols" :rows="leads.filter((l) => matches(`${l.name} ${l.company}`)) as unknown as Record<string, unknown>[]" row-key="id" :page="1" :per-page="leads.length" :total="leads.length" dense>
            <template #actions="{ row }">
              <Badge :tone="stageTone[String(row.stage)] ?? 'default'">{{ row.stage }}</Badge>
              <Button v-if="!['CONVERTED', 'LOST'].includes(String(row.stage))" variant="ghost" size="sm" :loading="converting === row.id" @click.stop="convertLead(row as unknown as Lead)">Konversi</Button>
            </template>
          </DataTable>
        </template>
        <template #opps>
          <DataTable :columns="oppCols" :rows="opps.filter((o) => matches(`${o.name} ${o.customer}`)) as unknown as Record<string, unknown>[]" row-key="id" :page="1" :per-page="opps.length" :total="opps.length" dense>
            <template #actions="{ row }">
              <Badge :tone="stageTone[String(row.stage)] ?? 'default'">{{ row.stage }}</Badge>
              <RouterLink v-if="row.stage === 'WON'" to="/sales/quotations/new"><Button variant="ghost" size="sm">Buat Penawaran</Button></RouterLink>
            </template>
          </DataTable>
        </template>
        <template #acts>
          <DataTable :columns="actCols" :rows="acts.filter((a) => matches(a.subject)) as unknown as Record<string, unknown>[]" row-key="id" :page="1" :per-page="acts.length" :total="acts.length" dense>
            <template #actions="{ row }">
              <Badge :tone="row.done ? 'success' : 'warning'">{{ row.done ? 'Selesai' : 'Terbuka' }}</Badge>
            </template>
          </DataTable>
        </template>
      </Tabs>
    </Card>

    <Card title="Alur Kerja CRM">
      <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
        <li>• Lead dikonversi menjadi peluang; pelanggan baru dibuat bila belum terdaftar.</li>
        <li>• Peluang menang menjadi dasar penawaran (CPQ) — harga bertingkat mengikuti volume.</li>
        <li>• Penawaran disetujui menjadi Sales Order — memicu cek limit kredit.</li>
        <li>• Komisi dihitung dari penerimaan kas, bukan dari order (kebijakan akuntansi).</li>
      </ul>
    </Card>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>
  </div>
</template>
