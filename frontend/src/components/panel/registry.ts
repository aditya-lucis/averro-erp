/**
 * Right-panel widget registry. Each widget declares the permission it needs;
 * the host hides widgets the user cannot access (and the settings page shows
 * them as locked). Data comes from the existing mock/http API — no fake data.
 */
import type { Component } from 'vue'
import type { PanelWidgetId } from '@/personalization/types'
import NotificationsWidget from './widgets/NotificationsWidget.vue'
import ApprovalsWidget from './widgets/ApprovalsWidget.vue'
import ActivitiesWidget from './widgets/ActivitiesWidget.vue'
import QuickActionsWidget from './widgets/QuickActionsWidget.vue'
import FavoritesWidget from './widgets/FavoritesWidget.vue'
import CalendarWidget from './widgets/CalendarWidget.vue'
import RecentDocsWidget from './widgets/RecentDocsWidget.vue'

export interface PanelWidgetDef {
  id: PanelWidgetId
  /** i18n key under p11n.* */
  labelKey: string
  /** Icon registry name (settings list affordance). */
  icon: string
  /** Required permission — widget is hidden without it. */
  permission?: string
  component: Component
}

export const PANEL_WIDGETS: Record<PanelWidgetId, PanelWidgetDef> = {
  notifications: { id: 'notifications', labelKey: 'p11n.panelNotifications', icon: 'bell', component: NotificationsWidget },
  approvals: { id: 'approvals', labelKey: 'p11n.panelApprovals', icon: 'clipboardCheck', permission: 'finance.journal.approve', component: ApprovalsWidget },
  activities: { id: 'activities', labelKey: 'p11n.panelActivities', icon: 'activity', permission: 'sales.activity.read', component: ActivitiesWidget },
  'quick-actions': { id: 'quick-actions', labelKey: 'p11n.panelQuickActions', icon: 'plus', component: QuickActionsWidget },
  favorites: { id: 'favorites', labelKey: 'p11n.panelFavorites', icon: 'star', component: FavoritesWidget },
  calendar: { id: 'calendar', labelKey: 'p11n.panelCalendar', icon: 'calendar', component: CalendarWidget },
  'recent-docs': { id: 'recent-docs', labelKey: 'p11n.panelRecentDocs', icon: 'file', permission: 'finance.gl.read', component: RecentDocsWidget },
}

export const PANEL_WIDGET_ORDER: PanelWidgetId[] = ['notifications', 'approvals', 'activities', 'quick-actions', 'favorites', 'calendar', 'recent-docs']
