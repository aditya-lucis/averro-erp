<script setup lang="ts">
/**
 * Accordion — Disclosure-based collapsible sections with optional default
 * open index and per-item slot.
 */
import { Disclosure, DisclosureButton, DisclosurePanel } from '@headlessui/vue'
import { ChevronDown } from 'lucide-vue-next'

withDefaults(defineProps<{ items: string[]; defaultOpen?: number }>(), { defaultOpen: -1 })
</script>

<template>
  <div class="divide-y divide-slate-100 dark:divide-slate-800">
    <Disclosure v-for="(item, i) in items" :key="item" v-slot="{ open }" :default-open="i === defaultOpen">
      <div class="py-2">
        <DisclosureButton class="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/50">
          <span>{{ item }}</span>
          <ChevronDown :size="15" class="shrink-0 text-slate-400 transition-transform" :class="open ? 'rotate-180' : ''" />
        </DisclosureButton>
        <DisclosurePanel class="px-2 pt-1 text-sm text-slate-500 dark:text-slate-400">
          <slot :name="`item-${i}`" :open="open">
            <slot name="content" :item="item" :index="i" />
          </slot>
        </DisclosurePanel>
      </div>
    </Disclosure>
  </div>
</template>
