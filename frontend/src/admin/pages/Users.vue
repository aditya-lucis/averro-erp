<script setup lang="ts">
/** User management — invite, roles, MFA, status (admin.user.*). */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import Modal from '@/components/ui/Modal.vue'
import Select from '@/components/ui/Select.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { BUILTIN_ROLES } from '@/constants/permissions'
import { formatDate } from '@/utils/format'

interface UserRow {
  id: string
  email: string
  name: string
  role: string
  roleLabel: { id: string; en: string }
  title: string
  avatarInitials: string
  lastLoginAt: string
  status: string
  mfa: boolean
}

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()

const { data, refetch } = useQuery({ queryKey: ['iam', 'users'], queryFn: () => api.get<UserRow[]>('iam/users') })
const users = computed(() => data.value ?? [])

const open = ref(false)
const form = ref({ email: '', name: '', role: 'accounting.staff', title: '' })
const roleOptions = computed(() =>
  Object.entries(BUILTIN_ROLES).map(([code, r]) => ({ value: code, label: t('app.language') === 'id' ? r.label.id : r.label.en })))

async function invite() {
  if (!auth.can('admin.user.create')) {
    toast.error(t('app.notAuthorizedTitle'), 'admin.user.create')
    return
  }
  toast.success(`Undangan dikirim ke ${form.value.email} (demo)`, 'Tautan aktivasi + penyiapan MFA wajib untuk peran sensitif (NIST SP 800-63B).')
  open.value = false
  await refetch()
}

function toggleMfa(u: UserRow) {
  if (!auth.can('admin.user.update')) return
  u.mfa = !u.mfa
  toast.info(`MFA ${u.mfa ? 'wajibkan' : 'nonaktifkan'} untuk ${u.name} (demo)`)
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="user" title="Manajemen Pengguna" :count="users.length" subtitle="MFA wajib untuk peran dengan hak finansial sensitif">
      <template #actions>
        <Button variant="primary" size="sm" :disabled="!auth.can('admin.user.create')" @click="open = true">{{ t('common.create') }} Pengguna</Button>
      </template>
    </PageHeader>

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">Nama</th>
            <th class="px-4 py-2.5 font-medium">Email</th>
            <th class="px-4 py-2.5 font-medium">Peran</th>
            <th class="px-4 py-2.5 font-medium">MFA</th>
            <th class="px-4 py-2.5 font-medium">Login Terakhir</th>
            <th class="px-4 py-2.5 text-right font-medium">Tindakan</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-for="u in users" :key="u.id" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="px-4 py-2.5">
              <span class="flex items-center gap-2.5">
                <span class="flex size-8 items-center justify-center rounded-full bg-primary-700 text-xs font-bold text-white">{{ u.avatarInitials }}</span>
                <span>
                  <span class="block font-medium text-slate-700 dark:text-slate-200">{{ u.name }}</span>
                  <span class="block text-xs text-slate-400">{{ u.title }}</span>
                </span>
              </span>
            </td>
            <td class="px-4 py-2.5 text-slate-600 dark:text-slate-300">{{ u.email }}</td>
            <td class="px-4 py-2.5">
              <RouterLink to="/admin/roles" class="rounded-md bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-700 hover:underline dark:bg-primary-950 dark:text-primary-300">
                {{ u.roleLabel.id }}
              </RouterLink>
            </td>
            <td class="px-4 py-2.5">
              <Badge :tone="u.mfa ? 'success' : 'warning'">{{ u.mfa ? 'TOTP/WebAuthn' : 'tidak wajib' }}</Badge>
            </td>
            <td class="px-4 py-2.5 text-slate-500 dark:text-slate-400">{{ formatDate(u.lastLoginAt, true) }}</td>
            <td class="px-4 py-2.5 text-right">
              <Button variant="ghost" size="sm" @click="toggleMfa(u)">{{ u.mfa ? 'Nonaktifkan MFA' : 'Wajibkan MFA' }}</Button>
            </td>
          </tr>
        </tbody>
      </table>
    </Card>

    <Modal :open="open" title="Undang Pengguna" description="Pengguna menerima tautan aktivasi; MFA disetel saat aktivasi." @close="open = false">
      <form class="space-y-4" @submit.prevent="invite">
        <Select v-model="form.role" :options="roleOptions" label="Peran" />
        <input v-model="form.email" type="email" required placeholder="nama@perusahaan.co.id"
          class="w-full rounded-lg border-0 bg-white px-3 py-2 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-primary-600 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700" />
        <input v-model="form.name" required placeholder="Nama lengkap"
          class="w-full rounded-lg border-0 bg-white px-3 py-2 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-primary-600 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700" />
        <input v-model="form.title" placeholder="Jabatan (opsional)"
          class="w-full rounded-lg border-0 bg-white px-3 py-2 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-primary-600 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700" />
        <div class="flex justify-end gap-3">
          <Button variant="secondary" @click="open = false">{{ t('common.cancel') }}</Button>
          <Button type="submit" variant="primary">Kirim Undangan</Button>
        </div>
      </form>
    </Modal>
  </div>
</template>
