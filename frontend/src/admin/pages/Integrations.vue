<script setup lang="ts">
/** Integrations — Coretax, bank, WhatsApp gateway, absensi (katalog konektor). */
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

const integrations = ref([
  {
    key: 'coretax',
    name: 'DJPH Coretax (e-Faktur / e-Bupot / SPT)',
    phase: 'Fase 1 — manual-assist + validasi pra-kirim',
    status: 'unverified',
    note: 'Jalur resmi PJAP [NEEDS VALIDATION — D-01]; adapter anti-corruption layer',
  },
  {
    key: 'bank-statement',
    name: 'Impor Mutasi Bank (statement file)',
    phase: 'Fase 1 — import file',
    status: 'active',
    note: 'UD-10: API bank fase lanjut; VA/QRIS via payment gateway',
  },
  {
    key: 'whatsapp',
    name: 'WhatsApp Business Gateway (notifikasi)',
    phase: 'Fase 2',
    status: 'planned',
    note: 'PLT-009: in-app + email lebih dulu',
  },
  {
    key: 'attendance',
    name: 'Mesin Absensi (integrasi kehadiran)',
    phase: 'Fase 3',
    status: 'planned',
    note: 'HCM-002',
  },
  {
    key: 'ecommerce',
    name: 'Marketplace / e-Commerce Order Feed',
    phase: 'Fase 3',
    status: 'planned',
    note: 'SLS-002: kanal order capture',
  },
])

const statusTone: Record<string, 'success' | 'warning' | 'default'> = { active: 'success', unverified: 'warning', planned: 'default' }

function configure(key: string) {
  if (!auth.can('admin.integration.update')) {
    toast.error(t('app.notAuthorizedTitle'), 'admin.integration.update')
    return
  }
  toast.info('Konfigurasi konektor (demo)', `Kredensial disimpan terenkripsi; ${key} mengikuti kontrak Stage 4 Doc 11.`)
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="plug" title="Integrasi" :count="integrations.length" subtitle="Katalog event, konektor, import/export — contract per Stage 4 Doc 11" />

    <div class="grid gap-4 md:grid-cols-2">
      <Card v-for="i in integrations" :key="i.key" :title="i.name">
        <div class="flex items-center gap-2">
          <Badge :tone="statusTone[i.status]">{{ i.status }}</Badge>
          <span class="text-xs text-slate-400">{{ i.phase }}</span>
        </div>
        <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">{{ i.note }}</p>
        <div class="mt-4"><Button variant="outline" size="sm" :disabled="!auth.can('admin.integration.update')" @click="configure(i.key)">Konfigurasi</Button></div>
      </Card>
    </div>
    <p class="text-xs text-slate-400">Tidak ada endpoint DJP yang dikarang — seluruh klaim integrasi Coretax berlabel [NEEDS VALIDATION] sampai jalur resmi tervalidasi (X-1).</p>
  </div>
</template>
