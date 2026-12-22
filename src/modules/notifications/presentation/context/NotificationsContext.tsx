/**
 * NotificationsContext
 *
 * Provides notification state and use-case actions across the presentation tree.
 *
 * Clean Architecture & SOLID:
 * - DIP: Accepts an optional `NotificationRepository` abstraction via props so
 *        tests or alternate adapters can be injected without touching consumers.
 * - OCP: New use-cases can be composed inside the provider without breaking
 *        existing consumers (`NotificationBell`, `NotificationsPage`).
 * - SRP: Manages notification domain state synchronization and optimistic updates.
 */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import type {
  Notification,
  SendNotificationDto
} from '../../domain/model/Notification';
import type { NotificationRepository } from '../../domain/repositories/NotificationRepository';
import { NotificationRepositoryImpl } from '../../infrastructure/repositories/NotificationRepositoryImpl';
import { GetAllNotificationsUseCase } from '../../application/usecases/GetAllNotificationsUseCase';
import { GetUnreadNotificationsUseCase } from '../../application/usecases/GetUnreadNotificationsUseCase';
import { GetUnreadCountUseCase } from '../../application/usecases/GetUnreadCountUseCase';
import { MarkAsReadUseCase } from '../../application/usecases/MarkAsReadUseCase';
import { MarkAllAsReadUseCase } from '../../application/usecases/MarkAllAsReadUseCase';
import { SendNotificationUseCase } from '../../application/usecases/SendNotificationUseCase';

// ── Context shape ─────────────────────────────────────────────────────────────
export interface NotificationsContextValue {
  /** All notifications (inbox) */
  notifications: Notification[];
  /** Unread-only subset */
  unreadNotifications: Notification[];
  /** Badge count */
  unreadCount: number;
  /** Loading / mutation / error states */
  isLoading: boolean;
  isMarkingAll: boolean;
  pendingIds: ReadonlySet<string>;
  error: string | null;
  /** Actions */
  refresh(userId: string): Promise<void>;
  markAsRead(notificationId: string, userId: string): Promise<void>;
  markAllAsRead(userId: string): Promise<void>;
  send(dto: SendNotificationDto): Promise<string>;
  clearError(): void;
}

const NotificationsContext = createContext<
  NotificationsContextValue | undefined
>(undefined);

export interface NotificationsProviderProps {
  userId?: string;
  /** Poll interval in ms (0 = disabled) */
  pollInterval?: number;
  /** Optional injected repository (DIP — defaults to NotificationRepositoryImpl) */
  repository?: NotificationRepository;
  children: React.ReactNode;
}

// ── Provider ─────────────────────────────────────────────────────────────────
export const NotificationsProvider: React.FC<NotificationsProviderProps> = ({
  userId,
  pollInterval = 0,
  repository,
  children
}) => {
  const useCases = useMemo(() => {
    const repo = repository ?? new NotificationRepositoryImpl();
    return {
      getAll: new GetAllNotificationsUseCase(repo),
      getUnread: new GetUnreadNotificationsUseCase(repo),
      getCount: new GetUnreadCountUseCase(repo),
      markRead: new MarkAsReadUseCase(repo),
      markAllRead: new MarkAllAsReadUseCase(repo),
      send: new SendNotificationUseCase(repo)
    };
  }, [repository]);

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadNotifications, setUnread] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set());
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearError = useCallback(() => setError(null), []);

  const refresh = useCallback(
    async (uid: string) => {
      if (!uid) return;
      setIsLoading(true);
      setError(null);
      try {
        const [all, unread, count] = await Promise.all([
          useCases.getAll.execute(uid),
          useCases.getUnread.execute(uid),
          useCases.getCount.execute(uid)
        ]);
        setNotifications(all);
        setUnread(unread);
        setUnreadCount(count.unreadCount);
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'Error al cargar las notificaciones';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    },
    [useCases]
  );

  // Initial load + optional polling (async IIFE with cancellation guard)
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    const loadInitial = async () => {
      await Promise.resolve();
      if (!cancelled) {
        await refresh(userId);
      }
    };

    void loadInitial();

    if (pollInterval > 0) {
      intervalRef.current = setInterval(() => {
        void refresh(userId);
      }, pollInterval);
    }
    return () => {
      cancelled = true;
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [userId, pollInterval, refresh]);

  const markAsRead = useCallback(
    async (notificationId: string, uid: string) => {
      setPendingIds((prev) => {
        const next = new Set(prev);
        next.add(notificationId);
        return next;
      });
      setError(null);

      try {
        await useCases.markRead.execute(notificationId, uid);
        const now = new Date();
        setNotifications((prev) =>
          prev.map((n) =>
            n.notificationId === notificationId
              ? { ...n, isRead: true, readAt: n.readAt ?? now }
              : n
          )
        );
        setUnread((prev) =>
          prev.filter((n) => n.notificationId !== notificationId)
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'No se pudo marcar la notificación como leída';
        setError(message);
      } finally {
        setPendingIds((prev) => {
          const next = new Set(prev);
          next.delete(notificationId);
          return next;
        });
      }
    },
    [useCases]
  );

  const markAllAsRead = useCallback(
    async (uid: string) => {
      setIsMarkingAll(true);
      setError(null);
      try {
        await useCases.markAllRead.execute(uid);
        const now = new Date();
        setNotifications((prev) =>
          prev.map((n) =>
            n.isRead ? n : { ...n, isRead: true, readAt: n.readAt ?? now }
          )
        );
        setUnread([]);
        setUnreadCount(0);
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'No se pudieron marcar todas las notificaciones como leídas';
        setError(message);
      } finally {
        setIsMarkingAll(false);
      }
    },
    [useCases]
  );

  const send = useCallback(
    async (dto: SendNotificationDto): Promise<string> => {
      return useCases.send.execute(dto);
    },
    [useCases]
  );

  const value = useMemo<NotificationsContextValue>(
    () => ({
      notifications,
      unreadNotifications,
      unreadCount,
      isLoading,
      isMarkingAll,
      pendingIds,
      error,
      refresh,
      markAsRead,
      markAllAsRead,
      send,
      clearError
    }),
    [
      notifications,
      unreadNotifications,
      unreadCount,
      isLoading,
      isMarkingAll,
      pendingIds,
      error,
      refresh,
      markAsRead,
      markAllAsRead,
      send,
      clearError
    ]
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
};

// ── Hook ─────────────────────────────────────────────────────────────────────
export const useNotificationsContext = (): NotificationsContextValue => {
  const ctx = useContext(NotificationsContext);
  if (!ctx) {
    throw new Error(
      'useNotificationsContext must be used inside NotificationsProvider'
    );
  }
  return ctx;
};
