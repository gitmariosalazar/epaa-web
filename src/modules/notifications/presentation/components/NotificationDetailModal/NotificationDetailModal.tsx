import React from 'react';
import {
  CheckCheck,
  CheckCircle2,
  CircleDot,
  FileText,
  Fingerprint,
  Hash,
  Layers
} from 'lucide-react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { CopyableField } from '@/shared/presentation/components/CopyableField/CopyableField';
import {
  CreatedAtCell,
  RelativeTimeCell
} from '@/shared/presentation/components/Timeline';
import type { Notification } from '../../../domain/model/Notification';
import {
  formatEntityTypeLabel,
  getChannelMeta,
  getPriorityMeta
} from '../../config/notificationsConfig';
import './NotificationDetailModal.css';

export interface NotificationDetailModalProps {
  notification: Notification | null;
  isMarking: boolean;
  onClose: () => void;
  onMarkAsRead: (notificationId: string) => void;
}

/**
 * NotificationDetailModal
 *
 * Full-content inspection modal for a single notification.
 * Uses shared `Modal`, `ColorChip`, `CreatedAtCell`, `RelativeTimeCell`,
 * `CopyableField`, and `Button` components.
 *
 * SOLID:
 * - SRP: Pure detail viewer; delegates read mutation to parent callback.
 */
export const NotificationDetailModal: React.FC<NotificationDetailModalProps> = ({
  notification,
  isMarking,
  onClose,
  onMarkAsRead
}) => {
  if (!notification) return null;

  const channelMeta = getChannelMeta(notification.channel);
  const priorityMeta = getPriorityMeta(notification.priority);
  const entityLabel = formatEntityTypeLabel(notification.entityType);

  const headerColor =
    notification.priority === 'URGENT'
      ? 'pink'
      : notification.priority === 'HIGH'
        ? 'orange'
        : notification.isRead
          ? 'teal'
          : 'indigo';

  return (
    <Modal
      isOpen={Boolean(notification)}
      onClose={onClose}
      title={notification.title}
      description={`Notificación recibida vía ${channelMeta.label}`}
      icon={channelMeta.renderIcon(18)}
      headerColor={headerColor}
      size="md"
      footer={
        <div className="notif-detail__footer">
          {!notification.isRead && (
            <Button
              type="button"
              variant="primary"
              color="emerald"
              size="xs"
              leftIcon={<CheckCheck size={14} />}
              isLoading={isMarking}
              disabled={isMarking}
              onClick={() => onMarkAsRead(notification.notificationId)}
            >
              Marcar como leída
            </Button>
          )}
          <Button type="button" variant="outline" size="xs" onClick={onClose}>
            Cerrar
          </Button>
        </div>
      }
    >
      <div className="notif-detail">
        {/* Status & classification badges */}
        <div className="notif-detail__badges">
          {notification.isRead ? (
            <ColorChip
              label="Leída"
              color="var(--palette-emerald)"
              variant="soft"
              size="sm"
              icon={<CheckCircle2 size={13} />}
            />
          ) : (
            <ColorChip
              label="Pendiente de lectura"
              color="var(--palette-sky)"
              variant="soft"
              size="sm"
              withDot
              icon={<CircleDot size={13} />}
            />
          )}

          <ColorChip
            label={channelMeta.label}
            color={channelMeta.color}
            variant="soft"
            size="sm"
            icon={channelMeta.renderIcon(13)}
          />

          <ColorChip
            label={`Prioridad ${priorityMeta.label}`}
            color={priorityMeta.color}
            variant="soft"
            size="sm"
            icon={priorityMeta.renderIcon(13)}
          />
        </div>

        {/* Full message body */}
        <section className="notif-detail__message-box" aria-label="Mensaje completo">
          <div className="notif-detail__section-label">
            <FileText size={13} />
            <span>Mensaje</span>
          </div>
          <p className="notif-detail__body">{notification.body}</p>
        </section>

        {/* Timeline timestamps */}
        <div className="notif-detail__timeline-grid">
          <div className="notif-detail__meta-card">
            <span className="notif-detail__meta-label">Fecha de creación</span>
            <CreatedAtCell
              date={notification.createdAt}
              prefixLabel="Notificación creada"
              size="sm"
            />
          </div>

          <div className="notif-detail__meta-card">
            <span className="notif-detail__meta-label">Estado de lectura</span>
            <RelativeTimeCell
              date={notification.readAt}
              prefixLabel="Leída el"
              emptyLabel="Aún sin leer"
              size="sm"
            />
          </div>
        </div>

        {/* Technical traceability */}
        <div className="notif-detail__trace-grid">
          {entityLabel && (
            <div className="notif-detail__trace-item">
              <span className="notif-detail__meta-label">
                <Layers size={12} /> Módulo / Entidad
              </span>
              <span className="notif-detail__trace-value">{entityLabel}</span>
            </div>
          )}

          {notification.entityId && (
            <CopyableField
              value={notification.entityId}
              label="ID de referencia"
              labelIcon={<Hash size={12} />}
            />
          )}

          <CopyableField
            value={notification.notificationId}
            label="ID de notificación"
            labelIcon={<Fingerprint size={12} />}
          />
        </div>
      </div>
    </Modal>
  );
};
