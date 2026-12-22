/**
 * useNotifications — presentation hook (ViewModel)
 *
 * Bridges `NotificationsContext` to page-level UI state:
 *  - tab selection (`all` | `unread` | `read`)
 *  - instant search + channel / priority filters
 *  - multi-column sorting (`sortConfig` compatible with `DataList`)
 *  - real-time KPI metrics
 *
 * Clean Architecture & SOLID:
 * - SRP: Orchestrates presentation state and delegates filtering, sorting, and
 *        metrics aggregation to pure domain policies in `NotificationQuery`.
 * - DIP: Consumes the context abstraction (`useNotificationsContext`), never
 *        concrete repositories or HTTP clients.
 */
import { useCallback, useMemo, useState } from 'react';
import { useNotificationsContext } from '../context/NotificationsContext';
import type {
  Notification,
  NotificationChannel,
  NotificationPriority
} from '../../domain/model/Notification';
import {
  DEFAULT_NOTIFICATION_FILTERS,
  DEFAULT_NOTIFICATION_SORT,
  computeNotificationMetrics,
  countActiveNotificationFilters,
  filterNotifications,
  sortNotifications,
  type NotificationFilters,
  type NotificationMetrics,
  type NotificationSortConfig,
  type NotificationSortKey,
  type NotificationTab
} from '../../domain/model/NotificationQuery';

export type {
  NotificationFilters,
  NotificationMetrics,
  NotificationSortConfig,
  NotificationSortKey,
  NotificationTab
};

/** Backwards-compatible alias */
export type NotificationFilter = NotificationFilters;
export type SortOrder = 'recent' | 'oldest';

export interface UseNotificationsReturn {
  // Data & Metrics
  items: Notification[];
  allNotifications: Notification[];
  metrics: NotificationMetrics;
  unreadCount: number;
  isLoading: boolean;
  isMarkingAll: boolean;
  pendingIds: ReadonlySet<string>;
  error: string | null;
  // Tab
  tab: NotificationTab;
  setTab: (t: NotificationTab) => void;
  // Sorting (DataList-compatible)
  sortConfig: NotificationSortConfig;
  setSort: (key: string, direction: 'asc' | 'desc') => void;
  toggleSort: (key: NotificationSortKey) => void;
  // Filters
  filter: NotificationFilters;
  setFilter: (f: NotificationFilters) => void;
  setSearch: (search: string) => void;
  setChannel: (channel: NotificationChannel | '') => void;
  setPriority: (priority: NotificationPriority | '') => void;
  activeFilterCount: number;
  hasActiveFilters: boolean;
  clearFilters: () => void;
  // Actions
  markAsRead: (id: string, userId: string) => Promise<void>;
  markAllAsRead: (userId: string) => Promise<void>;
  refresh: (userId: string) => Promise<void>;
  clearError: () => void;
}

export const useNotifications = (): UseNotificationsReturn => {
  const ctx = useNotificationsContext();

  const [tab, setTab] = useState<NotificationTab>('all');
  const [sortConfig, setSortConfig] = useState<NotificationSortConfig>({
    ...DEFAULT_NOTIFICATION_SORT
  });
  const [filter, setFilter] = useState<NotificationFilters>({
    ...DEFAULT_NOTIFICATION_FILTERS
  });

  const setSearch = useCallback((search: string) => {
    setFilter((prev) => ({ ...prev, search }));
  }, []);

  const setChannel = useCallback((channel: NotificationChannel | '') => {
    setFilter((prev) => ({ ...prev, channel }));
  }, []);

  const setPriority = useCallback((priority: NotificationPriority | '') => {
    setFilter((prev) => ({ ...prev, priority }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilter({ ...DEFAULT_NOTIFICATION_FILTERS });
  }, []);

  const setSort = useCallback((key: string, direction: 'asc' | 'desc') => {
    setSortConfig({ key, direction });
  }, []);

  const toggleSort = useCallback((key: NotificationSortKey) => {
    setSortConfig((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === 'desc' ? 'asc' : 'desc' };
      }
      return { key, direction: key === 'title' || key === 'channel' ? 'asc' : 'desc' };
    });
  }, []);

  const activeFilterCount = useMemo(
    () => countActiveNotificationFilters(filter),
    [filter]
  );

  const hasActiveFilters = activeFilterCount > 0;

  const metrics = useMemo(
    () => computeNotificationMetrics(ctx.notifications, ctx.unreadCount),
    [ctx.notifications, ctx.unreadCount]
  );

  const items = useMemo<Notification[]>(() => {
    const filtered = filterNotifications(
      ctx.notifications,
      ctx.unreadNotifications,
      tab,
      filter
    );
    return sortNotifications(filtered, sortConfig);
  }, [ctx.notifications, ctx.unreadNotifications, tab, filter, sortConfig]);

  return {
    items,
    allNotifications: ctx.notifications,
    metrics,
    unreadCount: metrics.unread,
    isLoading: ctx.isLoading,
    isMarkingAll: ctx.isMarkingAll,
    pendingIds: ctx.pendingIds,
    error: ctx.error,
    tab,
    setTab,
    sortConfig,
    setSort,
    toggleSort,
    filter,
    setFilter,
    setSearch,
    setChannel,
    setPriority,
    activeFilterCount,
    hasActiveFilters,
    clearFilters,
    markAsRead: ctx.markAsRead,
    markAllAsRead: ctx.markAllAsRead,
    refresh: ctx.refresh,
    clearError: ctx.clearError
  };
};
