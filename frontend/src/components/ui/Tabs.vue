<script setup lang="ts">
import { TabGroup, TabList, Tab, TabPanels, TabPanel } from '@headlessui/vue'

defineProps<{
  tabs: { key: string; label: string; icon?: string; badge?: number | string }[]
}>()
const emit = defineEmits<{ (e: 'change', key: string): void }>()
</script>

<template>
  <TabGroup as="div" class="w-full" @change="(i: number) => emit('change', tabs[i]?.key ?? '')">
    <TabList class="flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800">
      <Tab v-for="tab in tabs" :key="tab.key" v-slot="{ selected }" as="template">
        <button type="button"
          :class="[
            'flex items-center gap-2 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors',
            selected
              ? 'border-primary-600 text-primary-700 dark:border-primary-400 dark:text-primary-300'
              : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200',
          ]">
          {{ tab.label }}
          <span v-if="tab.badge !== undefined"
            class="rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {{ tab.badge }}
          </span>
        </button>
      </Tab>
    </TabList>
    <TabPanels>
      <TabPanel v-for="tab in tabs" :key="tab.key" class="pt-4">
        <slot :name="tab.key" :tab="tab" />
      </TabPanel>
    </TabPanels>
  </TabGroup>
</template>
