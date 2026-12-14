<script setup lang="ts">
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/vue'
import { X } from 'lucide-vue-next'

withDefaults(
  defineProps<{
    open: boolean
    title?: string
    description?: string
    size?: 'sm' | 'md' | 'lg' | 'xl'
  }>(),
  { size: 'md' },
)
const emit = defineEmits<{ (e: 'close'): void }>()

const width = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }
</script>

<template>
  <Dialog :open="open" @close="emit('close')">
    <div class="fixed inset-0 bg-primary-950/50 backdrop-blur-[2px] transition-opacity" aria-hidden="true" />
    <div class="fixed inset-0 overflow-y-auto">
      <div class="flex min-h-full items-center justify-center p-4">
        <DialogPanel
          :class="['w-full rounded-2xl bg-white p-6 shadow-pop dark:bg-slate-900 animate-slide-up', width[size]]">
          <div class="mb-4 flex items-start justify-between gap-4">
            <div>
              <DialogTitle v-if="title" class="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                {{ title }}
              </DialogTitle>
              <p v-if="description" class="mt-1 text-sm text-slate-500 dark:text-slate-400">{{ description }}</p>
            </div>
            <button type="button"
              class="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
              @click="emit('close')">
              <X :size="18" />
              <span class="sr-only">Close</span>
            </button>
          </div>
          <slot />
        </DialogPanel>
      </div>
    </div>
  </Dialog>
</template>
