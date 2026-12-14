<script setup lang="ts">
/** Segregation of Duties registry (Stage 2 §8 — 6+ permanent pairs). */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import PageHeader from '@/components/domain/PageHeader.vue'
import Card from '@/components/ui/Card.vue'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import { SOD_PAIRS } from '@/constants/permissions'
import { BUILTIN_ROLES, hasPermission } from '@/constants/permissions'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

const { locale } = useI18n()
const auth = useAuthStore()
const toast = useToastStore()

const canUpdate = computed(() => auth.can('admin.sod.update'))

/** Roles violating each pair (for the conflict scan view). */
function violators(a: string, b: string): string[] {
  return Object.entries(BUILTIN_ROLES)
    .filter(([, def]) => hasPermission(def.permissions, a) && hasPermission(def.permissions, b))
    .map(([code]) => code)
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader icon="scale" title="Segregation of Duties" :count="SOD_PAIRS.length"
      subtitle="Pasangan tugas tidak kompatibel — pelanggaran diblokir keras atau memerlukan verifikator" />

    <Card :pad="false">
      <table class="min-w-full text-sm">
        <thead class="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
          <tr>
            <th class="px-4 py-2.5 font-medium">Tugas A</th>
            <th class="px-4 py-2.5 font-medium">Tugas B</th>
            <th class="px-4 py-2.5 font-medium">Catatan</th>
            <th class="px-4 py-2.5 font-medium">Peran Melanggar</th>
            <th class="px-4 py-2.5 text-right font-medium">Status</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50 dark:divide-slate-800/60">
          <tr v-for="pair in SOD_PAIRS" :key="pair.a + pair.b" class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
            <td class="px-4 py-2.5"><code class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{{ pair.a }}</code></td>
            <td class="px-4 py-2.5"><code class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{{ pair.b }}</code></td>
            <td class="px-4 py-2.5 text-slate-600 dark:text-slate-300">{{ locale === 'id' ? pair.note.id : pair.note.en }}</td>
            <td class="px-4 py-2.5">
              <div class="flex flex-wrap gap-1">
                <Badge v-for="v in violators(pair.a, pair.b)" :key="v" tone="danger">{{ v }}</Badge>
                <span v-if="violators(pair.a, pair.b).length === 0" class="text-xs text-emerald-600 dark:text-emerald-400">nol</span>
              </div>
            </td>
            <td class="px-4 py-2.5 text-right"><Badge tone="success">aktif</Badge></td>
          </tr>
        </tbody>
      </table>
    </Card>

    <Card title="Kebijakan Pengecualian">
      <p class="text-sm text-slate-600 dark:text-slate-300">
        Pengecualian SoD bersifat <b>time-boxed maksimum 90 hari</b> dengan persetujuan terpisah dan tercatat di audit trail; AI tidak pernah menjadi approver (BR-SOD-06).
      </p>
      <div class="mt-3">
        <Button variant="outline" size="sm" :disabled="!canUpdate" @click="toast.warning('Ajukan pengecualian', 'Flow: dua persetujuan + kedaluwarsa otomatis (demo).')">Ajukan Pengecualian</Button>
      </div>
    </Card>
  </div>
</template>
