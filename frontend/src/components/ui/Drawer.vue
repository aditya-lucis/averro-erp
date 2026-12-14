<script setup lang="ts">
/**
 * Drawer — side panel overlay (left/right), slide animation, focus trap
 * and ESC handling via Headless UI Dialog. Title, description, footer slot.
 */
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/vue'
import { X } from 'lucide-vue-next'

withDefaults(
  defineProps<{
    open: boolean
    title?: string
    description?: string
    side?: 'left' | 'right'
    size?: 'sm' | 'md' | 'lg'
  }>(),
  { side: 'right', size: 'md' },
)
const emit = defineEmits<{ (e: 'close'): void }>()
const width = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }
</script>

<template>
  <Dialog :open="open" @close="emit('close')">
    <div class="fixed inset-0 bg-primary-950/40 backdrop-blur-[1px] transition-opacity" aria-hidden="true" />
    <div class="fixed inset-0 overflow-hidden">
      <div class="absolute inset-0">
        <DialogPanel
          :class="['absolute top-0 flex h-full w-full flex-col bg-white shadow-pop dark:bg-slate-900 animate-slide-in-right', width[size], side === 'left' ? 'left-0' : 'right-0']">
          <div class="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <div>
              <DialogTitle v-if="title" class="font-display text-base font-semibold text-slate-900 dark:text-slate-100">{{ title }}</DialogTitle>
              <p v-if="description" class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{{ description }}</p>
            </div>
            <button type="button" class="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800" @click="emit('close')">
              <X :size="16" />
              <span class="sr-only">Close</span>
            </button>
          </div>
          <div class="flex-1 overflow-y-auto p-5">
            <slot />
          </div>
          <div v-if="$slots.footer" class="border-t border-slate-100 px-5 py-3 dark:border-slate-800">
            <slot name="footer" />
          </div>
        </DialogPanel>
      </div>
    </div>
  </Dialog>
</template>
