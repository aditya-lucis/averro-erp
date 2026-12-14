<script setup lang="ts">
/** Notification & email settings (PLT-009). */
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()

const channels = ref([
  { key: 'in-app', label: 'Notifikasi In-App', enabled: true, note: 'Realtime via SSE pada port 3000' },
  { key: 'email', label: 'Email (SMTP)', enabled: true, note: 'smtp.averro.co.id · TLS 1.3' },
  { key: 'whatsapp', label: 'WhatsApp Gateway', enabled: false, note: 'Fase 2 (PLT-009)' },
])

const events = ref([
  { key: 'approval.pending', label: 'Dokumen menunggu persetujuan Anda', inApp: true, email: true },
  { key: 'approval.rejected', label: 'Dokumen ditolak', inApp: true, email: true },
  { key: 'journal.posted', label: 'Jurnal diposting', inApp: true, email: false },
  { key: 'period.closed', label: 'Periode ditutup', inApp: true, email: true },
  { key: 'ai.insight', label: 'Insight Wisdom Engine', inApp: true, email: false },
  { key: 'ai.quota', label: 'Kuota AI 50/80/100%', inApp: true, email: true },
  { key: 'stock.low', label: 'Stok di bawah titik pesan', inApp: true, email: true },
  { key: 'dunning.h7', label: 'Piutang jatuh tempo H+7/30/60', inApp: true, email: true },
])

function toggle(row: { enabled: boolean }) {
  if (!auth.can('admin.notification.update')) {
    toast.error(t('app.notAuthorizedTitle'), 'admin.notification.update')
    return
  }
  row.enabled = !row.enabled
  toast.info(row.enabled ? 'Diaktifkan' : 'Dinonaktifkan' + ' (demo)')
}

function save() {
  if (!auth.can('admin.notification.update')) return
  toast.success('Pengaturan notifikasi tersimpan (demo)')
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="bell" title="Pengaturan Notifikasi & Email" subtitle="In-app + email (WhatsApp gateway Fase 2)">
      <template #actions>
        <Button variant="primary" size="sm" @click="save">{{ t('common.save') }}</Button>
      </template>
    </PageHeader>

    <div class="grid gap-4 lg:grid-cols-3">
      <Card v-for="c in channels" :key="c.key" :title="c.label">
        <div class="flex items-center justify-between">
          <p class="text-sm text-slate-500 dark:text-slate-400">{{ c.note }}</p>
          <Badge :tone="c.enabled ? 'success' : 'default'">{{ c.enabled ? 'aktif' : 'nonaktif' }}</Badge>
        </div>
        <div class="mt-3">
          <Button variant="outline" size="sm" @click="toggle(c)">{{ c.enabled ? 'Nonaktifkan' : 'Aktifkan' }}</Button>
        </div>
      </Card>
    </div>

    <Card :title="'Preferensi Peristiwa'" :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">Peristiwa</th>
            <th class="px-4 py-2.5 text-center font-medium">In-App</th>
            <th class="px-4 py-2.5 text-center font-medium">Email</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-for="e in events" :key="e.key" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="px-4 py-2.5 text-slate-700 dark:text-slate-200">{{ e.label }}</td>
            <td class="px-4 py-2.5 text-center">
              <input type="checkbox" v-model="e.inApp" class="size-4 rounded border-slate-300 text-primary-600 dark:border-slate-600 dark:bg-slate-800" />
            </td>
            <td class="px-4 py-2.5 text-center">
              <input type="checkbox" v-model="e.email" class="size-4 rounded border-slate-300 text-primary-600 dark:border-slate-600 dark:bg-slate-800" />
            </td>
          </tr>
        </tbody>
      </table>
    </Card>
  </div>
</template>
