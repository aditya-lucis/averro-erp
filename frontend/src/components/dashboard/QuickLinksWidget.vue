<script setup lang="ts">
/** Quick links widget — permission-filtered module shortcuts (registry-driven). */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Icon from '@/components/ui/Icon.vue'
import { navGroups } from '@/modules/registry'
import { useAuthStore } from '@/stores/auth'
import type { L } from '@/types'

const { t, te, locale } = useI18n()
const auth = useAuthStore()

/** The eight business modules (not home/wisdom/admin chrome groups). */
const MODULE_KEYS = new Set(['finance', 'procurement', 'inventory', 'sales', 'production', 'hcm', 'project', 'bi'])

const modules = computed(() =>
  navGroups
    .filter((g) => MODULE_KEYS.has(g.key) && auth.can(g.permission))
    .map((g) => ({
      key: g.key,
      label: typeof g.label === 'string' ? (te(g.label) ? t(g.label) : g.label) : locale.value === 'id' ? (g.label as L).id : (g.label as L).en,
      to: g.to,
      icon: g.icon,
    })),
)
</script>

<template>
  <div class="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
    <RouterLink
      v-for="m in modules" :key="m.key" :to="m.to"
      class="flex flex-col items-center gap-2 rounded-xl border border-slate-100 p-3 text-center transition hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-raised dark:border-slate-800 dark:hover:border-primary-700">
      <span class="flex size-9 items-center justify-center rounded-xl bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
        <Icon :name="m.icon" :size="18" />
      </span>
      <span class="truncate text-[11px] font-medium text-slate-600 dark:text-slate-300">{{ m.label }}</span>
    </RouterLink>
  </div>
</template>
