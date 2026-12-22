import React, { useCallback } from 'react';
import {
  Check,
  CheckCircle2,
  CircleDot,
  Eye,
  Hash
} from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import {
  CreatedAtCell,
  RelativeTimeCell
} from '@/shared/presentation/components/Timeline';
import type { Column } from '@/shared/presentation/components/Table/DataList';
import type { Notification } from '../../../domain/model/Notification';
import {
  formatEntityTypeLabel,
  getChannelMeta,
  getPriorityMeta
} from '../../config/notificationsConfig';

export interface NotificationDataRowProps {
  notification: Notification;
  visibleColumns: Column<Notification>[];
  isPending: boolean;
  onInspect: (notification: Notification) => void;
  onMarkAsRead: (notificationId: string) => void;
}

/**
 * NotificationDataRow
 *
 * Pure presentational row rendered inside `DataList` for each notification.
 * Respects column visibility toggled from `DataList`'s Column Modal.
 *
 * SOLID:
 * - SRP: Renders one notification row with semantic badges, timestamps, and
 *        quick actions.
 * - DIP: Communicates solely via `onInspect` and `onMarkAsRead` callbacks.
 */
export const NotificationDataRow: React.FC<NotificationDataRowProps> = ({
  notification,
  visibleColumns,
  isPending,
  onInspect,
  onMarkAsRead
}) => {
  const channelMeta = getChannelMeta(notification.channel);
  const priorityMeta = getPriorityMeta(notification.priority);

  const visibleIds = new Set(
    visibleColumns.map((col, idx) =>
      col.id || (typeof col.accessor === 'string' ? String(col.accessor) : `col-${idx}`)
    )
  );

  const showChannel = visibleIds.has('channel');
  const showPriority = visibleIds.has('priority');
  const showStatus = visibleIds.has('isRead');
  const showCreatedAt = visibleIds.has('createdAt');
  const showReadAt = visibleIds.has('readAt');

  const rowGridColumns = [
    'minmax(250px, 2.5fr)',
    showChannel ? 'minmax(108px, 0.72fr)' : null,
    showPriority ? 'minmax(108px, 0.72fr)' : null,
    showStatus ? 'minmax(108px, 0.72fr)' : null,
    showCreatedAt ? 'minmax(158px, 1.05fr)' : null,
    showReadAt ? 'minmax(150px, 0.95fr)' : null,
    '92px'
  ]
    .filter(Boolean)
    .join(' ');

  const accentColor = notification.isRead
    ? channelMeta.color
    : priorityMeta.color;

  const entityLabel = formatEntityTypeLabel(notification.entityType);

  const handleRowClick = useCallback(() => {
    onInspect(notification);
  }, [notification, onInspect]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onInspect(notification);
      }
    },
    [notification, onInspect]
  );

  const handleMarkClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      if (!notification.isRead && !isPending) {
        onMarkAsRead(notification.notificationId);
      }
    },
    [notification.isRead, notification.notificationId, isPending, onMarkAsRead]
  );

  const handleInspectClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      onInspect(notification);
    },
    [notification, onInspect]
  );

  return (
    <article
      className={`notif-row ${notification.isRead ? 'notif-row--read' : 'notif-row--unread'} ${
        !notification.isRead && notification.priority === 'URGENT'
          ? 'notif-row--urgent'
          : ''
      }`}
      style={
        {
          '--notif-accent': accentColor,
          '--notif-row-cols': rowGridColumns
        } as React.CSSProperties
      }
      onClick={handleRowClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`${notification.isRead ? 'Leída' : 'No leída'}: ${notification.title}`}
    >
      {/* Column 1: Main message + icon */}
      <div className="notif-row__main">
        <div
          className="notif-row__channel-avatar"
          style={{ '--notif-channel-color': channelMeta.color } as React.CSSProperties}
          aria-hidden="true"
        >
          {channelMeta.renderIcon(16)}
          {!notification.isRead && <span className="notif-row__unread-dot" />}
        </div>

        <div className="notif-row__text">
          <div className="notif-row__title-wrap">
            <h3 className="notif-row__title">{notification.title}</h3>
            {entityLabel && (
              <span className="notif-row__entity-tag">
                <Hash size={10} />
                {entityLabel}
                {notification.entityId ? ` · ${notification.entityId}` : ''}
              </span>
            )}
          </div>
          <p className="notif-row__body">{notification.body}</p>
        </div>
      </div>

      {/* Column 2: Channel */}
      {showChannel && (
        <div className="notif-row__cell">
          <Tooltip
            content={`Canal: ${channelMeta.label}`}
            position="top"
            followCursor={false}
            themeColor={channelMeta.tooltipColor}
          >
            <ColorChip
              label={channelMeta.shortLabel}
              color={channelMeta.color}
              variant="soft"
              size="xs"
              icon={channelMeta.renderIcon(12)}
            />
          </Tooltip>
        </div>
      )}

      {/* Column 3: Priority */}
      {showPriority && (
        <div className="notif-row__cell">
          <Tooltip
            content={`Prioridad: ${priorityMeta.label}`}
            position="top"
            followCursor={false}
            themeColor={priorityMeta.tooltipColor}
          >
            <ColorChip
              label={priorityMeta.label}
              color={priorityMeta.color}
              variant="soft"
              size="xs"
              withDot={Boolean(priorityMeta.pulseWhenUnread && !notification.isRead)}
              icon={priorityMeta.renderIcon(12)}
              className={
                priorityMeta.pulseWhenUnread && !notification.isRead
                  ? 'notif-row__urgent-chip'
                  : ''
              }
            />
          </Tooltip>
        </div>
      )}

      {/* Column 4: Status */}
      {showStatus && (
        <div className="notif-row__cell">
          {notification.isRead ? (
            <Tooltip
              content="Notificación leída"
              position="top"
              followCursor={false}
              themeColor="emerald"
            >
              <ColorChip
                label="Leída"
                color="var(--palette-emerald)"
                variant="soft"
                size="xs"
                icon={<CheckCircle2 size={12} />}
              />
            </Tooltip>
          ) : (
            <Tooltip
              content="Pendiente de lectura"
              position="top"
              followCursor={false}
              themeColor="sky"
            >
              <ColorChip
                label="No leída"
                color="var(--palette-sky)"
                variant="soft"
                size="xs"
                icon={<CircleDot size={12} />}
              />
            </Tooltip>
          )}
        </div>
      )}

      {/* Column 5: CreatedAt */}
      {showCreatedAt && (
        <div className="notif-row__cell" onClick={(e) => e.stopPropagation()}>
          <CreatedAtCell
            date={notification.createdAt}
            prefixLabel="Notificación creada"
            size="xs"
          />
        </div>
      )}

      {/* Optional Column 6: ReadAt (visible when enabled in DataList column modal) */}
      {showReadAt && (
        <div className="notif-row__cell" onClick={(e) => e.stopPropagation()}>
          <RelativeTimeCell
            date={notification.readAt}
            prefixLabel="Fecha de lectura"
            emptyLabel="Pendiente"
            size="xs"
          />
        </div>
      )}

      {/* Actions */}
      <div className="notif-row__actions">
        {!notification.isRead ? (
          <Tooltip
            content="Marcar como leída"
            position="top"
            followCursor={false}
            themeColor="emerald"
          >
            <Button
              type="button"
              variant="outline"
              color="emerald"
              size="xs"
              iconOnly
              circle
              isLoading={isPending}
              disabled={isPending}
              leftIcon={<Check size={14} />}
              onClick={handleMarkClick}
              aria-label={`Marcar "${notification.title}" como leída`}
            />
          </Tooltip>
        ) : (
          <span className="notif-row__read-check" aria-hidden="true">
            <CheckCircle2 size={15} />
          </span>
        )}

        <Tooltip
          content="Ver detalle completo"
          position="top"
          followCursor={false}
          themeColor="info"
        >
          <Button
            type="button"
            variant="ghost"
            color="info"
            size="xs"
            iconOnly
            circle
            leftIcon={<Eye size={14} />}
            onClick={handleInspectClick}
            aria-label={`Ver detalle de "${notification.title}"`}
          />
        </Tooltip>
      </div>
    </article>
  );
};
