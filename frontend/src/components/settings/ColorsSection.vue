<script setup lang="ts">
/**
 * ColorsSection — the Custom Theme Builder. Edits the custom theme draft in
 * the personalization store; any edit activates the custom preset so the whole
 * application becomes the live preview. Includes contrast guards (WCAG AA),
 * preset palettes, import/export and reset. Everything is defensive: an
 * imported file with invalid fields falls back per-field, never crashes.
 */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Download, RotateCcw, Upload } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import RadioGroup from '@/components/ui/RadioGroup.vue'
import ColorField from './ColorField.vue'
import { usePersonalizationStore } from '@/personalization/store'
import { DEFAULT_CUSTOM_THEME } from '@/personalization/schema'
import { isValidHex, contrast, AA, darken } from '@/theme/color'
import { notify } from '@/services/notify'
import type { CustomTheme } from '@/personalization/types'

const { t } = useI18n()
const prefs = usePersonalizationStore()

/** The draft lives in the store — editing is a live preview of the whole app. */
const draft = computed<CustomTheme>(() => prefs.config.theme.custom ?? DEFAULT_CUSTOM_THEME)
const isLive = computed(() => prefs.config.theme.preset === 'custom')

function setColor(field: keyof CustomTheme, value: string) {
  // Activating the custom preset on edit is what makes the preview live.
  prefs.patch({ theme: { preset: 'custom', custom: { [field]: value } } })
}

/* Curated palettes per field (professional suggestions, */
const PALETTES: Partial<Record<keyof CustomTheme, string[]>> = {
  primary: ['#1d3a72', '#185d7a', '#1d5c2f', '#744724', '#5b21b6', '#9f1239'],
  secondary: ['#b98e33', '#8a6d2f', '#cfa84b', '#a16207', '#7c6a46', '#92765a'],
  accent: ['#cfa84b', '#e0c26a', '#d97706', '#0ea5e9', '#10b981', '#f43f5e'],
  background: ['#f1f5f9', '#f8fafc', '#f5f1e8', '#e9f3f6', '#eaf2ea', '#020617', '#0a0a0a'],
  surface: ['#ffffff', '#f8fafc', '#0f172a', '#161616', '#0d1526', '#0a1b21'],
  text: ['#334155', '#0f172a', '#1f2937', '#64748b', '#e2e8f0', '#f1f5f9'],
  border: ['#e2e8f0', '#cbd5e1', '#d6cfc2', '#cfe3e8', '#334155', '#1e293b'],
  success: ['#059669', '#15803d', '#0d9488', '#16a34a', '#047857', '#065f46'],
  warning: ['#b45309', '#d97706', '#ca8a04', '#b91c1c', '#a16207', '#92400e'],
  error: ['#e11d48', '#dc2626', '#b91c1c', '#be123c', '#c2410c', '#991b1b'],
  info: ['#0284c7', '#0369a1', '#0891b2', '#2563eb', '#7c3aed', '#0e7490'],
}

/* ── Contrast guards (WCAG AA on the critical text pairs) ───────────── */
function ratio(fg: string, bg: string): number {
  return Math.round(contrast(fg, bg) * 100) / 100
}

const checks = computed(() => [
  { key: 'body', ratio: ratio(draft.value.text, draft.value.background), against: t('p11n.customBackground') },
  { key: 'card', ratio: ratio(draft.value.text, draft.value.surface), against: t('p11n.customSurface') },
  { key: 'button', ratio: ratio('#ffffff', draft.value.primary), against: t('p11n.customPrimary') },
])

