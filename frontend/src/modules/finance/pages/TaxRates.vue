<script setup lang="ts">
/** Tax rates — effective-dated configuration (Stage 3 §12 verified facts; backend owns calc). */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Select from '@/components/ui/Select.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { formatDate } from '@/utils/format'
import type { TaxCode, L } from '@/types'

const { t, locale } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()

const { data, isLoading, refetch } = useQuery({
  queryKey: ['finance', 'tax-codes'],
  queryFn: () => api.get<TaxCode[]>('finance/tax-codes'),
})

const kindFilter = ref('')
const kinds = computed(() => [...new Set((data.value ?? []).map((c) => c.kind))])

const filtered = computed(() => (data.value ?? []).filter((c) => !kindFilter.value || c.kind === kindFilter.value))

function label(l: L): string {
  return locale.value === 'id' ? l.id : l.en
}

const kindTone: Record<string, 'primary' | 'gold' | 'info' | 'default'> = { PPN: 'primary', PPh: 'gold', BPJS: 'info', LAIN: 'default' }

const canUpdate = computed(() => auth.can('tax.rate.update'))
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="percent" title="Tarif & Kode Pajak" :count="(data ?? []).length"
      subtitle="Konfigurasi ber-tanggal-efektif (Tax Engine) — nilai PMK 131/2024, PP 94/2010, PMK 168/2023, dst.">
      <template #actions>
        <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
        <Button v-if="canUpdate" variant="primary" size="sm"
          @click="toast.warning('Tambah kode pajak', 'Perubahan tarif dijalankan via backend Tax Engine + approval (demo).')">
          {{ t('common.create') }}
        </Button>
      </template>
    </PageHeader>

    <div class="flex flex-wrap gap-2">
      <Select v-model="kindFilter" class="w-40" :options="[
        { value: '', label: t('common.all') },
        ...kinds.map((k) => ({ value: k, label: k })),
      ]" />
    </div>

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">Kode</th>
            <th class="px-4 py-2.5 font-medium">Nama</th>
            <th class="px-4 py-2.5 font-medium">Jenis</th>
            <th class="px-4 py-2.5 text-right font-medium">Tarif</th>
            <th class="px-4 py-2.5 font-medium">Efektif</th>
            <th class="px-4 py-2.5 font-medium">Catatan</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-if="isLoading"><td colspan="6" class="px-4 py-8 text-center text-slate-400">{{ t('common.loading') }}</td></tr>
          <tr v-for="c in filtered" :key="c.code" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="tnum px-4 py-2.5 font-medium text-slate-700 dark:text-slate-200">{{ c.code }}</td>
            <td class="px-4 py-2.5 text-slate-600 dark:text-slate-300">{{ label(c.name) }}</td>
            <td class="px-4 py-2.5"><Badge :tone="kindTone[c.kind] ?? 'default'">{{ c.kind }}</Badge></td>
            <td class="tnum px-4 py-2.5 text-right font-semibold">{{ (c.rate * 100).toFixed(2).replace('.', ',') }}%</td>
            <td class="px-4 py-2.5 text-slate-500 dark:text-slate-400">{{ formatDate(c.effectiveFrom) }}</td>
            <td class="max-w-xs truncate px-4 py-2.5 text-xs text-slate-400" :title="c.note ? label(c.note) : ''">{{ c.note ? label(c.note) : '—' }}</td>
          </tr>
        </tbody>
      </table>
    </Card>
    <p class="text-xs text-slate-400">
      Seluruh perhitungan pajak dilakukan backend (Tax Engine) dengan snapshot tarif pada baris dokumen (ADR-017) — frontend tidak menghitung pajak.
    </p>
  </div>
</template>
