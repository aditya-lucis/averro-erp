<script setup lang="ts">
/** API keys — tenant-scoped, masked after creation, expiry mandatory (Stage 2 §2.3). */
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import Modal from '@/components/ui/Modal.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { formatDate } from '@/utils/format'

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()

const keys = ref([
  { id: 'AK-001', name: 'ERP ↔ BI Corp sync', scopes: 'finance.journal.read, inventory.stock.read', expires: '2027-06-30', lastUsed: new Date(Date.now() - 4 * 3600000).toISOString(), revoked: false },
  { id: 'AK-002', name: 'E-commerce order feed', scopes: 'sales.order.create, inventory.atp.read', expires: '2027-03-31', lastUsed: new Date(Date.now() - 42 * 60000).toISOString(), revoked: false },
  { id: 'AK-003', name: 'Legacy WMS (deprecated)', scopes: '—', expires: '2026-09-30', lastUsed: null, revoked: true },
])

const open = ref(false)
const revealed = ref('')

function create() {
  if (!auth.can('admin.api.create')) {
    toast.error(t('app.notAuthorizedTitle'), 'admin.api.create')
    return
  }
  revealed.value = `avr_live_${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`
  toast.success('API key dibuat', 'Tersimpan sebagai hash; tampilkan sekali lalu mask otomatis.')
  open.value = true
}

function revoke(k: { revoked: boolean }) {
  if (!auth.can('admin.api.create')) return
  k.revoked = true
  toast.info('API key dicabut (demo)')
}
function copyRevealed() {
  void navigator.clipboard?.writeText(revealed.value)
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="key" title="API Key (M2M)" :count="keys.length" subtitle="OAuth2 client-credentials per tenant (ADR-031) · kedaluwarsa wajib, maksimum 12 bulan">
      <template #actions>
        <Button variant="primary" size="sm" @click="create()">{{ t('common.create') }} API Key</Button>
      </template>
    </PageHeader>

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">Nama</th>
            <th class="px-4 py-2.5 font-medium">Scope</th>
            <th class="px-4 py-2.5 font-medium">Kedaluwarsa</th>
            <th class="px-4 py-2.5 font-medium">Terakhir Dipakai</th>
            <th class="px-4 py-2.5 text-right font-medium">Tindakan</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-for="k in keys" :key="k.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="px-4 py-2.5 font-medium text-slate-700 dark:text-slate-200">
              {{ k.name }}
              <Badge :tone="k.revoked ? 'danger' : 'success'" class="ml-1">{{ k.revoked ? 'dicabut' : 'aktif' }}</Badge>
            </td>
            <td class="max-w-xs truncate px-4 py-2.5 font-mono text-xs text-slate-500 dark:text-slate-400" :title="k.scopes">{{ k.scopes }}</td>
            <td class="px-4 py-2.5 text-slate-500 dark:text-slate-400">{{ formatDate(k.expires) }}</td>
            <td class="px-4 py-2.5 text-slate-500 dark:text-slate-400">{{ k.lastUsed ? formatDate(k.lastUsed, true) : '—' }}</td>
            <td class="px-4 py-2.5 text-right">
              <Button v-if="!k.revoked" variant="ghost" size="sm" class="text-rose-600 dark:text-rose-400" @click="revoke(k)">Cabut</Button>
              <span v-else class="text-xs text-slate-400">—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </Card>
    <p class="text-xs text-slate-400">Kunci disimpan ter-hash; seluruh pemakaian ter-audit dengan identitas <code>apikey:</code> sebagai aktor. Kuota terpisah dari pengguna.</p>

    <Modal :open="open" title="API Key Dibuat" description="Salin sekarang — kunci tidak akan ditampilkan lagi." @close="open = false">
      <p class="break-all rounded-xl bg-slate-900 px-4 py-3 font-mono text-xs text-gold-300">{{ revealed }}</p>
      <div class="mt-4 flex justify-end gap-3">
        <Button variant="secondary" @click="open = false">Tutup</Button>
        <Button variant="outline" @click="copyRevealed">{{ t('common.copy') }}</Button>
      </div>
    </Modal>
  </div>
</template>
