<script setup lang="ts">
/** Chart of Accounts — SAK EP template tree with postable leaves. */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/api'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Input from '@/components/ui/Input.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import { ChevronDown, ChevronRight } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import type { Account } from '@/types'

const { t, locale } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()

const { data, isLoading } = useQuery({
  queryKey: ['finance', 'accounts'],
  queryFn: () => api.get<Account[]>('finance/accounts'),
})

const search = ref('')
const expanded = ref<string[]>(['1', '11', '111', '2', '21', '4', '5'])

interface TreeNode extends Account {
  children: TreeNode[]
  depth: number
}

const tree = computed<TreeNode[]>(() => {
  const all = data.value ?? []
  const byCode = new Map<string, TreeNode>()
  for (const a of all) byCode.set(a.code, { ...a, children: [], depth: 0 })
  const roots: TreeNode[] = []
  for (const node of byCode.values()) {
    if (node.parent && byCode.has(node.parent)) {
      byCode.get(node.parent)!.children.push(node)
    } else roots.push(node)
  }
  const walk = (nodes: TreeNode[], depth: number): TreeNode[] =>
    nodes.map((n) => {
      n.depth = depth
      n.children = walk(n.children, depth + 1).sort((a, b) => a.code.localeCompare(b.code))
      return n
    })
  walk(roots, 0)
  return roots.sort((a, b) => a.code.localeCompare(b.code))
})

function filterTree(nodes: TreeNode[], q: string): TreeNode[] {
  if (!q) return nodes
  const out: TreeNode[] = []
  for (const n of nodes) {
    const name = locale.value === 'id' ? n.name.id : n.name.en
    const hit = n.code.includes(q) || name.toLowerCase().includes(q)
    const kids = filterTree(n.children, q)
    if (hit || kids.length) out.push({ ...n, children: kids })
  }
  return out
}

const visibleTree = computed(() => filterTree(tree.value, search.value.trim().toLowerCase()))

function toggle(code: string) {
  expanded.value = expanded.value.includes(code) ? expanded.value.filter((c) => c !== code) : [...expanded.value, code]
}

const rows = computed<TreeNode[]>(() => {
  const out: TreeNode[] = []
  const walk = (nodes: TreeNode[]) => {
    for (const n of nodes) {
      out.push(n)
      if (expanded.value.includes(n.code)) walk(n.children)
    }
  }
  walk(visibleTree.value)
  return out
})

const typeTone: Record<string, 'primary' | 'danger' | 'gold' | 'success' | 'info'> = {
  Aset: 'primary', Liabilitas: 'danger', Ekuitas: 'gold', Pendapatan: 'success', Beban: 'info',
}

function expandAll() {
  expanded.value = (data.value ?? []).map((a) => a.code)
}
function collapseAll() {
  expanded.value = []
}

function exportCoa() {
  toast.info('Ekspor CoA', 'CSV digenerate klien dari data buka (demo).')
  const csv = (data.value ?? []).map((a) => `${a.code};${a.name.id};${a.type};${a.isPostable ? 'postable' : 'header'}`).join('\n')
  const blob = new Blob(['\ufeffKode;Nama;Tipe;Postable\n' + csv], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'averro-coa-sak-ep.csv'
  a.click()
}
</script>

<template>
  <div>
    <PageHeader icon="listChecks" :title="$t('nav.gl') + ' — Bagan Akun'" :count="(data ?? []).length"
      subtitle="Template SAK EP per badan usaha (FR-FIN-001 [DITETAPKAN])">
      <template #actions>
        <Button variant="secondary" size="sm" @click="expandAll">Buka Semua</Button>
        <Button variant="secondary" size="sm" @click="collapseAll">Tutup</Button>
        <Button variant="secondary" size="sm" @click="exportCoa">CSV</Button>
        <Button v-if="auth.can('finance.coa.update')" variant="primary" size="sm" @click="toast.warning('Tambah akun', 'Perubahan CoA memerlukan persetujuan workflow (mock demo).')">
          {{ t('common.create') }}
        </Button>
      </template>
    </PageHeader>

    <div class="mb-3 flex gap-2">
      <div class="max-w-sm flex-1">
        <Input v-model="search" placeholder="Cari kode / nama akun…" />
      </div>
      <p v-if="isLoading" class="self-center text-sm text-slate-400">{{ t('common.loading') }}</p>
    </div>

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">Kode</th>
            <th class="px-4 py-2.5 font-medium">Nama Akun</th>
            <th class="px-4 py-2.5 font-medium">Tipe</th>
            <th class="px-4 py-2.5 font-medium">Saldo Normal</th>
            <th class="px-4 py-2.5 text-right font-medium">Postable</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-for="node in rows" :key="node.code" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="px-4 py-2">
              <span class="flex items-center gap-1.5">
                <button v-if="node.children.length" type="button" class="rounded p-0.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700" @click="toggle(node.code)" :aria-expanded="expanded.includes(node.code)">
                  <ChevronDown v-if="expanded.includes(node.code)" :size="13" />
                  <ChevronRight v-else :size="13" />
                </button>
                <span v-else class="w-[21px]" aria-hidden="true" />
                <span class="tnum font-medium text-slate-700 dark:text-slate-200">{{ node.code }}</span>
              </span>
            </td>
            <td :class="['px-4 py-2', node.children.length ? 'font-semibold text-slate-800 dark:text-slate-100' : 'text-slate-600 dark:text-slate-300']"
              :style="{ paddingLeft: `${16 + node.depth * 16}px` }">
              {{ locale === 'id' ? node.name.id : node.name.en }}
            </td>
            <td class="px-4 py-2"><Badge :tone="typeTone[node.type]">{{ node.type }}</Badge></td>
            <td class="px-4 py-2 text-slate-500 dark:text-slate-400">{{ node.normal === 'debit' ? 'Debit' : 'Kredit' }}</td>
            <td class="px-4 py-2 text-right">
              <Badge :tone="node.isPostable ? 'success' : 'default'">{{ node.isPostable ? t('common.yes_small') : t('common.no_small') }}</Badge>
            </td>
          </tr>
        </tbody>
      </table>
    </Card>
  </div>
</template>
