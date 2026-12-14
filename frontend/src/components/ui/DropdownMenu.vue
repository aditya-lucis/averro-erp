<script setup lang="ts">
/**
 * DropdownMenu — generic action menu (Headless UI Menu) with icons,
 * dividers and danger items. One API replaces the per-module inline menus.
 */
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/vue'
import type { Component } from 'vue'

export interface DropdownItem {
  key: string
  label: string
  icon?: Component
  danger?: boolean
  divider?: boolean
  disabled?: boolean
}

withDefaults(defineProps<{ items: DropdownItem[]; align?: 'left' | 'right'; buttonClass?: string; ariaLabel?: string }>(), { align: 'right' })
const emit = defineEmits<{ (e: 'select', key: string): void }>()
</script>

<template>
  <Menu as="div" class="relative">
    <MenuButton :class="buttonClass ?? 'flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'"
      :aria-label="ariaLabel">
      <slot name="trigger" />
    </MenuButton>
    <MenuItems :class="['absolute z-40 mt-1 w-52 rounded-xl bg-white p-1 shadow-pop ring-1 ring-slate-200 focus:outline-none dark:bg-slate-900 dark:ring-slate-700', align === 'right' ? 'right-0' : 'left-0']">
      <template v-for="item in items" :key="item.key">
        <p v-if="item.divider" role="separator" class="my-1 h-px bg-slate-100 dark:bg-slate-800" />
        <MenuItem v-else v-slot="{ active }" :disabled="item.disabled">
          <button type="button" :disabled="item.disabled"
            :class="['flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-sm transition-colors', item.disabled ? 'cursor-not-allowed text-slate-300 dark:text-slate-600' : active ? 'bg-slate-100 dark:bg-slate-800' : '', item.danger ? 'text-rose-600 dark:text-rose-400' : 'text-slate-600 dark:text-slate-300']"
            @click="emit('select', item.key)">
            <component :is="item.icon" v-if="item.icon" :size="15" class="shrink-0" />
            <span class="min-w-0 flex-1 truncate">{{ item.label }}</span>
          </button>
        </MenuItem>
      </template>
    </MenuItems>
  </Menu>
</template>
