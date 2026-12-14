<script setup lang="ts">
/**
 * AccessibilitySection — animation level, explicit reduced-motion override
 * (in addition to the OS preference) and icon style.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Card from '@/components/ui/Card.vue'
import RadioGroup from '@/components/ui/RadioGroup.vue'
import Switch from '@/components/ui/Switch.vue'
import Icon from '@/components/ui/Icon.vue'
import { usePersonalizationStore } from '@/personalization/store'

const { t } = useI18n()
const prefs = usePersonalizationStore()
const display = computed(() => prefs.config.display)

const animationOptions = [
  { value: 'full', label: t('p11n.animationsFull') },
  { value: 'minimal', label: t('p11n.animationsMinimal') },
  { value: 'off', label: t('p11n.animationsOff') },
]
const iconOptions = [
  { value: 'outline', label: t('p11n.iconOutline') },
  { value: 'solid', label: t('p11n.iconSolid') },
]
</script>

<template>
  <Card :title="t('p11n.catAccessibility')">
    <div class="space-y-4">
      <RadioGroup
        :model-value="display.animations"
        :label="t('p11n.animations')"
        :options="animationOptions"
        @update:model-value="prefs.patch({ display: { animations: String($event) } })" />

      <Switch
        :model-value="display.reducedMotion"
        :label="t('p11n.reducedMotion')"
        :help="t('p11n.reducedMotionHint')"
        @update:model-value="prefs.patch({ display: { reducedMotion: Boolean($event) } })" />

      <div>
        <RadioGroup
          :model-value="display.iconStyle"
          :label="t('p11n.iconStyle')"
          :options="iconOptions"
          @update:model-value="prefs.patch({ display: { iconStyle: String($event) } })" />
        <!-- live icon samples at the current stroke setting -->
        <div class="mt-2 flex items-center gap-4 rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/60">
          <span class="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Icon name="finance" :size="18" /> <Icon name="bell" :size="18" /> <Icon name="chart" :size="18" />
          </span>
        </div>
      </div>
    </div>
  </Card>
</template>
