/** Navigation model — single source consumed by Sidebar & Command Palette. */
import type { L } from '@/types'

export interface NavItem {
  key: string
  /** Literal bilingual label (domain vocabulary) or i18n key (nav.*). */
  label: L | string
  to: string
  icon?: string
  permission?: string
  children?: NavItem[]
  /** End of a route path segment, used for active matching. */
}

export interface NavGroup {
  key: string
  label: L | string
  icon: string
  /** Module home route (click on group header). */
  to: string
  permission: string
  children: NavItem[]
  /** Sub-group headers within the group (rendered as separators). */
  dividers?: string[]
}

export function navLabel(item: { label: L | string }): { isKey: boolean; value: string } {
  if (typeof item.label === 'string') return { isKey: true, value: item.label }
  return { isKey: false, value: '' }
}
