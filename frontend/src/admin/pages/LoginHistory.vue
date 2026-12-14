<script setup lang="ts">
/** Login history — attempts with outcomes (plt_login_history). */
import { computed, ref } from 'vue'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Badge from '@/components/ui/Badge.vue'
import Input from '@/components/ui/Input.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import { formatDate } from '@/utils/format'


interface LoginRow {
  at: string
  email: string
  user: string
  outcome: 'success' | 'bad_password' | 'locked' | 'mfa_failed' | 'unknown_user'
  ip: string
  device: string
}

const rows = ref<LoginRow[]>([
  { at: '2026-12-13T09:58:00Z', email: 'hendra@majujaya.co.id', user: 'Hendra Wibowo', outcome: 'success', ip: '103.10.22.14', device: 'Chrome 141 · macOS' },
  { at: '2026-12-13T09:55:00Z', email: 'hendra@majujaya.co.id', user: 'Hendra Wibowo', outcome: 'mfa_failed', ip: '103.10.22.14', device: 'Chrome 141 · macOS' },
  { at: '2026-12-13T09:52:00Z', email: 'hendra@majujaya.co.id', user: 'Hendra Wibowo', outcome: 'success', ip: '103.10.22.14', device: 'Chrome 141 · macOS' },
  { at: '2026-12-13T09:48:00Z', email: 'seseorang@majujaya.co.id', user: '—', outcome: 'unknown_user', ip: '203.0.113.9', device: 'curl/8.9' },
  { at: '2026-12-13T09:41:00Z', email: 'andi@majujaya.co.id', user: 'Andi Wijaya', outcome: 'bad_password', ip: '36.72.108.4', device: 'Firefox 133 · Windows' },
  { at: '2026-12-13T09:40:00Z', email: 'andi@majujaya.co.id', user: 'Andi Wijaya', outcome: 'success', ip: '36.72.108.4', device: 'Firefox 133 · Windows' },
  { at: '2026-12-13T08:12:00Z', email: 'rudi@majujaya.co.id', user: 'Rudi Hartono', outcome: 'success', ip: '118.136.44.2', device: 'Safari · iPad' },
  { at: '2026-12-12T17:33:00Z', email: 'ratna@majujaya.co.id', user: 'Ratna Sari', outcome: 'locked', ip: '203.0.113.9', device: 'curl/8.9' },
])

const search = ref('')
const filtered = computed(() => rows.value.filter((r) => !search.value || (r.email + r.user + r.ip).toLowerCase().includes(search.value.toLowerCase())))

const outcomeTone: Record<string, 'success' | 'danger' | 'warning' | 'default'> = {
  success: 'success', bad_password: 'danger', locked: 'danger', mfa_failed: 'warning', unknown_user: 'default',
}

const counts = computed(() => ({
  success: rows.value.filter((r) => r.outcome === 'success').length,
  failed: rows.value.filter((r) => r.outcome !== 'success').length,
}))
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="lock" title="Riwayat Login" :count="rows.length" subtitle="Append-only · anti-enumerasi (404 tanpa bocor keberadaan)" />

    <div class="grid grid-cols-3 gap-3">
      <KpiCard label="Berhasil" :value="String(counts.success)" icon="checkCircle" tone="positive" />
      <KpiCard label="Gagal" :value="String(counts.failed)" icon="xCircle" tone="negative" />
      <KpiCard label="Kunci Setelah" value="5 percobaan" icon="lock" hint="Buka hanya via reset terkontrol" />
    </div>

    <div class="max-w-sm"><Input v-model="search" placeholder="Cari email / IP…" /></div>

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">Waktu (WIB)</th>
            <th class="px-4 py-2.5 font-medium">Email</th>
            <th class="px-4 py-2.5 font-medium">Hasil</th>
            <th class="px-4 py-2.5 font-medium">IP</th>
            <th class="px-4 py-2.5 font-medium">Perangkat</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-for="(r, i) in filtered" :key="r.at + i" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="whitespace-nowrap px-4 py-2.5 text-slate-500 dark:text-slate-400">{{ formatDate(r.at, true) }}</td>
            <td class="px-4 py-2.5 text-slate-600 dark:text-slate-300">{{ r.email }}</td>
            <td class="px-4 py-2.5"><Badge :tone="outcomeTone[r.outcome]">{{ r.outcome }}</Badge></td>
            <td class="tnum px-4 py-2.5 font-mono text-xs text-slate-500 dark:text-slate-400">{{ r.ip }}</td>
            <td class="px-4 py-2.5 text-slate-500 dark:text-slate-400">{{ r.device }}</td>
          </tr>
        </tbody>
      </table>
    </Card>
    <p class="text-xs text-slate-400">Rotasi refresh token per pemakaian; pemakaian ulang token lama mencabut seluruh rantai sesi (deteksi replay).</p>
  </div>
</template>
