<script setup lang="ts">
/** Localization settings — language, formats, timezone (PLT-010, ADR-026). */
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Select from '@/components/ui/Select.vue'
import { setLocale } from '@/i18n'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

const { t, locale } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()

const settings = ref({
  language: locale.value,
  dateFormat: 'DD/MM/YYYY',
  numberFormat: '1.234.567,89',
  timezone: 'Asia/Jakarta (WIB, UTC+7)',
  taxRegion: 'Indonesia (DJPH — Coretax)',
  businessTerms: 'Indonesia formal (istilah teknis ERP dipertahankan)',
})

function changeLanguage(v: string) {
  settings.value.language = v
  setLocale(v === 'id' ? 'id' : 'en')
}

function save() {
  if (!auth.can('admin.localization.update')) {
    toast.error(t('app.notAuthorizedTitle'), 'admin.localization.update')
    return
  }
  toast.success('Pengaturan lokalisasi tersimpan (demo)', 'Berlaku per tenant; istilah akuntansi & pajak Indonesia (PPN, PPh, e-Faktur, e-Bupot, Coretax).')
}
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-5">
    <PageHeader icon="languages" title="Lokalisasi" subtitle="Bahasa Indonesia dahulu (ADR-026) · terminologi akuntansi & pajak Indonesia" />

    <Card title="Bahasa & Format">
      <div class="grid gap-4 md:grid-cols-2">
        <div>
          <p class="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">Bahasa Antarmuka</p>
          <Select :model-value="settings.language" :options="[
            { value: 'id', label: 'Bahasa Indonesia (default)' },
            { value: 'en', label: 'English' },
          ]" @update:model-value="changeLanguage" />
        </div>
        <div>
          <p class="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">Zona Waktu</p>
          <p class="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">{{ settings.timezone }}</p>
        </div>
        <div>
          <p class="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">Format Tanggal</p>
          <p class="rounded-lg bg-slate-100 px-3 py-2 font-mono text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">{{ settings.dateFormat }}</p>
        </div>
        <div>
          <p class="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">Format Angka</p>
          <p class="rounded-lg bg-slate-100 px-3 py-2 font-mono text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">{{ settings.numberFormat }}</p>
        </div>
      </div>
      <div class="mt-4 flex justify-end"><Button variant="primary" size="sm" @click="save">{{ t('common.save') }}</Button></div>
    </Card>

    <Card title="Lingkup Kepatuhan Indonesia">
      <ul class="grid gap-2 text-sm text-slate-600 dark:text-slate-300 md:grid-cols-2">
        <li>• PPN & Faktur Pajak (PMK 131/2024, Coretax PMK 81/2024)</li>
        <li>• PPh 21 TER (PMK 168/2023), e-Bupot Unifikasi</li>
        <li>• BPJS TK & Kesehatan + plafon dinamis</li>
        <li>• SAK EP / PSAK / SAK EMKM multi-buku</li>
        <li>• UU PDP 27/2022 — residensi data Jakarta</li>
        <li>• Retensi 10 tahun (UU KUP Pasal 28)</li>
      </ul>
      <p class="mt-3 text-xs text-slate-400">Seluruh aturan dihitung backend (Tax Engine / payroll engine) — frontend hanya menyajikan.</p>
    </Card>
  </div>
</template>
