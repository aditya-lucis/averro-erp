<script setup lang="ts">
/** Organizations — tenant → company → branch → warehouse structure (PLT-003). */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import type { Company, Warehouse } from '@/types'

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()

const { data: companies } = useQuery({ queryKey: ['org', 'companies'], queryFn: () => api.get<Company[]>('org/companies') })
const { data: warehouses } = useQuery({ queryKey: ['org', 'warehouses'], queryFn: () => api.get<Warehouse[]>('org/warehouses') })

const expanded = ref<string[]>([])
function toggle(id: string) {
  expanded.value = expanded.value.includes(id) ? expanded.value.filter((x) => x !== id) : [...expanded.value, id]
}

const canCreate = computed(() => auth.can('admin.company.create'))
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="building" title="Struktur Organisasi" subtitle="Tenant → Badan Usaha → Cabang/Gudang (multi-company per tenant)">
      <template #actions>
        <Button variant="primary" size="sm" :disabled="!canCreate" @click="toast.warning('Tambah badan usaha', 'Provisioning via backend; seeding CoA + periode + role (demo).')">
          {{ t('common.create') }}
        </Button>
      </template>
    </PageHeader>

    <div class="grid gap-4 lg:grid-cols-2">
      <Card v-for="c in companies ?? []" :key="c.id" :pad="false">
        <div class="flex items-start justify-between gap-3 border-b border-slate-100 p-4 dark:border-slate-800">
          <div>
            <p class="font-display font-semibold text-slate-900 dark:text-slate-50">
              {{ c.legalForm }} {{ c.name.replace(`${c.legalForm} `, '') }}
              <Badge v-if="c.isDefault" tone="gold">default</Badge>
            </p>
            <p class="mt-0.5 text-xs text-slate-400">NPWP {{ c.npwp }} · {{ c.city }} · buku {{ c.book }}</p>
          </div>
          <Button variant="ghost" size="sm" @click="toggle(c.id)">{{ expanded.includes(c.id) ? 'Tutup' : 'Gudang' }}</Button>
        </div>
        <div class="px-4 py-3">
          <dl class="grid grid-cols-2 gap-3 text-sm">
            <div><dt class="text-xs text-slate-400">Alamat</dt><dd class="mt-0.5 text-slate-600 dark:text-slate-300">{{ c.address }}</dd></div>
            <div><dt class="text-xs text-slate-400">Mata uang fungsional</dt><dd class="mt-0.5 text-slate-600 dark:text-slate-300">{{ c.currency }} (0 desimal)</dd></div>
          </dl>
          <div v-if="expanded.includes(c.id)" class="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
            <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Gudang</p>
            <ul class="space-y-1.5">
              <li v-for="w in (warehouses ?? []).filter((w) => w.companyId === c.id)" :key="w.id"
                class="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800/60">
                <span class="text-slate-700 dark:text-slate-200">{{ w.name }} <span class="text-xs text-slate-400">({{ w.bins }} bin)</span></span>
                <span class="text-xs text-slate-400">{{ w.manager }}</span>
              </li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
    <p class="text-xs text-slate-400">Kepemilikan: struktur milik Organization; operasi stok milik Inventory (resolusi konflik Stage 4 #3).</p>
  </div>
</template>
