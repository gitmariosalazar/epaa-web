import React, { useCallback } from 'react';
import { Check, CheckCircle2, Hash } from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import { RelativeTimeCell } from '@/shared/presentation/components/Timeline';
import type { Notification } from '../../../domain/model/Notification';
import {
  formatEntityTypeLabel,
  getChannelMeta,
  getPriorityMeta
} from '../../config/notificationsConfig';

export interface NotificationBellItemProps {
  notification: Notification;
  isPending: boolean;
  onInspect: (notification: Notification) => void;
  onMarkAsRead: (id: string) => void;
}

/**
 * NotificationBellItem
 *
 * Pure presentational item inside the floating `NotificationBell` popover.
 *
 * SOLID:
 * - SRP: Renders one compact notification preview card with semantic channel,
 *        priority, relative timestamp, and quick mark-as-read action.
 * - DIP: Delegates inspect and read mutations via callbacks.
 */
export const NotificationBellItem: React.FC<NotificationBellItemProps> = ({
  notification,
  isPending,
  onInspect,
  onMarkAsRead
}) => {
  const channelMeta = getChannelMeta(notification.channel);
  const priorityMeta = getPriorityMeta(notification.priority);
  const entityLabel = formatEntityTypeLabel(notification.entityType);

  const accentColor = notification.isRead
    ? channelMeta.color
    : priorityMeta.color;

  const isHighlightedPriority =
    notification.priority === 'URGENT' || notification.priority === 'HIGH';

  const handleInspect = useCallback(() => {
    onInspect(notification);
  }, [notification, onInspect]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onInspect(notification);
      }
    },
    [notification, onInspect]
  );

  const handleQuickRead = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      if (!notification.isRead && !isPending) {
        onMarkAsRead(notification.notificationId);
      }
    },
    [notification.isRead, notification.notificationId, isPending, onMarkAsRead]
  );

  return (
    <div
      className={`notif-panel__item ${
        notification.isRead
          ? 'notif-panel__item--read'
          : 'notif-panel__item--unread'
      }`}
      style={{ '--notif-accent': accentColor } as React.CSSProperties}
      onClick={handleInspect}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`${notification.isRead ? 'Leída' : 'No leída'}: ${notification.title}`}
    >
      {/* Channel Avatar */}
      <div
        className="notif-panel__item-icon"
        style={
          { '--notif-channel-color': channelMeta.color } as React.CSSProperties
        }
        aria-hidden="true"
      >
        {channelMeta.renderIcon(16)}
        {!notification.isRead && <span className="notif-panel__item-dot" />}
      </div>

      {/* Content */}
      <div className="notif-panel__item-content">
        <div className="notif-panel__item-head">
          <p className="notif-panel__item-title" title={notification.title}>
            {notification.title}
          </p>
        </div>

        {notification.body && (
          <p className="notif-panel__item-body">{notification.body}</p>
        )}

        <div
          className="notif-panel__item-meta"
          onClick={(e) => e.stopPropagation()}
        >
          <RelativeTimeCell
            date={notification.createdAt}
            showExactDate={false}
            prefixLabel="Recibida"
            size="xs"
            variant="ghost"
            className="notif-panel__time-cell"
          />

          {isHighlightedPriority && (
            <ColorChip
              label={priorityMeta.label}
              color={priorityMeta.color}
              variant="soft"
              size="xs"
              icon={priorityMeta.renderIcon(10)}
              className="notif-panel__priority-chip"
            />
          )}

          {entityLabel && (
            <span className="notif-panel__entity-tag" title={entityLabel}>
              <Hash size={9} />
              {entityLabel}
            </span>
          )}
        </div>
      </div>

      {/* Quick Action */}
      <div className="notif-panel__item-action">
        {!notification.isRead ? (
          <Tooltip
            content="Marcar como leída"
            position="left"
            followCursor={false}
            themeColor="emerald"
          >
            <Button
              type="button"
              variant="ghost"
              color="emerald"
              size="xs"
              iconOnly
              circle
              className="notif-panel__quick-read-btn"
              isLoading={isPending}
              disabled={isPending}
              leftIcon={<Check size={13} />}
              onClick={handleQuickRead}
              aria-label={`Marcar "${notification.title}" como leída`}
            />
          </Tooltip>
        ) : (
          <span className="notif-panel__read-indicator" aria-hidden="true">
            <CheckCircle2 size={14} />
          </span>
        )}
      </div>
    </div>
  );
};
