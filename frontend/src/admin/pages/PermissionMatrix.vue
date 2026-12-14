<script setup lang="ts">
/** Permission matrix — role × permission catalog grid (admin.permission.read). */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Input from '@/components/ui/Input.vue'
import Badge from '@/components/ui/Badge.vue'
import { BUILTIN_ROLES, hasPermission } from '@/constants/permissions'
import type { L } from '@/types'

interface PermRow {
  code: string
  label: L
  risk: 'low' | 'medium' | 'high'
}

const { locale } = useI18n()

const { data } = useQuery({ queryKey: ['iam', 'permissions'], queryFn: () => api.get<PermRow[]>('iam/permissions') })
const perms = computed(() => data.value ?? [])

const search = ref('')
const roleKeys = computed(() => Object.keys(BUILTIN_ROLES))
const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return perms.value
  return perms.value.filter((p) => p.code.toLowerCase().includes(q) || p.label.id.toLowerCase().includes(q) || p.label.en.toLowerCase().includes(q))
})

const riskTone: Record<string, 'success' | 'warning' | 'danger'> = { low: 'success', medium: 'warning', high: 'danger' }

function granted(roleKey: string, code: string): boolean {
  return hasPermission(BUILTIN_ROLES[roleKey].permissions, code)
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="shield" title="Matriks Peran × Izin" :count="perms.length"
      subtitle="Evaluator dua titik (permission cache + route guard) — penegakan sesungguhnya di backend" />

    <div class="max-w-sm"><Input v-model="search" placeholder="Cari kode / nama izin…" /></div>

    <Card :pad="false">
      <div class="max-h-[620px] overflow-auto">
        <table class="min-w-full text-sm">
          <thead class="sticky top-0 z-10 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950 dark:text-slate-400">
            <tr>
              <th class="sticky left-0 z-20 bg-slate-50 px-4 py-2.5 font-medium dark:bg-slate-950">Izin</th>
              <th class="px-3 py-2.5 font-medium">Risiko</th>
              <th v-for="role in roleKeys" :key="role" class="px-3 py-2.5 text-center font-medium">
                <span class="block max-w-24 truncate" :title="role">{{ role }}</span>
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
            <tr v-for="p in filtered" :key="p.code" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
              <td class="sticky left-0 z-10 bg-white px-4 py-2 dark:bg-slate-900">
                <span class="block font-mono text-xs font-medium text-slate-700 dark:text-slate-200">{{ p.code }}</span>
                <span class="block text-xs text-slate-400">{{ locale === 'id' ? p.label.id : p.label.en }}</span>
              </td>
              <td class="px-3 py-2"><Badge :tone="riskTone[p.risk]">{{ p.risk }}</Badge></td>
              <td v-for="role in roleKeys" :key="role" class="px-3 py-2 text-center">
                <span v-if="granted(role, p.code)" class="inline-block size-4 rounded bg-emerald-500 text-white" title="granted">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" class="size-4"><path d="M5 13l4 4L19 7" /></svg>
                </span>
                <span v-else class="inline-block size-4 rounded bg-slate-100 dark:bg-slate-800" title="—" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
    <p class="text-xs text-slate-400">Peran dengan wildcard ('finance.**') mengimplikasikan seluruh izin prefiks tersebut; implikasi dicatat eksplisit di seed agar tetap teraudit.</p>
  </div>
</template>
