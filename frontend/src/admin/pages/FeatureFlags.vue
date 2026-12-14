<script setup lang="ts">
/** Feature flags — per module, per tenant (packaged feature_flags). */
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()

const flags = ref([
  { key: 'three_d_warehouse', label: '3D Warehouse Viewer (EP-INV-09)', phase: 'P3', on: false, note: 'Lazy-loaded chunk < 350 KB · fallback 2D' },
  { key: 'nl_query', label: 'Natural Language Query (BI)', phase: 'P3', on: true, note: 'Semantic layer allowlist + LIMIT' },
  { key: 'ocr_ap', label: 'OCR Faktur Pemasok', phase: 'P3', on: true, note: 'HITL wajib' },
  { key: 'coretax_direct', label: 'Konektor Coretax Langsung (PJAP)', phase: 'P4', on: false, note: 'Menunggu validasi resmi DJP/PJAP (D-01)' },
  { key: 'whatsapp_notif', label: 'Notifikasi WhatsApp', phase: 'P2', on: false, note: 'Gateway terjadwal' },
  { key: 'intercompany_basic', label: 'Transaksi Antar-Badan Usaha Dasar', phase: 'P1', on: true, note: 'BR-ORG-03 — satu instruction dua set posting' },
  { key: 'lot_serial', label: 'Kontrol Lot/Serial + FEFO', phase: 'P1', on: true, note: 'FR-INV-002 Must — dibuka via backlog' },
  { key: 'commission', label: 'Akrual & Pembayaran Komisi', phase: 'P2', on: false, note: 'ADR-039 Proposed — akrual saat pembayaran' },
])

function toggle(f: { on: boolean; label: string }) {
  if (!auth.can('admin.feature.update')) {
    toast.error(t('app.notAuthorizedTitle'), 'admin.feature.update')
    return
  }
  f.on = !f.on
  toast.info(`${f.label} ${f.on ? 'aktif' : 'nonaktif'} (demo)`, 'Feature flag per modul — diluncurkan lewat pipeline dengan canary release.')
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="flag" title="Konfigurasi Fitur (Feature Flags)" :count="flags.length" subtitle="Paket langganan menentukan fitur aktif; ekspansi fitur via flag berversi" />

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">Fitur</th>
            <th class="px-4 py-2.5 font-medium">Fase</th>
            <th class="px-4 py-2.5 font-medium">Catatan</th>
            <th class="px-4 py-2.5 text-right font-medium">Status</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-for="f in flags" :key="f.key" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="px-4 py-2.5 font-medium text-slate-700 dark:text-slate-200">{{ f.label }}</td>
            <td class="px-4 py-2.5"><Badge tone="primary">{{ f.phase }}</Badge></td>
            <td class="max-w-md px-4 py-2.5 text-xs text-slate-500 dark:text-slate-400">{{ f.note }}</td>
            <td class="px-4 py-2.5 text-right">
              <Badge :tone="f.on ? 'success' : 'default'">{{ f.on ? 'aktif' : 'nonaktif' }}</Badge>
              <Button variant="ghost" size="sm" class="ml-2" :disabled="!auth.can('admin.feature.update')" @click="toggle(f)">
                {{ f.on ? 'Matikan' : 'Aktifkan' }}
              </Button>
            </td>
          </tr>
        </tbody>
      </table>
    </Card>
    <p class="text-xs text-slate-400">Lot/serial, komisi, konsolidasi dasar & intercompany dasar sebelumnya hilang dari backlog Stage 5 (AR-003) — ditandai wajib diimplementasikan via feature flag + gap register.</p>
  </div>
</template>
