<script setup lang="ts">
/**
 * ToastHost — global notification host (toast stack + snackbar band).
 * Renders the toast store: right-bottom stacked toasts and bottom-center
 * snackbars, with pause-on-hover, optional actions and dismissal.
 */
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useToastStore } from '@/stores/toast'
import { X, CheckCircle2, XCircle, Info, AlertTriangle } from 'lucide-vue-next'

const store = useToastStore()
const router = useRouter()

const icons = { success: CheckCircle2, error: XCircle, info: Info, warning: AlertTriangle }
const classes = {
  success: 'bg-emerald-600',
  error: 'bg-rose-600',
  info: 'bg-primary-600',
  warning: 'bg-amber-500',
}

const stacked = computed(() => store.toasts.filter((t) => t.variant === 'toast'))
const snackbars = computed(() => store.toasts.filter((t) => t.variant === 'snackbar'))

function runAction(id: number, action: { label: string; to?: string; onClick?: () => void }) {
  store.dismiss(id)
  if (action.to) void router.push(action.to)
  action.onClick?.()
}
</script>

<template>
  <!-- Toast stack (bottom-right) -->
  <div class="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-80 flex-col gap-2" role="status" aria-live="polite">
    <TransitionGroup enter-active-class="transition duration-200" enter-from-class="opacity-0 translate-y-2">
      <div v-for="toast in stacked" :key="toast.id"
        class="pointer-events-auto flex items-start gap-3 overflow-hidden rounded-xl bg-white p-3 shadow-pop ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"
        @mouseenter="store.pause(toast.id)" @mouseleave="store.resume(toast.id)">
        <span :class="['flex size-7 shrink-0 items-center justify-center rounded-full text-white', classes[toast.kind]]">
          <component :is="icons[toast.kind]" :size="15" />
        </span>
        <div class="min-w-0 flex-1">
          <p class="text-sm font-medium text-slate-900 dark:text-slate-100">{{ toast.title }}</p>
          <p v-if="toast.detail" class="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{{ toast.detail }}</p>
          <button v-if="toast.action" type="button"
            class="mt-1 text-xs font-semibold text-primary-600 hover:underline dark:text-primary-400"
            @click="runAction(toast.id, toast.action!)">
            {{ toast.action.label }} →
          </button>
        </div>
        <button type="button" class="rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
          :aria-label="$t('common.close')" @click="store.dismiss(toast.id)">
          <X :size="14" />
        </button>
      </div>
    </TransitionGroup>
  </div>

  <!-- Snackbar band (bottom-center, compact) -->
  <div class="pointer-events-none fixed bottom-4 left-1/2 z-[60] flex w-full max-w-md -translate-x-1/2 flex-col gap-2 px-4" role="status" aria-live="polite">
    <TransitionGroup enter-active-class="transition duration-200" enter-from-class="opacity-0 translate-y-2">
      <div v-for="toast in snackbars" :key="toast.id"
        class="pointer-events-auto flex items-center gap-3 rounded-full bg-slate-900/95 px-4 py-2.5 text-sm text-white shadow-pop dark:bg-slate-800/95 dark:ring-1 dark:ring-slate-700"
        @mouseenter="store.pause(toast.id)" @mouseleave="store.resume(toast.id)">
        <span :class="['flex size-1.5 shrink-0 rounded-full', toast.kind === 'error' ? 'bg-rose-400' : toast.kind === 'warning' ? 'bg-amber-400' : toast.kind === 'success' ? 'bg-emerald-400' : 'bg-primary-400']" />
        <p class="min-w-0 flex-1 truncate font-medium">{{ toast.title }}</p>
        <button v-if="toast.action" type="button" class="shrink-0 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold hover:bg-white/20"
          @click="runAction(toast.id, toast.action!)">
          {{ toast.action.label }}
        </button>
        <button type="button" class="shrink-0 rounded-full p-1 text-slate-400 hover:text-white"
          :aria-label="$t('common.close')" @click="store.dismiss(toast.id)">
          <X :size="13" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>
