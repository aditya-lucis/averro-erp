<script setup lang="ts">
/**
 * Tooltip — hover/focus tooltip with placement, delay and dark styling.
 * Accessible: shown on focus too, aria-hidden container (visual aid only).
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    text: string
    placement?: 'top' | 'bottom' | 'left' | 'right'
    delay?: number
  }>(),
  { placement: 'top', delay: 200 },
)

const show = ref(false)
const el = ref<HTMLElement | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined

function open() {
  if (!props.text) return
  timer = setTimeout(() => (show.value = true), props.delay)
}
function close() {
  if (timer) clearTimeout(timer)
  show.value = false
}

const pos: Record<string, string> = {
  top: 'bottom-full left-1/2 -translate-x-1/2 mb-1.5',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-1.5',
  left: 'right-full top-1/2 -translate-y-1/2 mr-1.5',
  right: 'left-full top-1/2 -translate-y-1/2 ml-1.5',
}

onMounted(() => {
  el.value?.addEventListener('focusin', open)
  el.value?.addEventListener('focusout', close)
})
onBeforeUnmount(() => {
  el.value?.removeEventListener('focusin', open)
  el.value?.removeEventListener('focusout', close)
  close()
})
</script>

<template>
  <span ref="el" class="relative inline-flex" @mouseenter="open" @mouseleave="close" @focusout="close">
    <slot />
    <Transition
      enter-active-class="transition duration-100"
      enter-from-class="opacity-0"
      leave-active-class="transition duration-75"
      leave-to-class="opacity-0">
      <span v-if="show" role="tooltip" aria-hidden="true"
        :class="['pointer-events-none absolute z-50 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] font-medium text-white shadow-pop dark:bg-slate-700', pos[placement]]">
        {{ text }}
      </span>
    </Transition>
  </span>
</template>
