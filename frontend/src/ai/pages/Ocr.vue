<script setup lang="ts">
/** OCR document processing — upload → extraction → human verification (HITL mandatory, AI-006). */
import { computed, onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import Input from '@/components/ui/Input.vue'
import Icon from '@/components/ui/Icon.vue'
import { useToastStore } from '@/stores/toast'
import { useAuthStore } from '@/stores/auth'
import { formatIDR } from '@/utils/format'

const { t } = useI18n()
const toast = useToastStore()
const auth = useAuthStore()

type Stage = 'empty' | 'processing' | 'review' | 'done'
const stage = ref<Stage>('empty')
const progress = ref(0)
const fileName = ref('')

const extracted = ref({
  vendorName: 'PT Kimia Prima Sentosa',
  invoiceNo: 'INV/4471/2026',
  invoiceDate: '2026-12-08',
  dueDate: '2026-12-23',
  dpp: 46_500_000,
  vat: 5_115_000,
  total: 51_615_000,
  npwp: '22.333.444.5-607.000',
  poRef: 'PO-202612-0031',
  confidence: 0.94,
})

const verified = ref(false)

/* Audit bug: timer harus dibersihkan bila komponen dilepas atau file baru dipilih,
   agar tidak ada timer ganda / toast setelah keluar halaman. */
let ocrTimer: ReturnType<typeof setInterval> | null = null
function clearOcrTimer() {
  if (ocrTimer !== null) {
    clearInterval(ocrTimer)
    ocrTimer = null
  }
}
onBeforeUnmount(clearOcrTimer)

function onFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (!auth.can('ai.ocr.use')) {
    toast.error(t('app.notAuthorizedTitle'), 'ai.ocr.use')
    return
  }
  clearOcrTimer()
  fileName.value = file.name
  stage.value = 'processing'
  progress.value = 0
  ocrTimer = setInterval(() => {
    progress.value += 9 + Math.random() * 14
    if (progress.value >= 100) {
      clearOcrTimer()
      stage.value = 'review'
      toast.info('Ekstraksi selesai', 'Verifikasi manusia wajib sebelum masuk ke AP Bill (HITL).')
    }
  }, 220)
}

const canVerify = computed(() => auth.can('finance.ap.create'))

function approve() {
  verified.value = true
  stage.value = 'done'
  toast.success('Dokumen terverifikasi (demo)', 'Data diteruskan ke draft AP Bill — dua pulik penciptaan tetap di backend.')
}

function reset() {
  clearOcrTimer()
  stage.value = 'empty'
  progress.value = 0
  fileName.value = ''
  verified.value = false
}
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-5">
    <div>
      <h1 class="font-display text-xl font-bold text-slate-900 dark:text-slate-50">OCR Dokumen Faktur Pemasok</h1>
      <p class="text-sm text-slate-500 dark:text-slate-400">Ekstraksi + verifikasi manusia (AI-006) — OCR dilatih tata letak faktur & Faktur Pajak lokal.</p>
    </div>

    <!-- Upload -->
    <Card v-if="stage === 'empty'" title="Unggah Dokumen">
      <label class="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 px-6 py-12 text-center transition hover:border-primary-400 hover:bg-primary-50/40 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:border-primary-600">
        <span class="flex size-12 items-center justify-center rounded-2xl bg-primary-100 text-primary-600 dark:bg-primary-950 dark:text-primary-300">
          <Icon name="scan" :size="22" />
        </span>
        <span class="text-sm font-medium text-slate-600 dark:text-slate-300">Tarik & letakkan PDF / foto faktur, atau klik untuk memilih</span>
        <span class="text-xs text-slate-400">PDF, JPG, PNG hingga 10 MB · didukung Wisdom Engine OCR</span>
        <input type="file" accept="application/pdf,image/*" class="sr-only" @change="onFile" />
      </label>
    </Card>

    <!-- Processing -->
    <Card v-else-if="stage === 'processing'" :title="`Memproses ${fileName}`">
      <div class="space-y-3">
        <div class="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div class="h-full rounded-full bg-primary-600 transition-[width]" :style="{ width: `${Math.min(100, progress)}%` }" />
        </div>
        <ul class="space-y-1 text-xs text-slate-400">
          <li>• Segmentasi halaman & deteksi tabel…</li>
          <li>• OCR kolom vendor, nomor, tanggal, DPP, PPN…</li>
          <li>• Validasi format NPWP & nomor Faktur Pajak…</li>
        </ul>
      </div>
    </Card>

    <!-- Review (HITL) -->
    <Card v-else-if="stage === 'review'" title="Verifikasi Hasil Ekstraksi" :subtitle="`Keyakinan model ${(extracted.confidence * 100).toFixed(0)}% — ${fileName}`">
      <div class="grid gap-4 md:grid-cols-2">
        <Input :model-value="extracted.vendorName" label="Vendor" disabled />
        <Input :model-value="extracted.invoiceNo" label="No. Faktur Vendor" disabled />
        <Input :model-value="extracted.invoiceDate" type="date" label="Tanggal Faktur" disabled />
        <Input :model-value="extracted.dueDate" type="date" label="Jatuh Tempo" disabled />
        <Input :model-value="extracted.npwp" label="NPWP" disabled />
        <Input :model-value="extracted.poRef" label="Referensi PO" disabled />
        <Input :model-value="formatIDR(extracted.dpp)" label="DPP" disabled />
        <Input :model-value="formatIDR(extracted.vat)" label="PPN Masukan (11%)" disabled />
      </div>
      <div class="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
        <p class="text-sm font-semibold text-slate-700 dark:text-slate-200">
          Total: <span class="tnum text-primary-700 dark:text-primary-300">{{ formatIDR(extracted.total) }}</span>
        </p>
        <div class="flex gap-2">
          <Button variant="secondary" @click="reset">Ulangi</Button>
          <Button variant="primary" :disabled="!canVerify" @click="approve">Verifikasi & Buat Draft AP</Button>
        </div>
      </div>
      <p v-if="!canVerify" class="mt-2 text-xs text-rose-500">Peran Anda tidak memiliki izin finance.ap.create untuk membuat draft.</p>
    </Card>

    <!-- Done -->
    <Card v-else title="Dokumen Terverifikasi">
      <div class="flex items-start gap-3">
        <span class="flex size-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300">
          <Icon name="checkCircle" :size="19" />
        </span>
        <div>
          <p class="font-medium text-slate-800 dark:text-slate-100">AP-202612-0042 (Draft) dibuat dari hasil OCR</p>
          <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">Dokumen menunggu three-way matching oleh Staf Akuntansi. Jurnal tidak dibuat pada tahap ini.</p>
          <div class="mt-3 flex gap-2">
            <RouterLink to="/finance/vendor-bills"><Button variant="outline" size="sm">Buka AP Bill</Button></RouterLink>
            <Button variant="ghost" size="sm" @click="reset">Proses dokumen lain</Button>
          </div>
        </div>
        <Badge tone="success" class="ml-auto">Terverifikasi</Badge>
      </div>
    </Card>
  </div>
</template>
