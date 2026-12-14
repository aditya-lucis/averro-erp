<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import Button from './Button.vue'
import Select from './Select.vue'

const props = withDefaults(
  defineProps<{
    page: number
    perPage: number
    total: number
    perPageOptions?: number[]
  }>(),
  { perPageOptions: () => [10, 20, 50, 100] },
)
const emit = defineEmits<{
  (e: 'update:page', v: number): void
  (e: 'update:perPage', v: number): void
}>()
const { t } = useI18n()

const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.perPage)))
const from = computed(() => (props.total === 0 ? 0 : (props.page - 1) * props.perPage + 1))
const to = computed(() => Math.min(props.total, props.page * props.perPage))
const summary = computed(() => t('common.showing', { from: from.value, to: to.value, total: props.total }))

function go(p: number) {
  emit('update:page', Math.min(Math.max(1, p), totalPages.value))
}
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm dark:border-slate-800">
    <p class="text-slate-500 dark:text-slate-400">{{ summary }}</p>
    <div class="flex items-center gap-2">
      <Select :model-value="String(perPage)" class="w-24"
        :options="perPageOptions.map((o) => ({ value: String(o), label: `${o} / ${t('common.page')}` }))"
        @update:model-value="emit('update:perPage', Number($event))" />
      <span class="text-slate-400">{{ page }} / {{ totalPages }}</span>
      <Button variant="ghost" size="sm" :disabled="page <= 1" @click="go(page - 1)" aria-label="previous page">
        <ChevronLeft :size="16" />
      </Button>
      <Button variant="ghost" size="sm" :disabled="page >= totalPages" @click="go(page + 1)" aria-label="next page">
        <ChevronRight :size="16" />
      </Button>
    </div>
  </div>
</template>
