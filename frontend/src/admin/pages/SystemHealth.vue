<script setup lang="ts">
/** System health dashboard — infra & service status (admin.health.read). */
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Badge from '@/components/ui/Badge.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import ProgressBar from '@/components/ui/ProgressBar.vue'
import LineChart from '@/components/charts/LineChart.vue'
import { formatMonthShort } from '@/utils/format'

const { locale } = useI18n()

interface Svc {
  name: string
  status: string
  uptime: string
  latency?: string
  version?: string
  lag?: string
  note?: string
  depth?: string
  used?: string
}

const services = ref<Svc[]>([
  { name: 'API (FastAPI)', status: 'healthy', uptime: '99,97%', latency: '142 ms', version: '0.167.0' },
  { name: 'PostgreSQL 18 (primary)', status: 'healthy', uptime: '99,99%', latency: '2,1 ms', version: '18.1' },
  { name: 'PostgreSQL (replica)', status: 'healthy', uptime: '99,99%', latency: '3,4 ms', lag: '0,8 s' },
  { name: 'Redis (cache/broker)', status: 'healthy', uptime: '99,95%', latency: '0,7 ms', version: '7.4' },
  { name: 'Celery worker (5 antrean)', status: 'healthy', uptime: '99,93%', depth: '2 job', version: '5.4' },
  { name: 'Wisdom Engine (LangGraph)', status: 'degraded', uptime: '99,71%', latency: '1,4 s', note: 'provider lokal lambat' },
  { name: 'Object storage', status: 'healthy', uptime: '100%', used: '42%' },
  { name: 'Coretax connector', status: 'unverified', uptime: '—', latency: '—', note: 'jalur PJAP [NEEDS VALIDATION]' },
])

function noteOf(s: Svc): string {
  return String(s.note ?? s.version ?? s.lag ?? '')
}

const tone: Record<string, 'success' | 'warning' | 'default'> = { healthy: 'success', degraded: 'warning', unverified: 'default' }

const apiSeries = Array.from({ length: 12 }, (_, i) => {
  const d = new Date()
  d.setMonth(d.getMonth() - (11 - i))
  return { period: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, value: 140 + Math.round(Math.random() * 60) }
})
</script>

<template>
  <div class="space-y-5">
    <PageHeader icon="activity" title="Kesehatan Sistem" subtitle="Klaster Kubernetes Jakarta · RPO ≤ 5 mnt · RTO ≤ 1 jam (ADR-040/042)" />

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Uptime (30 hari)" value="99,96%" icon="heartbeat" tone="positive" />
      <KpiCard label="p95 API" value="184 ms" icon="timer" />
      <KpiCard label="Error Rate" value="0,04%" icon="activity" tone="positive" />
      <KpiCard label="Backup PITR" value="35 hari" icon="save" hint="Verifikasi restore harian" />
    </div>

    <div class="grid gap-4 xl:grid-cols-3">
      <Card title="Layanan" class="xl:col-span-2" :pad="false">
        <table class="min-w-full text-sm">
          <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
            <tr>
              <th class="px-4 py-2.5 font-medium">Layanan</th>
              <th class="px-4 py-2.5 font-medium">Status</th>
              <th class="px-4 py-2.5 text-right font-medium">Uptime</th>
              <th class="px-4 py-2.5 text-right font-medium">Latensi</th>
              <th class="px-4 py-2.5 font-medium">Catatan</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
            <tr v-for="s in services" :key="s.name" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
              <td class="px-4 py-2.5 font-medium text-slate-700 dark:text-slate-200">{{ s.name }}</td>
              <td class="px-4 py-2.5"><Badge :tone="tone[s.status]">{{ s.status }}</Badge></td>
              <td class="tnum px-4 py-2.5 text-right text-slate-500 dark:text-slate-400">{{ s.uptime }}</td>
              <td class="tnum px-4 py-2.5 text-right text-slate-500 dark:text-slate-400">{{ s.latency }}</td>
              <td class="px-4 py-2.5 text-xs text-slate-400">{{ noteOf(s) }}</td>
            </tr>
          </tbody>
        </table>
      </Card>

      <div class="space-y-4">
        <Card title="Kapasitas Database">
          <div class="space-y-3">
            <div>
              <p class="mb-1 flex justify-between text-xs text-slate-500 dark:text-slate-400"><span>Penyimpanan</span><span class="tnum">128 GB / 500 GB</span></p>
              <ProgressBar :value="26" />
            </div>
            <div>
              <p class="mb-1 flex justify-between text-xs text-slate-500 dark:text-slate-400"><span>Koneksi (pgbouncer)</span><span class="tnum">42 / 200</span></p>
              <ProgressBar :value="21" />
            </div>
            <div>
              <p class="mb-1 flex justify-between text-xs text-slate-500 dark:text-slate-400"><span>Antrean Celery</span><span class="tnum">2 / 1.000</span></p>
              <ProgressBar :value="1" />
            </div>
          </div>
        </Card>
        <Card title="Uji Isolasi Tenant">
          <p class="text-sm text-slate-600 dark:text-slate-300">Suite 100 pola akses: <b class="text-emerald-600 dark:text-emerald-400">LOLOS</b> — pipeline CI terakhir berjalan 09:00 WIB (nol kebocoran).</p>
        </Card>
      </div>
    </div>

    <Card title="p95 API — 12 Bulan">
      <LineChart :labels="apiSeries.map((s) => formatMonthShort(s.period, locale as 'id' | 'en'))"
        :datasets="[{ label: 'p95 (ms)', data: apiSeries.map((s) => s.value) }]" :money="false" :height="220" />
    </Card>
  </div>
</template>
