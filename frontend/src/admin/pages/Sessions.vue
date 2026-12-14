<script setup lang="ts">
/** Active sessions — revocable per session (plt_session). */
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
import { timeAgo } from '@/utils/format'

interface SessionRow {
  id: string
  user: string
  device: string
  ip: string
  lastActive: string
  current: boolean
}

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()

const { data } = useQuery({ queryKey: ['iam', 'sessions'], queryFn: () => api.get<SessionRow[]>('iam/sessions') })
const sessions = computed(() => data.value ?? [])

function revoke(s: SessionRow) {
  if (!auth.can('admin.session.revoke')) {
    toast.error(t('app.notAuthorizedTitle'), 'admin.session.revoke')
    return
  }
  toast.info(`Sesi ${s.user} dicabut (demo)`, 'Rotasi refresh token memaksa logout pada perangkat berikutnya.')
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="timer" title="Sesi Aktif" :count="sessions.length" subtitle="Access token 15 menit · refresh token terikat perangkat, revocable per sesi" />

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">Pengguna</th>
            <th class="px-4 py-2.5 font-medium">Perangkat</th>
            <th class="px-4 py-2.5 font-medium">IP</th>
            <th class="px-4 py-2.5 font-medium">Aktivitas Terakhir</th>
            <th class="px-4 py-2.5 text-right font-medium">Tindakan</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-for="s in sessions" :key="s.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="px-4 py-2.5 font-medium text-slate-700 dark:text-slate-200">
              {{ s.user }}
              <Badge v-if="s.current" tone="success" class="ml-1">sesi ini</Badge>
            </td>
            <td class="px-4 py-2.5 text-slate-500 dark:text-slate-400">{{ s.device }}</td>
            <td class="tnum px-4 py-2.5 font-mono text-xs text-slate-500 dark:text-slate-400">{{ s.ip }}</td>
            <td class="px-4 py-2.5 text-slate-500 dark:text-slate-400">{{ timeAgo(s.lastActive, 'id') }}</td>
            <td class="px-4 py-2.5 text-right">
              <Button v-if="!s.current" variant="ghost" size="sm" class="text-rose-600 dark:text-rose-400" @click="revoke(s)">Cabut</Button>
              <span v-else class="text-xs text-slate-400">—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </Card>
    <p class="text-xs text-slate-400">amr pada token mencatat metode autentikasi; endpoint sensitif (mis. period.reopen_request) dapat mensyaratkan WebAuthn.</p>
  </div>
</template>
