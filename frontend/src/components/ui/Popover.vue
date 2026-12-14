<script setup lang="ts">
/** Popover — Headless UI wrapper for custom anchored panels. */
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/vue'

withDefaults(defineProps<{ align?: 'left' | 'right'; panelClass?: string }>(), { align: 'right' })
</script>

<template>
  <Popover class="relative">
    <PopoverButton as="template">
      <slot name="trigger" />
    </PopoverButton>
    <PopoverPanel :class="['absolute z-40 mt-1 rounded-xl bg-white shadow-pop ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700', align === 'right' ? 'right-0' : 'left-0', panelClass]">
      <slot />
    </PopoverPanel>
  </Popover>
</template>
