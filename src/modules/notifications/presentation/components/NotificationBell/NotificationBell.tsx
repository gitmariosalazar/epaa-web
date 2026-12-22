/**
 * NotificationBell — header bell trigger with floating notification popover
 *
 * Clean Architecture & SOLID:
 * - SRP: Orchestrates bell trigger, floating popover shell, and detail modal;
 *        row rendering lives in `NotificationBellItem`, dropdown state in
 *        `useNotificationBell`, date grouping in Domain (`NotificationQuery`),
 *        and data state in `NotificationsContext`.
 * - OCP: Channel/priority visuals come from `notificationsConfig`.
 * - DIP: Depends on context and hook abstractions, zero concrete repositories.
 */
import React, { useCallback, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BellOff,
  CheckCheck,
  CheckCircle2,
  Inbox,
  MailOpen,
  Maximize2,
  RefreshCw,
  X
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/shared/presentation/context/AuthContext';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { Alert } from '@/shared/presentation/components/Alert/Alert';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';
import type { Notification } from '../../../domain/model/Notification';
import { groupNotificationsByDate } from '../../../domain/model/NotificationQuery';
import { useNotificationsContext } from '../../context/NotificationsContext';
import { useNotificationBell } from '../../hooks/useNotificationBell';
import { NotificationBellItem } from './NotificationBellItem';
import { NotificationDetailModal } from '../NotificationDetailModal/NotificationDetailModal';
import './NotificationBell.css';

// ── Skeleton ─────────────────────────────────────────────────────────────────

const SkeletonRows: React.FC = () => (
  <div role="status" aria-label="Cargando notificaciones">
    {[1, 2, 3, 4].map((i) => (
      <div key={i} className="notif-panel__skeleton-row">
        <div className="notif-panel__skeleton-circle" />
        <div className="notif-panel__skeleton-lines">
          <div
            className="notif-panel__skeleton-line"
            style={{ width: '78%' }}
          />
          <div
            className="notif-panel__skeleton-line"
            style={{ width: '92%' }}
          />
          <div
            className="notif-panel__skeleton-line"
            style={{ width: '44%' }}
          />
        </div>
      </div>
    ))}
  </div>
);

// ── Main component ────────────────────────────────────────────────────────────

export const NotificationBell: React.FC = () => {
  const { user } = useAuth();
  const {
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
    clearError
  } = useNotificationsContext();
  const { isOpen, close, toggle, tab, setTab, panelRef, triggerRef } =
    useNotificationBell();
  const navigate = useNavigate();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const userId = user?.userId ?? '';

  const displayed = useMemo(
    () => (tab === 'unread' ? unreadNotifications : notifications),
    [tab, unreadNotifications, notifications]
  );

  const groups = useMemo(
    () => groupNotificationsByDate(displayed),
    [displayed]
  );

  const hasUrgentUnread = useMemo(
    () => unreadNotifications.some((n) => n.priority === 'URGENT'),
    [unreadNotifications]
  );

  const selectedNotification = useMemo<Notification | null>(() => {
    if (!selectedId) return null;
    return (
      notifications.find((n) => n.notificationId === selectedId) ??
      unreadNotifications.find((n) => n.notificationId === selectedId) ??
      null
    );
  }, [selectedId, notifications, unreadNotifications]);

  const handleRead = useCallback(
    (id: string) => {
      if (!userId) return;
      void markAsRead(id, userId);
    },
    [markAsRead, userId]
  );

  const handleReadAll = useCallback(() => {
    if (!userId) return;
    void markAllAsRead(userId);
  }, [markAllAsRead, userId]);

  const handleRefresh = useCallback(() => {
    if (!userId) return;
    void refresh(userId);
  }, [refresh, userId]);

  const handleExpand = useCallback(() => {
    close();
    navigate('/notifications');
  }, [close, navigate]);

  const handleInspect = useCallback(
    (notification: Notification) => {
      close();
      setSelectedId(notification.notificationId);
    },
    [close]
  );

  const handleCloseDetail = useCallback(() => {
    setSelectedId(null);
  }, []);

  const badgeText = unreadCount > 99 ? '99+' : String(unreadCount);

  return (
    <div className="notif-bell">
      {/* ── Bell trigger ── */}
      <Tooltip
        content={
          unreadCount > 0
            ? `${unreadCount} notificación${unreadCount === 1 ? '' : 'es'} sin leer`
            : 'Notificaciones'
        }
        themeColor={hasUrgentUnread ? 'red' : 'info'}
        position="bottom"
        followCursor={false}
        disabled={isOpen}
      >
        <Button
          ref={triggerRef}
          type="button"
          variant="ghost"
          color="slate"
          size="xs"
          iconOnly
          circle
          className={`notif-bell__btn ${isOpen ? 'notif-bell__btn--active' : ''} ${unreadCount > 0 ? 'notif-bell__btn--has-unread' : ''
            }`}
          onClick={toggle}
          aria-label={`Notificaciones${unreadCount > 0 ? ` (${unreadCount} no leídas)` : ''}`}
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          leftIcon={<Bell size={19} className="notif-bell__bell-icon" />}
        />
      </Tooltip>

      {unreadCount > 0 && (
        <span
          className={`notif-bell__badge ${hasUrgentUnread ? 'notif-bell__badge--urgent' : ''
            }`}
          aria-hidden="true"
        >
          {badgeText}
        </span>
      )}

      {/* ── Floating panel ── */}
      {isOpen && (
        <div
          ref={panelRef}
          className="notif-panel"
          role="dialog"
          aria-label="Panel de notificaciones"
        >
          {/* Header */}
          <div className="notif-panel__head">
            <div className="notif-panel__head-top">
              <div className="notif-panel__head-brand">
                <div
                  className={`notif-panel__head-emblem ${hasUrgentUnread ? 'notif-panel__head-emblem--urgent' : ''
                    }`}
                  aria-hidden="true"
                >
                  <Bell size={16} />
                </div>

                <div className="notif-panel__title-group">
                  <div className="notif-panel__title-row">
                    <h2 className="notif-panel__title">Notificaciones</h2>
                    {unreadCount > 0 ? (
                      <ColorChip
                        label={`${unreadCount} sin leer`}
                        color={
                          hasUrgentUnread
                            ? 'var(--palette-red)'
                            : 'var(--palette-sky)'
                        }
                        variant="soft"
                        size="xs"
                        withDot
                        className="notif-panel__unread-chip"
                      />
                    ) : (
                      <ColorChip
                        label="Al día"
                        color="var(--palette-emerald)"
                        variant="soft"
                        size="xs"
                        className="notif-panel__unread-chip"
                      />
                    )}
                  </div>
                  <p className="notif-panel__subtitle">
                    Alertas y avisos recientes del sistema
                  </p>
                </div>
              </div>

              <div className="notif-panel__head-actions">
                <Tooltip
                  content="Actualizar"
                  position="bottom"
                  followCursor={false}
                  themeColor="info"
                >
                  <Button
                    type="button"
                    variant="ghost"
                    color="slate"
                    size="xs"
                    iconOnly
                    circle
                    className="notif-panel__icon-btn"
                    disabled={isLoading}
                    onClick={handleRefresh}
                    aria-label="Actualizar notificaciones"
                    leftIcon={
                      <RefreshCw
                        size={14}
                        className={isLoading ? 'notif-panel__spin' : undefined}
                      />
                    }
                  />
                </Tooltip>

                <Tooltip
                  content="Abrir centro de notificaciones"
                  position="bottom"
                  followCursor={false}
                  themeColor="primary"
                >
                  <Button
                    type="button"
                    variant="ghost"
                    color="slate"
                    size="xs"
                    iconOnly
                    circle
                    className="notif-panel__icon-btn"
                    onClick={handleExpand}
                    aria-label="Abrir página de notificaciones"
                    leftIcon={<Maximize2 size={14} />}
                  />
                </Tooltip>

                <Tooltip
                  content="Cerrar"
                  position="bottom"
                  followCursor={false}
                  themeColor="slate"
                >
                  <Button
                    type="button"
                    variant="ghost"
                    color="slate"
                    size="xs"
                    iconOnly
                    circle
                    className="notif-panel__icon-btn notif-panel__icon-btn--close"
                    onClick={close}
                    aria-label="Cerrar panel"
                    leftIcon={<X size={15} />}
                  />
                </Tooltip>
              </div>
            </div>
          </div>

          {/* Toolbar: segmented filter + mark all */}
          <div className="notif-panel__toolbar">
            <div
              className="notif-panel__segmented"
              role="tablist"
              aria-label="Filtrar notificaciones"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'all'}
                className={`notif-panel__seg-btn ${tab === 'all' ? 'notif-panel__seg-btn--active' : ''
                  }`}
                onClick={() => setTab('all')}
              >
                <Inbox size={13} aria-hidden="true" />
                <span>Todas</span>
                <span className="notif-panel__seg-count">
                  {notifications.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={tab === 'unread'}
                className={`notif-panel__seg-btn ${tab === 'unread' ? 'notif-panel__seg-btn--active' : ''
                  }`}
                onClick={() => setTab('unread')}
              >
                <MailOpen size={13} aria-hidden="true" />
                <span>No leídas</span>
                {unreadCount > 0 && (
                  <span
                    className={`notif-panel__seg-count ${hasUrgentUnread
                      ? 'notif-panel__seg-count--urgent'
                      : 'notif-panel__seg-count--accent'
                      }`}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>

            <Tooltip
              content={
                unreadCount > 0
                  ? 'Marcar todas como leídas'
                  : 'No hay pendientes por leer'
              }
              position="bottom"
              followCursor={false}
              themeColor="emerald"
            >
              <Button
                type="button"
                variant="ghost"
                color="emerald"
                size="xs"
                className="notif-panel__mark-all-btn"
                leftIcon={<CheckCheck size={13} />}
                onClick={handleReadAll}
                disabled={unreadCount === 0 || isLoading || isMarkingAll}
                isLoading={isMarkingAll}
                aria-label="Marcar todas como leídas"
              >
                Todo leído
              </Button>
            </Tooltip>
          </div>

          {/* Inline Error */}
          {error && (
            <div className="notif-panel__error-wrap">
              <Alert
                type="error"
                size="xsmall"
                message={error}
                dismissible
                onClose={clearError}
              />
            </div>
          )}

          {/* Body */}
          <div className="notif-panel__body">
            {isLoading && displayed.length === 0 ? (
              <SkeletonRows />
            ) : groups.length === 0 ? (
              <div className="notif-panel__empty-wrap">
                {tab === 'unread' ? (
                  <EmptyState
                    variant="success"
                    icon={CheckCircle2}
                    minHeight="210px"
                    message="¡Todo al día!"
                    description="No tienes notificaciones pendientes por leer."
                  />
                ) : (
                  <EmptyState
                    variant="default"
                    icon={BellOff}
                    minHeight="210px"
                    message="Sin notificaciones"
                    description="Aquí aparecerán tus próximas alertas del sistema."
                  />
                )}
              </div>
            ) : (
              groups.map(({ label, items }) => (
                <section key={label} className="notif-panel__group">
                  <div className="notif-panel__group-label">
                    <span>{label}</span>
                    <span className="notif-panel__group-count">
                      {items.length}
                    </span>
                  </div>

                  <div className="notif-panel__group-items">
                    {items.map((notification) => (
                      <NotificationBellItem
                        key={notification.notificationId}
                        notification={notification}
                        isPending={pendingIds.has(notification.notificationId)}
                        onInspect={handleInspect}
                        onMarkAsRead={handleRead}
                      />
                    ))}
                  </div>
                </section>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="notif-panel__footer">
            <Button
              type="button"
              variant="subtle"
              color="sky"
              size="sm"
              fullWidth
              className="notif-panel__footer-btn"
              rightIcon={<ArrowRight size={14} className="notif-panel__footer-arrow" />}
              onClick={handleExpand}
            >
              Ver todas las notificaciones
            </Button>
          </div>
        </div>
      )}

      {/* Detail inspection modal (reused from NotificationsPage) */}
      <NotificationDetailModal
        notification={selectedNotification}
        isMarking={
          selectedNotification
            ? pendingIds.has(selectedNotification.notificationId)
            : false
        }
        onClose={handleCloseDetail}
        onMarkAsRead={handleRead}
      />
    </div>
  );
};
