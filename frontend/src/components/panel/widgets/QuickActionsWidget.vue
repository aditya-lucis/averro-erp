<script setup lang="ts">
/** Panel widget: quick "create document" actions, registry-driven + permission-gated. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Icon from '@/components/ui/Icon.vue'
import { docRegistryGet } from '@/modules/registry'
import { useAuthStore } from '@/stores/auth'
import type { L } from '@/types'

const { locale } = useI18n()
const auth = useAuthStore()

interface QuickAction {
  key: string
  label: string
  to: string
  icon: string
}

const ACTIONS = [
  { docKey: 'journal', icon: 'journal' },
  { docKey: 'sales-order', icon: 'briefcase' },
  { docKey: 'po', icon: 'clipboardList' },
  { docKey: 'work-order', icon: 'wrench' },
  { docKey: 'leave-request', icon: 'user' },
] as const

const actions = computed<QuickAction[]>(() => {
  const out: QuickAction[] = []
  for (const a of ACTIONS) {
    try {
      const def = docRegistryGet(a.docKey)
      if (!auth.can(`${def.permissionBase}.create`)) continue
      const label = typeof def.title === 'string' ? def.title : locale.value === 'id' ? (def.title as L).id : (def.title as L).en
      out.push({ key: a.docKey, label, to: `/${def.routePath}/new`, icon: a.icon })
    } catch {
      /* unknown doc key — registry is the source of truth, skip safely */
    }
  }
  return out
})
</script>

<template>
  <div class="grid grid-cols-1 gap-1">
    <RouterLink
      v-for="a in actions" :key="a.key" :to="a.to"
      class="flex items-center gap-2.5 rounded-lg px-2 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-primary-50 hover:text-primary-700 dark:text-slate-300 dark:hover:bg-primary-950 dark:hover:text-primary-300">
      <span class="flex size-7 items-center justify-center rounded-lg bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
        <Icon :name="a.icon" :size="14" />
      </span>
      <span class="truncate">{{ a.label }}</span>
    </RouterLink>
    <p v-if="actions.length === 0" class="px-2 py-4 text-center text-xs text-slate-400">—</p>
  </div>
</template>
