<script setup lang="ts">
/**
 * ResetSection — reset preferences (all / navigation / dashboard) with an
 * explicit destructive confirmation, plus full-preference export/import.
 * Import runs through normalizeConfig so a corrupt or outdated file can
 * never break the application.
 */
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Download, RotateCcw, Upload } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import { usePersonalizationStore } from '@/personalization/store'
import { normalizeConfig } from '@/personalization/schema'
import type { ConfigPatch } from '@/personalization/store'
import { notify } from '@/services/notify'
import { useConfirm } from '@/composables/useConfirm'

const { t } = useI18n()
const prefs = usePersonalizationStore()
const confirm = useConfirm()

async function resetAll() {
  const { ok } = await confirm.ask({
    title: t('p11n.resetAll'),
    body: t('p11n.resetAllBody'),
    danger: true,
    confirmLabel: t('p11n.resetAll'),
  })
  if (!ok) return
  await prefs.resetAll()
  notify.success(t('p11n.prefsReset'))
}

async function resetNav() {
  prefs.resetNavCustomization()
  notify.success(t('p11n.prefsReset'))
}

async function resetDashboard() {
  for (const v of prefs.config.dashboard.views) prefs.resetDashboardView(v.id)
  notify.success(t('p11n.prefsReset'))
}

/* ── Export / import the whole preference bundle ────────────────────── */
function exportPrefs() {
  const blob = new Blob([JSON.stringify(prefs.config, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'averro-preferences.json'
  a.click()
  URL.revokeObjectURL(url)
}

const fileInput = ref<HTMLInputElement | null>(null)

function onImportFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) importPrefs(file)
  input.value = ''
}

function importPrefs(file: File) {
  void file.text().then((text) => {
    try {
      // normalizeConfig never throws: per-leaf fallbacks keep the app safe.
      const parsed = normalizeConfig(JSON.parse(text))
      prefs.patch(parsed as unknown as ConfigPatch)
      notify.success(t('p11n.prefsImported'))
    } catch {
      notify.error(t('p11n.prefsInvalid'))
    }
  })
}
</script>

<template>
  <Card :title="t('p11n.catReset')">
    <div class="flex flex-wrap items-center gap-2">
      <Button variant="outline" size="sm" @click="exportPrefs"><Download :size="13" /> {{ t('p11n.exportPrefs') }}</Button>
      <Button variant="outline" size="sm" @click="fileInput?.click()"><Upload :size="13" /> {{ t('p11n.importPrefs') }}</Button>
      <input
        ref="fileInput"
        type="file"
        accept="application/json,.json"
        class="hidden"
        @change="onImportFile" />
    </div>

    <div class="mt-5 space-y-3 rounded-xl border border-rose-200 p-4 dark:border-rose-900">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p class="text-sm font-medium text-slate-700 dark:text-slate-200">{{ t('p11n.resetNav') }}</p>
          <p class="text-xs text-slate-400">{{ t('p11n.navReset') }}</p>
        </div>
        <Button variant="outline" size="sm" @click="resetNav"><RotateCcw :size="13" /> {{ t('p11n.resetNav') }}</Button>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-3 border-t border-rose-100 pt-3 dark:border-rose-900/60">
        <div>
          <p class="text-sm font-medium text-slate-700 dark:text-slate-200">{{ t('p11n.resetDashboard') }}</p>
          <p class="text-xs text-slate-400">{{ t('p11n.dashboardReset') }}</p>
        </div>
        <Button variant="outline" size="sm" @click="resetDashboard"><RotateCcw :size="13" /> {{ t('p11n.resetDashboard') }}</Button>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-3 border-t border-rose-100 pt-3 dark:border-rose-900/60">
        <div>
          <p class="text-sm font-medium text-slate-700 dark:text-slate-200">{{ t('p11n.resetAll') }}</p>
          <p class="text-xs text-slate-400">{{ t('p11n.resetAllBody') }}</p>
        </div>
        <Button variant="danger" size="sm" @click="resetAll"><RotateCcw :size="13" /> {{ t('p11n.resetAll') }}</Button>
      </div>
    </div>
  </Card>
</template>
