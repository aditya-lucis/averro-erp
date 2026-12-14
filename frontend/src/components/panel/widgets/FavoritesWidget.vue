<script setup lang="ts">
/** Panel widget: pinned favorite menus (from the personalization config). */
import { useI18n } from 'vue-i18n'
import Icon from '@/components/ui/Icon.vue'
import { useNavModel } from '@/navigation/model'

const { t } = useI18n()
const { pinned, labelOf } = useNavModel()
</script>

<template>
  <div class="space-y-1">
    <RouterLink
      v-for="item in pinned" :key="item.key" :to="item.to"
      class="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
      <Icon v-if="item.icon" :name="item.icon" :size="14" class="shrink-0 text-slate-400" />
      <span class="min-w-0 flex-1 truncate">{{ labelOf(item) }}</span>
      <span class="shrink-0 text-[10px] text-slate-400">{{ item.groupLabel }}</span>
    </RouterLink>
    <p v-if="pinned.length === 0" class="px-2 py-4 text-center text-xs text-slate-400">{{ t('p11n.panelNoData') }}</p>
  </div>
</template>
