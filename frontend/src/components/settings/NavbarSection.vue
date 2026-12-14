<script setup lang="ts">
/**
 * NavbarSection — quick-access shortcuts in the top bar (max 5). Options are
 * limited to the user's permitted nav items; stale keys (permission revoked)
 * are filtered out of the selection and dropped on the next save.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Card from '@/components/ui/Card.vue'
import MultiSelect from '@/components/ui/MultiSelect.vue'
import { usePersonalizationStore } from '@/personalization/store'
import { useNavModel } from '@/navigation/model'
import type { SelectOption } from '@/components/ui/select/core'

const { t } = useI18n()
const prefs = usePersonalizationStore()
const navModel = useNavModel()

const options = computed<SelectOption[]>(() =>
  navModel.permittedGroups.value.flatMap((g) =>
    g.children.map((c) => ({
      value: c.key,
      label: navModel.labelOf(c),
      sub: navModel.labelOf(g),
    })),
  ),
)

/** Stored shortcuts that no longer resolve (permission change) are hidden. */
const selection = computed(() => prefs.config.navbar.shortcuts.filter((k) => options.value.some((o) => o.value === k)))

function update(keys: string[]) {
  prefs.setNavbarShortcuts(keys)
}
</script>

<template>
  <Card :title="t('p11n.catNavbar')">
    <MultiSelect
      :model-value="selection"
      :options="options"
      :label="t('p11n.navbarShortcuts')"
      :help="t('p11n.navbarShortcutsHint')"
      :max="5"
      @update:model-value="update" />
  </Card>
</template>
