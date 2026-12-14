<script setup lang="ts">
/** Currencies & localization settings (PLT-010). */
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import Select from '@/components/ui/Select.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

const { t, locale } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()

const currencies = ref([
  { code: 'IDR', name: 'Rupiah', decimals: 0, functional: true, rate: '1 (fungsional)' },
  { code: 'USD', name: 'US Dollar', decimals: 2, functional: false, rate: '16.050 (transaksi)' },
  { code: 'SGD', name: 'Singapore Dollar', decimals: 2, functional: false, rate: '12.090 (transaksi)' },
  { code: 'EUR', name: 'Euro', decimals: 2, functional: false, rate: '17.560 (transaksi)' },
])

const loc = ref({
  language: locale.value,
  dateFormat: 'DD/MM/YYYY',
  numberFormat: '1.234.567,89',
  timezone: 'Asia/Jakarta (WIB)',
  negativeSign: '(Rp 1.234)',
})

const canUpdate = () => auth.can('admin.currency.update') || auth.can('admin.localization.update')

function save() {
  if (!canUpdate()) {
    toast.error(t('app.notAuthorizedTitle'), 'admin.localization.update')
    return
  }
  toast.success('Pengaturan tersimpan (demo)', 'Lokalisasi berlaku per tenant; batas minimum platform tidak dapat diturunkan.')
}
</script>

<template>
  <div class="space-y-5">
    <PageHeader icon="globe" title="Mata Uang & Lokalisasi" subtitle="IDR (0 desimal) fungsional default · UD-03: lingkup multi-currency Release 1 [ASUMSI: IDR-only baseline]" />

    <div class="grid gap-4 lg:grid-cols-2">
      <Card title="Mata Uang" :pad="false">
        <table class="min-w-full text-sm">
          <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
            <tr>
              <th class="px-4 py-2.5 font-medium">Kode</th>
              <th class="px-4 py-2.5 font-medium">Nama</th>
              <th class="px-4 py-2.5 text-right font-medium">Desimal</th>
              <th class="px-4 py-2.5 font-medium">Kurs</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
            <tr v-for="c in currencies" :key="c.code" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
              <td class="px-4 py-2.5">
                {{ c.code }}
                <Badge v-if="c.functional" tone="gold" class="ml-1">fungsional</Badge>
              </td>
              <td class="px-4 py-2.5 text-slate-600 dark:text-slate-300">{{ c.name }}</td>
              <td class="tnum px-4 py-2.5 text-right text-slate-500 dark:text-slate-400">{{ c.decimals }}</td>
              <td class="px-4 py-2.5 text-slate-500 dark:text-slate-400">{{ c.rate }}</td>
            </tr>
          </tbody>
        </table>
        <p class="px-4 py-3 text-xs text-slate-400">Kurs terpisah: kurs transaksi, kurs tutup buku (penilaian ulang), kurs fiskal DJP (BR-FIN-008). Presisi NUMERIC(18,8).</p>
      </Card>

      <Card title="Lokalisasi">
        <div class="grid gap-4 md:grid-cols-2">
          <div>
            <p class="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">Bahasa</p>
            <Select v-model="loc.language" :options="[
              { value: 'id', label: 'Bahasa Indonesia (default)' },
              { value: 'en', label: 'English' },
            ]" />
          </div>
          <div>
            <p class="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">Format Tanggal</p>
            <p class="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">{{ loc.dateFormat }}</p>
          </div>
          <div>
            <p class="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">Format Angka</p>
            <p class="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">{{ loc.numberFormat }}</p>
          </div>
          <div>
            <p class="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">Zona Waktu</p>
            <p class="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">{{ loc.timezone }}</p>
          </div>
          <div class="md:col-span-2">
            <p class="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">Tanda Negatif (akuntansi)</p>
            <p class="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">{{ loc.negativeSign }}</p>
          </div>
        </div>
        <div class="mt-4 flex justify-end">
          <Button variant="primary" size="sm" @click="save">{{ t('common.save') }}</Button>
        </div>
      </Card>
    </div>
  </div>
</template>
