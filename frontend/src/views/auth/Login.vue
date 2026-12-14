<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const { t } = useI18n()

const email = ref('')
const password = ref('')

const demoAccounts = [
  { email: 'admin@averro.co.id', label: 'Administrator' },
  { email: 'hendra@majujaya.co.id', label: 'CFO — Finance Manager' },
  { email: 'andi@majujaya.co.id', label: 'AP Clerk — Accounting Staff' },
  { email: 'rudi@majujaya.co.id', label: 'Kepala Gudang — Warehouse Ops' },
  { email: 'ratna@majujaya.co.id', label: 'Buyer — Procurement' },
  { email: 'tono@majujaya.co.id', label: 'Sales Rep' },
  { email: 'siti@majujaya.co.id', label: 'HR Manager' },
]

async function login() {
  const ok = await auth.login(email.value, password.value)
  if (ok) {
    router.push(String(route.query.redirect ?? '/'))
  }
}

watch(email, (v) => {
  const acc = demoAccounts.find((a) => a.email === v)
  if (acc) password.value = 'averro123'
})
</script>

<template>
  <div class="grid min-h-screen lg:grid-cols-2">
    <!-- Brand panel -->
    <div class="relative hidden overflow-hidden bg-primary-950 lg:flex lg:flex-col lg:justify-between lg:p-12">
      <div class="absolute inset-0 opacity-[0.07]" style="background-image: radial-gradient(circle at 20% 80%, #cfa84b 0%, transparent 45%), radial-gradient(circle at 80% 20%, #3a61a6 0%, transparent 40%)" aria-hidden="true" />
      <div class="relative flex items-center gap-4">
        <span class="flex h-14 w-14 items-center justify-center rounded-xl bg-white p-1.5">
          <img src="/brand/averro-logo.png" alt="Averro" class="h-full w-full object-contain" />
        </span>
        <div>
          <p class="font-display text-lg font-bold text-white">AVERRO ERP SUITE</p>
          <p class="text-xs text-gold-300">{{ t('app.tagline') }}</p>
        </div>
      </div>
      <div class="relative max-w-md">
        <img src="/brand/averro-poster.jpg" alt="Averro — Where Wisdom Drives Business" class="mb-8 w-full rounded-2xl object-cover shadow-pop ring-1 ring-white/10" style="max-height: 420px" />
        <h1 class="font-display text-3xl font-bold leading-tight text-white">
          Integrated. Intelligent.<br /><span class="text-gold-300">Trusted.</span>
        </h1>
        <p class="mt-4 text-sm leading-relaxed text-slate-400">
          Delapan modul ERP terintegrasi dengan lokalisasi pajak Indonesia, kontrol akuntansi tiga lapis, dan Wisdom Engine AI yang aman.
        </p>
      </div>
      <p class="relative text-[11px] text-slate-500">© 2026 Averro ERP Suite · Internal demo build</p>
    </div>

    <!-- Form panel -->
    <div class="flex items-center justify-center p-6 lg:p-12">
      <div class="w-full max-w-md">
        <div class="mb-8 flex items-center gap-3 lg:hidden">
          <span class="flex h-12 w-12 items-center justify-center rounded-xl bg-white p-1">
            <img src="/brand/averro-logo.png" alt="Averro" class="h-full w-full object-contain" />
          </span>
          <div>
            <p class="font-display text-lg font-bold text-slate-900 dark:text-slate-50">AVERRO ERP SUITE</p>
            <p class="text-xs text-gold-600">{{ t('app.tagline') }}</p>
          </div>
        </div>

        <h2 class="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">{{ t('auth.title') }}</h2>
        <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">{{ t('auth.forgotHint') }}</p>

        <form class="mt-8 space-y-4" @submit.prevent="login">
          <Input v-model="email" type="email" :label="t('auth.email')" autocomplete="username" required placeholder="nama@perusahaan.co.id" />
          <Input v-model="password" type="password" :label="t('auth.password')" autocomplete="current-password" required placeholder="••••••••" :help="t('auth.hintPassword')" />

          <p v-if="auth.loginError" role="alert" class="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
            {{ auth.loginError }}
          </p>
          <p v-if="route.query.expired" class="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
            {{ t('app.sessionExpired') }}
          </p>

          <Button type="submit" variant="primary" size="lg" block :loading="auth.loading">
            {{ auth.loading ? t('auth.loggingIn') : t('auth.login') }}
          </Button>
        </form>

        <!-- Demo accounts -->
        <div class="mt-8 rounded-xl bg-slate-50 p-4 dark:bg-slate-900 dark:ring-1 dark:ring-slate-800">
          <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{{ t('auth.demoAccounts') }}</p>
          <div class="grid gap-1.5 sm:grid-cols-2">
            <button v-for="acc in demoAccounts" :key="acc.email" type="button"
              class="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-1.5 text-left text-xs text-slate-600 ring-1 ring-slate-200 transition hover:ring-primary-400 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
              @click="((email = acc.email), (password = 'averro123'))">
              <span class="truncate font-medium">{{ acc.label }}</span>
              <span class="text-slate-300 dark:text-slate-600">→</span>
            </button>
          </div>
          <p class="mt-3 text-[11px] leading-relaxed text-slate-400">{{ t('app.mockNoticeBody') }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
