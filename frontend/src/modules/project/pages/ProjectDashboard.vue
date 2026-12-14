<script setup lang="ts">
/** Project dashboard — portfolio health: value, progress, margin. */
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import KpiCard from '@/components/ui/KpiCard.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import ProgressBar from '@/components/ui/ProgressBar.vue'
import { formatIDR } from '@/utils/format'
import { useAuthStore } from '@/stores/auth'

const { t } = useI18n()
const auth = useAuthStore()

interface ProjDash {
  kpis: { activeProjects: number; contractValue: number; avgProgress: number; avgMargin: number }
  projects: { id: string; code: string; name: string; pm: string; contractValue: number; start: string; end: string; progress: number; margin: number; status: string }[]
}

const { data, isLoading, refetch } = useQuery({
  queryKey: ['dashboard', 'project'],
  queryFn: () => api.get<ProjDash>('project/dashboard'),
})
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">{{ t('nav.project') }}</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">WBS · termin penagihan · biaya · timesheet · profitabilitas · {{ auth.company?.name }}</p>
      </div>
      <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Proyek Aktif" :value="String(data?.kpis.activeProjects ?? 0)" icon="building" />
      <KpiCard label="Nilai Kontrak" :value="formatIDR(data?.kpis.contractValue ?? 0)" icon="wallet" />
      <KpiCard label="Progres Rata-rata" :value="`${data?.kpis.avgProgress ?? 0}%`" icon="gauge" tone="warning" />
      <KpiCard label="Margin Rata-rata" :value="`${data?.kpis.avgMargin ?? 0}%`" icon="percent" tone="positive" />
    </div>

    <Card title="Portofolio Proyek">
      <div v-if="data" class="space-y-4">
        <div v-for="p in data.projects" :key="p.id" class="rounded-xl p-4 ring-1 ring-inset ring-slate-200 dark:ring-slate-700">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p class="font-medium text-slate-900 dark:text-slate-100">{{ p.name }}</p>
              <p class="text-xs text-slate-400">{{ p.code }} · PM {{ p.pm }} · {{ p.start }} → {{ p.end }}</p>
            </div>
            <div class="flex items-center gap-2">
              <Badge tone="info">{{ formatIDR(p.contractValue) }}</Badge>
              <Badge tone="primary">Margin {{ p.margin }}%</Badge>
            </div>
          </div>
          <div class="mt-3 flex items-center gap-3">
            <ProgressBar :value="p.progress" />
            <span class="tnum text-sm font-semibold text-slate-600 dark:text-slate-300">{{ p.progress }}%</span>
          </div>
        </div>
      </div>
      <div v-else class="h-40 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
    </Card>

    <div class="grid gap-4 md:grid-cols-3">
      <Card title="Kontrol Proyek">
        <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
          <li>• WBS menjadi dasar anggaran, timesheet, dan penagihan</li>
          <li>• Pendapatan diakui berbasis persentase penyelesaian (POC)</li>
          <li>• Margin dihitung ulang setiap penagihan disetujui</li>
          <li>• Penutupan proyek hanya oleh project.project.close</li>
        </ul>
      </Card>
      <Card title="Aksi Cepat">
        <div class="flex flex-col gap-2">
          <RouterLink to="/project/timesheets/new"><Button variant="outline" size="sm" block>Ajukan Timesheet</Button></RouterLink>
          <RouterLink to="/project/expenses/new"><Button variant="outline" size="sm" block>Catat Biaya</Button></RouterLink>
          <RouterLink to="/project/billings/new"><Button variant="outline" size="sm" block>Buat Penagihan</Button></RouterLink>
        </div>
      </Card>
      <Card title="Poin Integrasi">
        <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
          <li>• prj.billing.approved → FIN (faktur AR + pendapatan POC)</li>
          <li>• prj.timesheet.approved → HCM (biaya tenaga proyek)</li>
          <li>• prj.expense.approved → FIN (AP / kas)</li>
          <li>• prj.project.closed → BI (arsip profitabilitas)</li>
        </ul>
      </Card>
    </div>
    <p v-if="isLoading" class="text-xs text-slate-400">{{ t('common.loading') }}</p>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>
  </div>
</template>
