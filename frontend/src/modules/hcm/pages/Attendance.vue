<script setup lang="ts">
/** Attendance — daily presence snapshot with shift classes. */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import DataTable from '@/components/data/DataTable.vue'
import KpiCard from '@/components/ui/KpiCard.vue'
import Input from '@/components/ui/Input.vue'
import Select from '@/components/ui/Select.vue'
import type { ColumnDef } from '@/types'

interface Attendance { id: string; employee: string; date: string; shift: 'PAGI' | 'SIANG' | 'MALAM'; checkIn: string; checkOut: string; lateMin: number; overtimeMin: number; status: 'HADIR' | 'TERLAMBAT' | 'CUTI' | 'ALPA' }

const { t } = useI18n()

const { data, isLoading, refetch } = useQuery({
  queryKey: ['hcm', 'attendance'],
  queryFn: () => api.get<Attendance[]>('hcm/attendance'),
})

const q = ref('')
const status = ref('')
const shift = ref('')

const filtered = computed(() => {
  let out = data.value ?? []
  const needle = q.value.trim().toLowerCase()
  if (needle) out = out.filter((a) => `${a.employee} ${a.date}`.toLowerCase().includes(needle))
  if (status.value) out = out.filter((a) => a.status === status.value)
  if (shift.value) out = out.filter((a) => a.shift === shift.value)
  return out
})

const columns: ColumnDef[] = [
  { key: 'employee', label: { id: 'Karyawan', en: 'Employee' }, type: 'text' },
  { key: 'date', label: { id: 'Tanggal', en: 'Date' }, type: 'date' },
  { key: 'shift', label: { id: 'Shift', en: 'Shift' }, type: 'text' },
  { key: 'checkIn', label: { id: 'Masuk', en: 'Check-in' }, type: 'text' },
  { key: 'checkOut', label: { id: 'Keluar', en: 'Check-out' }, type: 'text' },
  { key: 'lateMin', label: { id: 'Terlambat (mnt)', en: 'Late (min)' }, type: 'number' },
  { key: 'overtimeMin', label: { id: 'Lembur (mnt)', en: 'Overtime (min)' }, type: 'number' },
]

const present = computed(() => (data.value ?? []).filter((a) => a.status === 'HADIR').length)
const late = computed(() => (data.value ?? []).filter((a) => a.status === 'TERLAMBAT').length)
const absent = computed(() => (data.value ?? []).filter((a) => a.status === 'ALPA').length)
const overtime = computed(() => (data.value ?? []).reduce((s, a) => s + a.overtimeMin, 0))
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">Kehadiran</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Rekap harian mesin absensi — lembur menjadi dasar komponen payroll</p>
      </div>
      <Button variant="secondary" size="sm" @click="refetch()">{{ t('common.refresh') }}</Button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard label="Hadir" :value="String(present)" icon="user" tone="positive" />
      <KpiCard label="Terlambat" :value="String(late)" icon="timer" tone="warning" />
      <KpiCard label="Alpa" :value="String(absent)" icon="warning" tone="negative" />
      <KpiCard label="Total Lembur" :value="`${Math.round(overtime / 60)} jam`" icon="gauge" />
    </div>

    <Card>
      <div class="mb-4 grid gap-3 md:grid-cols-3">
        <Input v-model="q" placeholder="Cari karyawan / tanggal…" />
        <Select v-model="status">
          <option value="">Semua status</option>
          <option value="HADIR">Hadir</option>
          <option value="TERLAMBAT">Terlambat</option>
          <option value="CUTI">Cuti</option>
          <option value="ALPA">Alpa</option>
        </Select>
        <Select v-model="shift">
          <option value="">Semua shift</option>
          <option value="PAGI">Pagi</option>
          <option value="SIANG">Siang</option>
          <option value="MALAM">Malam</option>
        </Select>
      </div>
      <DataTable :columns="columns" :rows="filtered as unknown as Record<string, unknown>[]" :loading="isLoading" row-key="id" :page="1" :per-page="filtered.length" :total="filtered.length" dense>
        <template #actions="{ row }">
          <Badge :tone="row.status === 'HADIR' ? 'success' : row.status === 'TERLAMBAT' ? 'warning' : row.status === 'CUTI' ? 'info' : 'danger'">{{ row.status }}</Badge>
        </template>
      </DataTable>
    </Card>
    <p class="text-xs text-slate-400">{{ t('app.mockNoticeBody') }}</p>
  </div>
</template>
