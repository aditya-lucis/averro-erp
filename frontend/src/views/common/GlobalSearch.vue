<script setup lang="ts">
/** Global search page — documents, items and partners across modules. */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import PageHeader from '@/components/domain/PageHeader.vue'
import Input from '@/components/ui/Input.vue'
import Icon from '@/components/ui/Icon.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { debounce } from '@/utils/debounce'
import type { L } from '@/types'

const { locale } = useI18n()

const q = ref('')
const term = ref('')
const onInput = debounce(() => (term.value = q.value), 350)

const { data, isFetching } = useQuery({
  queryKey: computed(() => ['search', term.value]),
  queryFn: () => api.get<{ items: { kind: L; label: string; sub: string; to: string }[] }>('search', { params: { q: term.value } }),
  enabled: computed(() => term.value.trim().length >= 2),
})

const results = computed(() => data.value?.items ?? [])
</script>

<template>
  <div>
    <PageHeader icon="search" title="Pencarian Global" />
    <div class="mx-auto max-w-2xl">
      <Input v-model="q" type="text" placeholder="Cari nomor dokumen, item, pelanggan, pemasok…" @input="onInput" />
      <div class="mt-4 space-y-2">
        <div v-if="isFetching" class="flex justify-center py-8">
          <svg class="size-6 animate-spin text-primary-600" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
          </svg>
        </div>
        <RouterLink v-for="(r, i) in results" :key="i" :to="r.to"
          class="flex items-center gap-3 rounded-xl bg-white p-3.5 shadow-card transition hover:ring-2 hover:ring-primary-300 dark:bg-slate-900 dark:hover:ring-primary-700">
          <span class="flex size-9 items-center justify-center rounded-lg bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
            <Icon name="search" :size="16" />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block truncate text-sm font-medium text-slate-800 dark:text-slate-200">{{ r.label }}</span>
            <span class="block truncate text-xs text-slate-400">{{ r.sub }}</span>
          </span>
          <span class="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            {{ locale === 'id' ? r.kind.id : r.kind.en }}
          </span>
        </RouterLink>
        <EmptyState v-if="!isFetching && results.length === 0" hint="Ketik minimal 2 karakter untuk mencari" />
      </div>
    </div>
  </div>
</template>
