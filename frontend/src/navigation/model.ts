/**
 * Navigation model — resolves the registry navigation into the effective
 * tree for the CURRENT user: permission-filtered first (authorization is
 * never weakened by customization), then user ordering / hidden / pinned /
 * personal groups applied on top.
 *
 * Consumed by every layout renderer (Sidebar, TopNav, SecondarySidebar,
 * RailNav) so navigation behavior stays consistent across layouts.
 */
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { navGroups } from '@/modules/registry'
import { useAuthStore } from '@/stores/auth'
import { usePersonalizationStore } from '@/personalization/store'
import type { L } from '@/types'
import type { NavGroup, NavItem } from '@/constants/navigation'

export interface ResolvedItem extends NavItem {
  groupKey: string
  groupLabel: string
}

export interface ResolvedGroup extends NavGroup {
  children: ResolvedItem[]
}

export function useNavModel() {
  const auth = useAuthStore()
  const prefs = usePersonalizationStore()
  const { t, te, locale } = useI18n()

  /** Bilingual label resolution for L | i18n-key labels. */
  function labelOf(item: { label: L | string }): string {
    if (typeof item.label === 'string') return te(item.label) ? t(item.label) : item.label
    return locale.value === 'id' ? item.label.id : item.label.en
  }

  /* Permission-filtered registry (authorization boundary — applies before
     ANY user customization so hidden/never-seen items cannot be revealed). */
  const permittedGroups = computed<ResolvedGroup[]>(() =>
    navGroups
      .filter((g) => auth.can(g.permission))
      .map((g) => ({
        ...g,
        children: g.children
          .filter((c) => !c.permission || auth.can(c.permission))
          .map((c) => ({ ...c, groupKey: g.key, groupLabel: labelOf(g) })),
      })),
  )

  const customization = computed(() => prefs.config.navigation.customization)
  const hiddenSet = computed(() => new Set(customization.value.hidden))

  /** Groups in the user's chosen order; unlisted groups keep registry order. */
  const orderedGroups = computed<ResolvedGroup[]>(() => {
    const order = customization.value.order
    const map = new Map(permittedGroups.value.map((g) => [g.key, g]))
    const out: ResolvedGroup[] = []
    for (const key of order) {
      const g = map.get(key)
      if (g) {
        out.push(g)
        map.delete(key)
      }
    }
    out.push(...map.values())
    return out
  })

  /** Final group tree: user-hidden groups/items removed. */
  const groups = computed<ResolvedGroup[]>(() =>
    orderedGroups.value
      .filter((g) => !hiddenSet.value.has(g.key))
      .map((g) => ({ ...g, children: g.children.filter((c) => !hiddenSet.value.has(c.key)) })),
  )

  /** Pinned favorites in the user's pin order (permission + hidden aware). */
  const pinned = computed<ResolvedItem[]>(() => {
    const pinnedKeys = customization.value.pinned
    const pool = new Map<string, ResolvedItem>()
    for (const g of groups.value) for (const c of g.children) pool.set(c.key, c)
    return pinnedKeys.map((k) => pool.get(k)).filter((x): x is ResolvedItem => Boolean(x))
  })

  /** Personal groups with their item references resolved. */
  const personalGroups = computed<{ key: string; label: string; items: ResolvedItem[] }[]>(() => {
    const pool = new Map<string, ResolvedItem>()
    for (const g of permittedGroups.value) for (const c of g.children) pool.set(c.key, c)
    return customization.value.personalGroups
      .map((pg) => ({
        key: pg.key,
        label: pg.label,
        items: pg.items.map((k) => pool.get(k)).filter((x): x is ResolvedItem => Boolean(x)),
      }))
      .filter((pg) => pg.items.length > 0)
  })

  /** The group containing the current route (for secondary/hybrid layouts). */
  const route = useRoute()
  const activeGroup = computed<ResolvedGroup | null>(() => groupByRoute(route.path))

  function groupByRoute(pathname: string): ResolvedGroup | null {
    for (const g of groups.value) {
      if (pathname === g.to || pathname.startsWith(g.to + '/')) return g
      for (const c of g.children) if (pathname === c.to || pathname.startsWith(c.to + '/')) return g
    }
    return null
  }

  function findItem(key: string): ResolvedItem | null {
    for (const g of permittedGroups.value) {
      const hit = g.children.find((c) => c.key === key)
      if (hit) return hit
    }
    return null
  }

  return { labelOf, groups, orderedGroups, permittedGroups, pinned, personalGroups, activeGroup, groupByRoute, findItem }
}
