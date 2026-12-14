<script setup lang="ts">
/** HCM dashboard — headcount, payroll, leave load. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import KpiCard from '@/components/ui/KpiCard.vue'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import BarChart from '@/components/charts/BarChart.vue'
import DoughnutChart from '@/components/charts/DoughnutChart.vue'
import { formatIDR } from '@/utils/format'
import { useAuthStore } from '@/stores/auth'

const { t, locale } = useI18n()
const auth = useAuthStore()
void locale

interface HcmDash {
  kpis: { headcount: number; active: number; onLeave: number; payrollMtd: number }
  headcountByDept: { name: string; value: number }[]
}

const { data, isLoading, refetch } = useQuery({
  queryKey: ['dashboard', 'hcm'],
  queryFn: () => api.get<HcmDash>('hcm/dashboard'),
})

const deptNames = computed(() => (data.value?.headcountByDept ?? []).map((r) => r.name))
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">{{ t('nav.hcm') }}</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Payroll PPh 21 TER · BPJS · THR · ESS · {{ auth.company?.name }}</p>
      </div>
      <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Total Karyawan" :value="String(data?.kpis.headcount ?? 0)" icon="users" />
      <KpiCard label="Aktif" :value="String(data?.kpis.active ?? 0)" icon="user" tone="positive" />
      <KpiCard label="Cuti/Izin" :value="String(data?.kpis.onLeave ?? 0)" icon="calendar" tone="warning" />
      <KpiCard label="Payroll Bulan Ini" :value="formatIDR(data?.kpis.payrollMtd ?? 0)" icon="wallet" />
    </div>

    <div class="grid gap-5 xl:grid-cols-3">
      <Card title="Karyawan per Departemen" class="xl:col-span-2">
        <BarChart v-if="data" :labels="deptNames" :datasets="[{ label: 'Karyawan', data: data.headcountByDept.map((d) => d.value) }]" :height="250" />
        <div v-else class="h-60 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
      </Card>
      <Card title="Komposisi Departemen">
        <DoughnutChart v-if="data" :items="data.headcountByDept" :height="250" />
      </Card>
    </div>

    <div class="grid gap-4 md:grid-cols-3">
      <Card title="Kontrol Payroll">
        <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
          <li>• PPh 21 dihitung dengan tarif efektif rata-rata (TER) — backend</li>
          <li>• BPJS: JHT/JP/JKK/JKM/JKN dengan plafon resmi</li>
          <li>• THR dibayar paling lambat H-7 hari raya (UU 13/2003)</li>
          <li>• Posting jurnal payroll hanya oleh hcm.payroll.post</li>
        </ul>
      </Card>
      <Card title="Poin Integrasi">
        <ul class="space-y-2 text-sm text-slate-500 dark:text-slate-400">
          <li>• hcm.payroll_run.posted → FIN (jurnal 521/522/213x)</li>
          <li>• hcm.leave_request.approved → HCM (saldo cuti)</li>
          <li>• hcm.thr.run → FIN (akrual 2133)</li>
          <li>• hcm.employee.resigned → IAM (nonaktifkan akun)</li>
        </ul>
      </Card>
      <Card title="Aksi Cepat">
        <div class="flex flex-col gap-2">
          <RouterLink to="/hcm/payroll-runs/new"><Button variant="outline" size="sm" block>Proses Payroll</Button></RouterLink>
          <RouterLink to="/hcm/leave-requests/new"><Button variant="outline" size="sm" block>Ajukan Cuti (ESS)</Button></RouterLink>
          <RouterLink to="/hcm/employees"><Button variant="outline" size="sm" block>Data Karyawan</Button></RouterLink>
        </div>
      </Card>
    </div>
    <p v-if="isLoading" class="text-xs text-slate-400">{{ t('common.loading') }}</p>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>
  </div>
</template>
