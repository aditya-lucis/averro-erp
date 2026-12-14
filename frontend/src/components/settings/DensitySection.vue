<script setup lang="ts">
/**
 * DensitySection — layout density & component shapes: UI density, table row
 * density, card style, button appearance, border radius, sidebar width and
 * content width. All applied through CSS variables/data attributes.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Card from '@/components/ui/Card.vue'
import RadioGroup from '@/components/ui/RadioGroup.vue'
import Choice from './Choice.vue'
import { usePersonalizationStore } from '@/personalization/store'

const { t } = useI18n()
const prefs = usePersonalizationStore()
const display = computed(() => prefs.config.display)

const densityOptions = [
  { value: 'compact', label: t('p11n.densityCompact') },
  { value: 'comfortable', label: t('p11n.densityComfortable') },
  { value: 'spacious', label: t('p11n.densitySpacious') },
]
const tableOptions = densityOptions
const cardOptions = [
  { value: 'elevated', label: t('p11n.cardElevated') },
  { value: 'outlined', label: t('p11n.cardOutlined') },
  { value: 'flat', label: t('p11n.cardFlat') },
]
const buttonOptions = [
  { value: 'standard', label: t('p11n.buttonStandard') },
  { value: 'pill', label: t('p11n.buttonPill') },
]
const radiusOptions = [
  { value: 'none', label: t('p11n.radiusNone') },
  { value: 'sharp', label: t('p11n.radiusSharp') },
  { value: 'standard', label: t('p11n.radiusStandard') },
  { value: 'rounded', label: t('p11n.radiusRounded') },
]
const sidebarOptions = [
  { value: 'narrow', label: t('p11n.sidebarNarrow') },
  { value: 'default', label: t('p11n.sidebarDefault') },
  { value: 'wide', label: t('p11n.sidebarWide') },
]
const contentOptions = [
  { value: 'standard', label: t('p11n.contentStandard') },
  { value: 'wide', label: t('p11n.contentWide') },
  { value: 'full', label: t('p11n.contentFull') },
]

function patchDisplay(p: Record<string, string>) {
  prefs.patch({ display: p })
}
</script>

<template>
  <div class="space-y-4">
    <Card :title="t('p11n.density')">
      <div class="grid gap-3 sm:grid-cols-3">
        <div v-for="o in densityOptions" :key="o.value">
          <Choice :selected="display.density === o.value" :title="o.label" @select="patchDisplay({ density: o.value })">
            <!-- density visual -->
            <span class="mt-2 block space-y-1" aria-hidden="true">
              <span class="block rounded bg-slate-100 dark:bg-slate-800" :style="{ height: o.value === 'compact' ? '4px' : o.value === 'comfortable' ? '8px' : '12px' }" />
              <span class="block rounded bg-slate-100 dark:bg-slate-800" :style="{ height: o.value === 'compact' ? '4px' : o.value === 'comfortable' ? '8px' : '12px' }" />
            </span>
          </Choice>
        </div>
      </div>
      <div class="mt-4">
        <RadioGroup :model-value="display.tableDensity" :label="t('p11n.tableDensity')" :options="tableOptions" @update:model-value="patchDisplay({ tableDensity: String($event) })" />
      </div>
    </Card>

    <Card :title="t('p11n.cardStyle')">
      <div class="grid gap-3 sm:grid-cols-3">
        <div v-for="o in cardOptions" :key="o.value">
          <Choice :selected="display.cardStyle === o.value" :title="o.label" @select="patchDisplay({ cardStyle: o.value })">
            <span
              class="mt-2 block h-8 rounded-lg border bg-white dark:bg-slate-900"
              :class="o.value === 'elevated' ? 'border-transparent shadow-md dark:shadow-lg' : o.value === 'outlined' ? 'border-slate-300 dark:border-slate-600' : 'border-transparent border-dashed border-slate-200 dark:border-slate-800'"
              aria-hidden="true" />
          </Choice>
        </div>
      </div>
      <div class="mt-4">
        <RadioGroup :model-value="display.buttonStyle" :label="t('p11n.buttonStyle')" :options="buttonOptions" @update:model-value="patchDisplay({ buttonStyle: String($event) })" />
      </div>
      <div class="mt-4">
        <RadioGroup :model-value="display.radius" :label="t('p11n.radius')" :options="radiusOptions" @update:model-value="patchDisplay({ radius: String($event) })" />
      </div>
    </Card>

    <Card :title="t('p11n.sidebarWidth')">
      <RadioGroup :model-value="display.sidebarWidth" :options="sidebarOptions" @update:model-value="patchDisplay({ sidebarWidth: String($event) })" />
      <div class="mt-4">
        <RadioGroup :model-value="display.contentWidth" :label="t('p11n.contentWidth')" :options="contentOptions" @update:model-value="patchDisplay({ contentWidth: String($event) })" />
      </div>
    </Card>
  </div>
</template>
