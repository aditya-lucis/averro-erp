<script setup lang="ts">
/** Employee master — org structure snapshot, contracts, payroll class. */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import { useResource } from '@/composables/useResource'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import Select from '@/components/ui/Select.vue'
import Modal from '@/components/ui/Modal.vue'
import Badge from '@/components/ui/Badge.vue'
import DataTable from '@/components/data/DataTable.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import { formatIDR } from '@/utils/format'
import type { ColumnDef, Employee } from '@/types'

const { t } = useI18n()

const { data: employees, isLoading, refetch } = useQuery({
  queryKey: ['master', 'employees'],
  queryFn: () => api.get<Employee[]>('hcm/employees'),
})
const { data: departments } = useResource<{ id: string; name: { id: string; en: string } }[]>(['master', 'departments'], 'org/departments')

const q = ref('')
const dept = ref('')
const statusFilter = ref('')

const depts = computed(() => (departments.value ?? []).map((d) => ({ value: d.id, label: d.name.id })))

const filtered = computed(() => {
  let out = employees.value ?? []
  const needle = q.value.trim().toLowerCase()
  if (needle) out = out.filter((e) => `${e.name} ${e.nik} ${e.position}`.toLowerCase().includes(needle))
  if (dept.value) out = out.filter((e) => e.department === dept.value)
  if (statusFilter.value) out = out.filter((e) => e.status === statusFilter.value)
  return out
})

const columns: ColumnDef[] = [
  { key: 'nik', label: { id: 'NIK', en: 'NIK' }, type: 'text', width: '130px' },
  { key: 'name', label: { id: 'Nama', en: 'Name' }, type: 'text' },
  { key: 'position', label: { id: 'Jabatan', en: 'Position' }, type: 'text' },
  { key: 'department', label: { id: 'Dept.', en: 'Dept.' }, type: 'text' },
  { key: 'employment', label: { id: 'Status', en: 'Status' }, type: 'text' },
  { key: 'baseSalary', label: { id: 'Gaji Pokok', en: 'Base Salary' }, type: 'money' },
  { key: 'pph21Category', label: { id: 'Kategori PPh 21', en: 'PPh 21 Cat.' }, type: 'text', align: 'center' },
]

const selected = ref<Employee | null>(null)
function open(row: Record<string, unknown>) {
  selected.value = row as unknown as Employee
}

const deptName = (id: string) => (departments.value ?? []).find((d) => d.id === id)?.name.id ?? id

const totalPayroll = computed(() => (employees.value ?? []).reduce((s, e) => s + e.baseSalary, 0))
const pkwt = computed(() => (employees.value ?? []).filter((e) => e.employment === 'PKWT').length)
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">Karyawan</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Data induk karyawan — PKWTT/PKWT, kategori PPh 21, BPJS</p>
      </div>
      <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Karyawan" :value="String(employees?.length ?? 0)" icon="users" />
      <KpiCard label="Gaji Pokok Total" :value="formatIDR(totalPayroll)" icon="wallet" />
      <KpiCard label="PKWT" :value="String(pkwt)" icon="timer" tone="warning" />
      <KpiCard label="Terkontrak BPJS" :value="String((employees ?? []).filter((e) => e.bpjs).length)" icon="shield" tone="positive" />
    </div>

    <Card>
      <div class="mb-4 grid gap-3 md:grid-cols-3">
        <Input v-model="q" placeholder="Cari nama / NIK / jabatan…" />
        <Select v-model="dept">
          <option value="">Semua departemen</option>
          <option v-for="d in depts" :key="d.value" :value="d.value">{{ d.label }}</option>
        </Select>
        <Select v-model="statusFilter">
          <option value="">Semua status</option>
          <option value="active">Aktif</option>
          <option value="on_leave">Cuti</option>
        </Select>
      </div>
      <DataTable :columns="columns" :rows="filtered as unknown as Record<string, unknown>[]" :loading="isLoading" row-key="id" :page="1" :per-page="filtered.length" :total="filtered.length" @row-click="open">
        <template #actions="{ row }">
          <Badge :tone="row.status === 'active' ? 'success' : row.status === 'on_leave' ? 'warning' : 'default'">
            {{ row.status === 'active' ? 'Aktif' : row.status === 'on_leave' ? 'Cuti' : row.status }}
          </Badge>
          <Button variant="ghost" size="sm" @click.stop="open(row)">Detail</Button>
        </template>
      </DataTable>
    </Card>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>

    <Modal :open="Boolean(selected)" @close="selected = null" :title="selected?.name ?? ''" size="lg">
      <div v-if="selected" class="space-y-4">
        <div class="flex flex-wrap gap-2">
          <Badge tone="primary">{{ selected.position }}</Badge>
          <Badge tone="info">{{ deptName(selected.department) }}</Badge>
          <Badge :tone="selected.employment === 'PKWTT' ? 'success' : 'warning'">{{ selected.employment }}</Badge>
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <div><p class="text-xs text-slate-400">NIK</p><p class="font-medium tnum">{{ selected.nik }}</p></div>
          <div><p class="text-xs text-slate-400">Email</p><p class="font-medium">{{ selected.email }}</p></div>
          <div><p class="text-xs text-slate-400">Atasan</p><p class="font-medium">{{ selected.manager }}</p></div>
          <div><p class="text-xs text-slate-400">Bergabung</p><p class="font-medium">{{ selected.joinDate }}</p></div>
          <div><p class="text-xs text-slate-400">Gaji Pokok</p><p class="font-medium tnum">{{ formatIDR(selected.baseSalary) }}</p></div>
          <div><p class="text-xs text-slate-400">Kategori PPh 21</p><p class="font-medium">{{ selected.pph21Category }}</p></div>
        </div>
        <div class="flex flex-wrap gap-2">
          <RouterLink to="/hcm/payroll-runs/new"><Button variant="primary" size="sm">Proses Payroll</Button></RouterLink>
          <RouterLink to="/hcm/bpjs"><Button variant="outline" size="sm">Konfigurasi BPJS</Button></RouterLink>
        </div>
      </div>
    </Modal>
  </div>
</template>
