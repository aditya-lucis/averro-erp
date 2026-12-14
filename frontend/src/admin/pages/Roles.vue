<script setup lang="ts">
/** Roles — built-in role cards with permission counts and assignment. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import type { L } from '@/types'

interface RoleRow {
  code: string
  label: L
  permissions: string[]
  system: boolean
  userCount: number
}

const { t, locale } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()

const { data } = useQuery({ queryKey: ['iam', 'roles'], queryFn: () => api.get<RoleRow[]>('iam/roles') })
const roles = computed(() => data.value ?? [])

const canUpdate = computed(() => auth.can('admin.role.update'))
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="shield" title="Peran (Roles)" :count="roles.length" subtitle="Default-deny allowlist · peran sistem tidak dapat dihapus" />

    <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <Card v-for="r in roles" :key="r.code">
        <div class="flex items-start justify-between gap-2">
          <div>
            <p class="font-display font-semibold text-slate-900 dark:text-slate-50">{{ locale === 'id' ? r.label.id : r.label.en }}</p>
            <p class="mt-0.5 font-mono text-xs text-slate-400">{{ r.code }}</p>
          </div>
          <Badge :tone="r.system ? 'gold' : 'default'">{{ r.system ? 'sistem' : 'kustom' }}</Badge>
        </div>
        <div class="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <Badge tone="primary">{{ r.permissions.length }} izin</Badge>
          <Badge tone="info">{{ r.userCount }} pengguna</Badge>
        </div>
        <div class="mt-3 flex flex-wrap gap-1">
          <span v-for="p in r.permissions.slice(0, 6)" :key="p"
            class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">{{ p }}</span>
          <span v-if="r.permissions.length > 6" class="text-[10px] text-slate-400">+{{ r.permissions.length - 6 }}</span>
        </div>
        <div class="mt-4 flex gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <RouterLink to="/admin/permissions"><Button variant="outline" size="sm">Matriks Izin</Button></RouterLink>
          <Button variant="ghost" size="sm" :disabled="!canUpdate" @click="toast.warning('Edit peran', 'Perubahan peran menaikkan versi permission & membatalkan cache sesi (demo).')">
            {{ t('common.edit') }}
          </Button>
        </div>
      </Card>
    </div>
  </div>
</template>
