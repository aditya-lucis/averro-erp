<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import { useToastStore } from '@/stores/toast'
import { BUILTIN_ROLES } from '@/constants/permissions'

const auth = useAuthStore()
const { t, locale } = useI18n()
const toast = useToastStore()

const form = reactiveProfile()

function reactiveProfile() {
  const { user } = auth
  return ref({
    name: user?.name ?? '',
    email: user?.email ?? '',
    title: user?.title ?? '',
    phone: '08' + Math.floor(Math.random() * 9_000_000_00 + 1_000_000_00),
    locale: locale.value,
  })
}

const roleInfo = computed(() => {
  const r = BUILTIN_ROLES[auth.user?.role ?? '']
  return r ? (locale.value === 'id' ? r.label.id : r.label.en) : '—'
})

const permissionCount = computed(() => auth.permissions.filter((p) => !p.includes('.*')).length + auth.permissions.filter((p) => p.includes('.*')).length * 0)

function save() {
  // Demo-mode profile — persisted locally only; real profile via PATCH /iam/users/{id}.
  localStorage.setItem('averro.profile', JSON.stringify(form.value))
  toast.success(t('common.saved'), 'Demo: perubahan disimpan lokal (mock mode).')
}
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-5">
    <div class="flex items-center gap-4">
      <span class="flex size-16 items-center justify-center rounded-2xl bg-gold-400 text-xl font-bold text-primary-950">
        {{ auth.user?.avatarInitials }}
      </span>
      <div>
        <h1 class="font-display text-xl font-bold text-slate-900 dark:text-slate-50">{{ auth.user?.name }}</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">{{ auth.user?.title }} · {{ roleInfo }}</p>
      </div>
    </div>

    <Card :title="t('app.profile')">
      <form class="grid gap-4 md:grid-cols-2" @submit.prevent="save">
        <Input v-model="form.name" :label="t('common.name')" disabled />
        <Input v-model="form.email" :label="t('common.email')" disabled />
        <Input v-model="form.title" :label="'Jabatan'" disabled />
        <Input v-model="form.phone" :label="t('common.phone')" />
        <div class="flex justify-end md:col-span-2">
          <Button variant="primary" type="submit">{{ t('common.save') }}</Button>
        </div>
      </form>
    </Card>

    <Card :title="t('nav.security')">
      <dl class="grid grid-cols-2 gap-4 text-sm">
        <div>
          <dt class="text-xs uppercase text-slate-400">Peran</dt>
          <dd class="mt-1 font-medium">{{ roleInfo }}</dd>
        </div>
        <div>
          <dt class="text-xs uppercase text-slate-400">{{ t('app.language') }}</dt>
          <dd class="mt-1 font-medium">{{ locale === 'id' ? 'Bahasa Indonesia' : 'English' }}</dd>
        </div>
        <div>
          <dt class="text-xs uppercase text-slate-400">Badan Usaha Aktif</dt>
          <dd class="mt-1 font-medium">{{ auth.company?.name }}</dd>
        </div>
        <div>
          <dt class="text-xs uppercase text-slate-400">Izin Frontend</dt>
          <dd class="mt-1 font-medium">{{ permissionCount }} pattern</dd>
        </div>
      </dl>
      <p class="mt-4 text-xs text-slate-400">
        {{ $t('app.mockNoticeBody') }}
      </p>
    </Card>
  </div>
</template>
