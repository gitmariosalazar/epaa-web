import type {
  Notification,
  NotificationChannel,
  NotificationPriority
} from './Notification';

/**
 * Domain query contracts & pure filtering/sorting/metrics policies
 * for the Notifications bounded context.
 *
 * Clean Architecture: Domain layer — zero React, router, or HTTP dependencies.
 * SOLID:
 * - SRP: Encapsulates notification inbox query rules and KPI aggregation.
 * - OCP: New sort keys or filter criteria extend these pure strategies without
 *        modifying presentation components.
 */

export type NotificationTab = 'all' | 'unread' | 'read';

export type NotificationSortKey =
  | 'createdAt'
  | 'priority'
  | 'channel'
  | 'title'
  | 'isRead';

export interface NotificationSortConfig {
  key: NotificationSortKey | string;
  direction: 'asc' | 'desc';
}

export interface NotificationFilters {
  search: string;
  channel: NotificationChannel | '';
  priority: NotificationPriority | '';
}

export interface NotificationMetrics {
  total: number;
  unread: number;
  read: number;
  urgent: number;
}

export interface NotificationDateGroup {
  label: string;
  items: Notification[];
}

export const DEFAULT_NOTIFICATION_FILTERS: Readonly<NotificationFilters> = {
  search: '',
  channel: '',
  priority: ''
};

export const DEFAULT_NOTIFICATION_SORT: Readonly<NotificationSortConfig> = {
  key: 'createdAt',
  direction: 'desc'
};

export const PRIORITY_WEIGHT: Readonly<Record<NotificationPriority, number>> = {
  LOW: 1,
  NORMAL: 2,
  HIGH: 3,
  URGENT: 4
};

export function countActiveNotificationFilters(
  filters: NotificationFilters
): number {
  let count = 0;
  if (filters.search.trim().length > 0) count += 1;
  if (filters.channel) count += 1;
  if (filters.priority) count += 1;
  return count;
}

export function filterNotifications(
  allItems: readonly Notification[],
  unreadItems: readonly Notification[],
  tab: NotificationTab,
  filters: NotificationFilters
): Notification[] {
  let base: readonly Notification[];

  if (tab === 'unread') {
    base = unreadItems;
  } else if (tab === 'read') {
    base = allItems.filter((item) => item.isRead);
  } else {
    base = allItems;
  }

  const normalizedQuery = filters.search.trim().toLowerCase();

  return base.filter((item) => {
    if (filters.channel && item.channel !== filters.channel) return false;
    if (filters.priority && item.priority !== filters.priority) return false;

    if (normalizedQuery) {
      const haystack = [
        item.title,
        item.body,
        item.entityType ?? '',
        item.entityId ?? '',
        item.channel,
        item.priority
      ]
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(normalizedQuery)) return false;
    }

    return true;
  });
}

type SortComparator = (a: Notification, b: Notification) => number;

const SORT_COMPARATORS: Record<NotificationSortKey, SortComparator> = {
  createdAt: (a, b) =>
    new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  priority: (a, b) =>
    (PRIORITY_WEIGHT[a.priority] ?? 0) - (PRIORITY_WEIGHT[b.priority] ?? 0),
  channel: (a, b) =>
    a.channel.localeCompare(b.channel, 'es', { sensitivity: 'base' }),
  title: (a, b) =>
    a.title.localeCompare(b.title, 'es', { numeric: true, sensitivity: 'base' }),
  isRead: (a, b) => Number(a.isRead) - Number(b.isRead)
};

export function sortNotifications(
  items: readonly Notification[],
  sortConfig: NotificationSortConfig | null
): Notification[] {
  const activeSort = sortConfig ?? DEFAULT_NOTIFICATION_SORT;
  const key = activeSort.key as NotificationSortKey;
  const comparator = SORT_COMPARATORS[key] ?? SORT_COMPARATORS.createdAt;
  const factor = activeSort.direction === 'asc' ? 1 : -1;

  return [...items].sort((a, b) => {
    const primary = comparator(a, b) * factor;
    if (primary !== 0) return primary;
    // Deterministic secondary tie-breaker: newest first
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function computeNotificationMetrics(
  allItems: readonly Notification[],
  reportedUnreadCount: number
): NotificationMetrics {
  const total = allItems.length;
  const unreadFromList = allItems.filter((n) => !n.isRead).length;
  const unread = Math.max(reportedUnreadCount, unreadFromList);
  const read = allItems.filter((n) => n.isRead).length;
  const urgent = allItems.filter(
    (n) => !n.isRead && (n.priority === 'URGENT' || n.priority === 'HIGH')
  ).length;

  return { total, unread, read, urgent };
}

const GROUP_DATE_FORMATTER = new Intl.DateTimeFormat('es-EC', {
  day: '2-digit',
  month: 'long',
  year: 'numeric'
});

/**
 * Groups notifications (newest first) by human-friendly calendar day
 * ("Hoy", "Ayer", or formatted Spanish date).
 */
export function groupNotificationsByDate(
  items: readonly Notification[]
): NotificationDateGroup[] {
  const sorted = sortNotifications(items, DEFAULT_NOTIFICATION_SORT);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const todayKey = GROUP_DATE_FORMATTER.format(today);
  const yesterdayKey = GROUP_DATE_FORMATTER.format(yesterday);

  const map = new Map<string, Notification[]>();

  for (const item of sorted) {
    const parsed = new Date(item.createdAt);
    const formatted = Number.isNaN(parsed.getTime())
      ? 'Sin fecha'
      : GROUP_DATE_FORMATTER.format(parsed);

    let label = formatted;
    if (formatted === todayKey) label = 'Hoy';
    else if (formatted === yesterdayKey) label = 'Ayer';

    const bucket = map.get(label);
    if (bucket) {
      bucket.push(item);
    } else {
      map.set(label, [item]);
    }
  }

  return Array.from(map.entries()).map(([label, groupedItems]) => ({
    label,
    items: groupedItems
  }));
}