/* ── Import / export / reset ────────────────────────────────────────── */
function exportTheme() {
  const blob = new Blob([JSON.stringify(draft.value, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `averro-theme-${(draft.value.name || 'custom').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`
  a.click()
  URL.revokeObjectURL(url)
}

const fileInput = ref<HTMLInputElement | null>(null)

function onImportFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) importTheme(file)
  input.value = ''
}

function importTheme(file: File) {
  void file.text().then((text) => {
    try {
      const raw: unknown = JSON.parse(text)
      if (typeof raw !== 'object' || raw === null) throw new Error('not an object')
      const src = raw as Record<string, unknown>
      // Per-field defensive validation — mirrors the zod schema fallbacks.
      const merged: CustomTheme = { ...DEFAULT_CUSTOM_THEME }
      for (const [k, v] of Object.entries(merged)) {
        const incoming = src[k]
        if (k === 'name' && typeof incoming === 'string') merged.name = incoming.slice(0, 40)
        else if (k === 'kind' && (incoming === 'light' || incoming === 'dark')) merged.kind = incoming
        else if (typeof incoming === 'string' && isValidHex(incoming)) (merged as unknown as Record<string, string>)[k] = incoming.toLowerCase()
      }
      prefs.setTheme('custom', merged)
      notify.success(t('p11n.customImported'))
    } catch {
      notify.error(t('p11n.customInvalid'))
    }
  })
}

function resetCustom() {
  prefs.setTheme('custom', { ...DEFAULT_CUSTOM_THEME })
}
</script>

<template>
  <div class="space-y-4">
    <Card :title="t('p11n.customBuilder')">
      <p v-if="!isLive" class="mb-3 rounded-lg bg-gold-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
        {{ t('p11n.livePreviewNote') }}
      </p>

      <!-- Identity -->
      <div class="grid gap-4 sm:grid-cols-2">
        <Input
          :model-value="draft.name"
          :label="t('p11n.customNamePlaceholder')"
          :placeholder="t('p11n.customNamePlaceholder')"
          @update:model-value="setColor('name', String($event).slice(0, 40) || 'Custom')" />
        <RadioGroup
          :model-value="draft.kind"
          :label="t('p11n.customKind')"
          :options="[
            { value: 'light', label: t('p11n.customKindLight') },
            { value: 'dark', label: t('p11n.customKindDark') },
          ]"
          @update:model-value="setColor('kind', String($event))" />
      </div>

      <!-- 11 color fields -->
      <div class="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
        <ColorField :model-value="draft.primary" :label="t('p11n.customPrimary')" :palettes="PALETTES.primary" @update:model-value="setColor('primary', $event)" />
        <ColorField :model-value="draft.secondary" :label="t('p11n.customSecondary')" :palettes="PALETTES.secondary" @update:model-value="setColor('secondary', $event)" />
        <ColorField :model-value="draft.accent" :label="t('p11n.customAccent')" :palettes="PALETTES.accent" @update:model-value="setColor('accent', $event)" />
        <ColorField :model-value="draft.background" :label="t('p11n.customBackground')" :palettes="PALETTES.background" @update:model-value="setColor('background', $event)" />
        <ColorField :model-value="draft.surface" :label="t('p11n.customSurface')" :palettes="PALETTES.surface" @update:model-value="setColor('surface', $event)" />
        <ColorField :model-value="draft.text" :label="t('p11n.customText')" :palettes="PALETTES.text" @update:model-value="setColor('text', $event)" />
        <ColorField :model-value="draft.border" :label="t('p11n.customBorder')" :palettes="PALETTES.border" @update:model-value="setColor('border', $event)" />
        <ColorField :model-value="draft.success" :label="t('p11n.customSuccess')" :palettes="PALETTES.success" @update:model-value="setColor('success', $event)" />
        <ColorField :model-value="draft.warning" :label="t('p11n.customWarning')" :palettes="PALETTES.warning" @update:model-value="setColor('warning', $event)" />
        <ColorField :model-value="draft.error" :label="t('p11n.customError')" :palettes="PALETTES.error" @update:model-value="setColor('error', $event)" />
        <ColorField :model-value="draft.info" :label="t('p11n.customInfo')" :palettes="PALETTES.info" @update:model-value="setColor('info', $event)" />
      </div>

      <!-- Contrast guards -->
      <div class="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
        <span class="text-xs font-semibold uppercase tracking-wide text-slate-400">{{ t('p11n.customContrast') }} (AA ≥ 4.5)</span>
        <span
          v-for="c in checks"
          :key="c.key"
          class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
          :class="c.ratio >= AA
            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
            : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'">
          {{ c.against }} {{ c.ratio }}:1
          <span v-if="c.ratio >= AA" aria-hidden="true">✓</span>
          <span v-else :title="t('p11n.customContrastLow')" aria-hidden="true">!</span>
        </span>
      </div>
      <p v-if="checks.some((c) => c.ratio < AA)" class="mt-1.5 text-xs text-amber-600 dark:text-amber-400">
        {{ t('p11n.customContrastLow') }}
      </p>

      <!-- Actions -->
      <div class="mt-4 flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" @click="exportTheme"><Download :size="13" /> {{ t('p11n.customExport') }}</Button>
        <Button variant="outline" size="sm" @click="fileInput?.click()"><Upload :size="13" /> {{ t('p11n.customImport') }}</Button>
        <Button variant="ghost" size="sm" @click="resetCustom"><RotateCcw :size="13" /> {{ t('p11n.customReset') }}</Button>
        <input
          ref="fileInput"
          type="file"
          accept="application/json,.json"
          class="hidden"
          @change="onImportFile" />
      </div>
    </Card>

    <!-- Mini live preview card -->
    <Card :title="t('p11n.customPreviewTitle')">
      <div class="flex overflow-hidden rounded-xl ring-1" :style="{ background: draft.background, borderColor: draft.border }">
        <!-- Mini sidebar -->
        <div class="hidden w-32 shrink-0 flex-col gap-2 p-3 sm:flex" :style="{ background: darken(draft.primary, 0.32) }" aria-hidden="true">
          <span class="h-2.5 w-4/5 rounded-full" :style="{ background: draft.accent }" />
          <span class="h-2 w-full rounded-full opacity-30" style="background: #ffffff" />
          <span class="h-2 w-3/4 rounded-full opacity-30" style="background: #ffffff" />
          <span class="h-2 w-2/3 rounded-full opacity-30" style="background: #ffffff" />
          <span class="mt-auto h-2 w-1/2 rounded-full" :style="{ background: draft.accent }" />
        </div>
        <!-- Mini content -->
        <div class="flex-1 space-y-2.5 p-4">
          <span class="block text-sm font-semibold" :style="{ color: draft.text }">Averro ERP Suite</span>
          <div class="rounded-lg p-3 text-xs" :style="{ background: draft.surface, border: `1px solid ${draft.border}`, color: draft.text }">
            {{ t('p11n.customPreviewBody') }}
            <div class="mt-2 flex flex-wrap gap-1.5">
              <span class="rounded-full px-2 py-0.5 text-[10px] font-medium text-white" :style="{ background: draft.success }">Success</span>
              <span class="rounded-full px-2 py-0.5 text-[10px] font-medium text-white" :style="{ background: draft.warning }">Warning</span>
              <span class="rounded-full px-2 py-0.5 text-[10px] font-medium text-white" :style="{ background: draft.error }">Error</span>
              <span class="rounded-full px-2 py-0.5 text-[10px] font-medium text-white" :style="{ background: draft.info }">Info</span>
            </div>
          </div>
          <span class="inline-flex rounded-lg px-3 py-1.5 text-xs font-semibold text-white" :style="{ background: draft.primary }">
            {{ t('common.save') }}
          </span>
          <span class="inline-flex rounded-lg px-3 py-1.5 text-xs font-semibold" :style="{ border: `1px solid ${draft.border}`, color: draft.text }">
            {{ t('common.cancel') }}
          </span>
        </div>
      </div>
    </Card>
  </div>
</template>
