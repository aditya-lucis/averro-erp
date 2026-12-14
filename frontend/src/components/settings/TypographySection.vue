<script setup lang="ts">
/**
 * TypographySection — global font scale (0.875× … 1.125×). The whole app
 * scales through the --av-font-scale CSS variable; a sample paragraph shows
 * the effective body size.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Card from '@/components/ui/Card.vue'
import Button from '@/components/ui/Button.vue'
import { usePersonalizationStore } from '@/personalization/store'

const { t } = useI18n()
const prefs = usePersonalizationStore()

const scale = computed(() => prefs.config.display.fontScale)
const STEPS = [0.875, 0.9375, 1, 1.0625, 1.125]

function setScale(v: number) {
  prefs.patch({ display: { fontScale: v } })
}

function step(dir: -1 | 1) {
  const idx = STEPS.indexOf(scale.value)
  const base = idx < 0 ? 2 : idx
  const next = base + dir
  if (next < 0 || next >= STEPS.length) return
  setScale(STEPS[next]!)
}
</script>

<template>
  <Card :title="t('p11n.catTypography')">
    <div class="mb-1 flex items-center justify-between">
      <span class="text-sm text-slate-700 dark:text-slate-300">{{ t('p11n.typographyScale') }}</span>
      <span class="text-xs tabular-nums text-slate-400">{{ Math.round(scale * 100) }}%</span>
    </div>
    <input
      type="range"
      min="0.875"
      max="1.125"
      step="0.0625"
      :value="scale"
      class="w-full accent-primary-600"
      :aria-label="t('p11n.typographyScale')"
      @change="setScale(Number(($event.target as HTMLInputElement).value))" />

    <div class="mt-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
      <p class="text-sm text-slate-700 dark:text-slate-300" :style="{ fontSize: `${scale}rem` }">
        {{ t('p11n.typographySample') }}
      </p>
      <p class="mt-1 tabular-nums" :style="{ fontSize: `${scale}rem` }">Rp 1.234.567.890,00 — 14/12/2026</p>
    </div>

    <div class="mt-3 flex items-center gap-2">
      <Button variant="outline" size="sm" :disabled="scale <= 0.875" @click="step(-1)">A−</Button>
      <Button variant="outline" size="sm" :disabled="scale >= 1.125" @click="step(1)">A+</Button>
      <Button variant="ghost" size="sm" @click="setScale(1)">{{ t('common.reset') }}</Button>
    </div>
  </Card>
</template>
