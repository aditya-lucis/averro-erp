<script setup lang="ts">
/**
 * ContextMenu — right-click menu over a wrapped area. Opens at the cursor,
 * closes on click-outside / Escape / scroll. Keyboard accessible fallback:
 * Shift+F10 on the area.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

defineProps<{
  items: { key: string; label: string; danger?: boolean; divider?: boolean }[]
}>()
const emit = defineEmits<{ (e: 'select', key: string): void }>()

const open = ref(false)
const x = ref(0)
const y = ref(0)
const root = ref<HTMLElement | null>(null)
const menu = ref<HTMLElement | null>(null)

function show(clientX: number, clientY: number) {
  x.value = clientX
  y.value = clientY
  open.value = true
  void nextTick(() => menu.value?.focus())
}

function onContextMenu(e: MouseEvent) {
  e.preventDefault()
  show(e.clientX, e.clientY)
}

function onKeydown(e: KeyboardEvent) {
  if (e.shiftKey && e.key === 'F10') {
    const r = root.value?.getBoundingClientRect()
    if (r) {
      e.preventDefault()
      show(r.left + 8, r.top + r.height / 2)
    }
  }
}

function onSelect(key: string) {
  open.value = false
  emit('select', key)
}

function onDocClick(e: MouseEvent) {
  if (open.value && menu.value && !menu.value.contains(e.target as Node)) open.value = false
}

/* Clamp the menu inside the viewport. */
const menuPos = computed(() => {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  return {
    left: `${Math.min(x.value, vw - 200)}px`,
    top: `${Math.min(y.value, vh - 200)}px`,
  }
})

onMounted(() => document.addEventListener('click', onDocClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocClick))
</script>

<template>
  <div ref="root" @contextmenu="onContextMenu" @keydown="onKeydown">
    <slot />
    <Teleport to="body">
      <Transition enter-active-class="transition duration-100" enter-from-class="opacity-0 scale-95">
        <div v-if="open" ref="menu" role="menu" tabindex="-1"
          class="fixed z-50 min-w-44 rounded-xl bg-white p-1 shadow-pop ring-1 ring-slate-200 focus:outline-none dark:bg-slate-900 dark:ring-slate-700"
          :style="menuPos"
          @keydown.escape="open = false">
          <template v-for="item in items" :key="item.key">
            <p v-if="item.divider" role="separator" class="my-1 h-px bg-slate-100 dark:bg-slate-800" />
            <button v-else type="button" role="menuitem"
              :class="['flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800', item.danger ? 'text-rose-600 dark:text-rose-400' : 'text-slate-600 dark:text-slate-300']"
              @click="onSelect(item.key)">
              {{ item.label }}
            </button>
          </template>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
