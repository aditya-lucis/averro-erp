<script setup lang="ts">
/** Webhooks — outbound HMAC + retry + DLQ + replay (ADR-030). */
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import Modal from '@/components/ui/Modal.vue'
import Input from '@/components/ui/Input.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { formatDate, timeAgo } from '@/utils/format'

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()

const webhooks = ref([
  { id: 'WH-001', url: 'https://erp-partner.example.co.id/hooks/averro', events: 'fin.ar_invoice.posted, fin.customer_payment.completed', status: 'active', secret: 'whsec_••••••••••4c8a', lastDelivery: new Date(Date.now() - 12 * 60000).toISOString(), lastStatus: 200 },
  { id: 'WH-002', url: 'https://bi-corp.example.com/ingest/averro', events: 'inv.stock_ledger.*, fin.journal.posted', status: 'active', secret: 'whsec_••••••••••91f0', lastDelivery: new Date(Date.now() - 95 * 60000).toISOString(), lastStatus: 500 },
  { id: 'WH-003', url: 'https://legacy-app.example.net/notify', events: 'prc.purchase_order.approved', status: 'paused', secret: 'whsec_••••••••••22b7', lastDelivery: new Date(Date.now() - 3 * 86400000).toISOString(), lastStatus: 410 },
])

const open = ref(false)
const form = ref({ url: '', events: '' })

const canCreate = () => auth.can('admin.webhook.create')

function create() {
  if (!canCreate()) return
  toast.success('Webhook terdaftar (demo)', 'Secret ditampilkan sekali dan disimpan ter-hash; delivery HMAC + retry 5x + DLQ.')
  open.value = false
}

function replay(w: { id: string }) {
  toast.info(`Replay ${w.id} (demo)`, 'Event dari DLQ dikirim ulang dengan Idempotency-Key sama.')
}

function revoke(w: { id: string; status: string }) {
  if (!auth.can('admin.webhook.revoke')) {
    toast.error(t('app.notAuthorizedTitle'), 'admin.webhook.revoke')
    return
  }
  w.status = 'paused'
  toast.info(`${w.id} dicabut (demo)`)
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="webhook" title="Webhook Keluar" :count="webhooks.length" subtitle="HMAC signature + retry eksponensial + DLQ + replay (ADR-030)">
      <template #actions>
        <Button variant="primary" size="sm" :disabled="!canCreate()" @click="open = true">{{ t('common.create') }} Webhook</Button>
      </template>
    </PageHeader>

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">URL</th>
            <th class="px-4 py-2.5 font-medium">Event</th>
            <th class="px-4 py-2.5 font-medium">Secret</th>
            <th class="px-4 py-2.5 font-medium">Pengiriman Terakhir</th>
            <th class="px-4 py-2.5 text-right font-medium">Tindakan</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-for="w in webhooks" :key="w.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="px-4 py-2.5">
              <span class="block font-mono text-xs font-medium text-slate-700 dark:text-slate-200">{{ w.url }}</span>
              <Badge :tone="w.status === 'active' ? 'success' : 'default'" class="mt-1">{{ w.status }}</Badge>
            </td>
            <td class="max-w-xs truncate px-4 py-2.5 font-mono text-xs text-slate-500 dark:text-slate-400" :title="w.events">{{ w.events }}</td>
            <td class="px-4 py-2.5 font-mono text-xs text-slate-400">{{ w.secret }}</td>
            <td class="px-4 py-2.5 text-slate-500 dark:text-slate-400">
              <Badge :tone="w.lastStatus >= 200 && w.lastStatus < 300 ? 'success' : 'danger'">{{ w.lastStatus }}</Badge>
              <span class="ml-1 text-xs">{{ timeAgo(w.lastDelivery, 'id') }}</span>
            </td>
            <td class="px-4 py-2.5 text-right">
              <span class="flex justify-end gap-1">
                <Button variant="ghost" size="sm" @click="replay(w)">Replay</Button>
                <Button variant="ghost" size="sm" class="text-rose-600 dark:text-rose-400" @click="revoke(w)">Cabut</Button>
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </Card>

    <Modal :open="open" title="Daftarkan Webhook" description="Secret ditampilkan sekali setelah dibuat." @close="open = false">
      <form class="space-y-4" @submit.prevent="create">
        <Input v-model="form.url" label="URL Tujuan" placeholder="https://partner.example.id/hooks" required />
        <Input v-model="form.events" label="Event (pisah koma)" placeholder="fin.ar_invoice.posted, inv.adjustment.posted" required
          help="Konvensi event: <domain>.<aggregate>.<aksi> (Stage 3 §9)" />
        <div class="flex justify-end gap-3">
          <Button variant="secondary" @click="open = false">{{ t('common.cancel') }}</Button>
          <Button type="submit" variant="primary" :disabled="!form.url || !form.events">Daftarkan</Button>
        </div>
      </form>
    </Modal>
    <p class="hidden">{{ formatDate('2026-12-13') }}</p>
  </div>
</template>
