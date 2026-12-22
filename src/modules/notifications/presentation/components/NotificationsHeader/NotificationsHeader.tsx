import React from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Inbox,
  MailOpen,
  RefreshCw
} from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import type {
  NotificationMetrics,
  NotificationTab
} from '../../../domain/model/NotificationQuery';
import type { NotificationPriority } from '../../../domain/model/Notification';

export interface NotificationsHeaderProps {
  metrics: NotificationMetrics;
  activeTab: NotificationTab;
  activePriority: NotificationPriority | '';
  isLoading: boolean;
  isMarkingAll: boolean;
  onSelectTab: (tab: NotificationTab) => void;
  onFilterUrgent: () => void;
  onRefresh: () => void;
  onMarkAllAsRead: () => void;
}

/**
 * NotificationsHeader
 *
 * Anchored page header for `PageLayout.header`.
 *
 * SOLID:
 * - SRP: Renders page identity, interactive KPI summary chips, and primary
 *        inbox actions without holding business state.
 * - DIP: Emits callbacks upward to the page orchestrator.
 */
export const NotificationsHeader: React.FC<NotificationsHeaderProps> = ({
  metrics,
  activeTab,
  activePriority,
  isLoading,
  isMarkingAll,
  onSelectTab,
  onFilterUrgent,
  onRefresh,
  onMarkAllAsRead
}) => {
  const isUrgentQuickActive =
    activeTab === 'unread' && activePriority === 'URGENT';

  return (
    <header className="notif-header">
      <div className="notif-header__left">
        <div
          className={`notif-header__icon ${metrics.unread > 0 ? 'has-unread' : ''}`}
          aria-hidden="true"
        >
          <Bell size={18} />
          {metrics.unread > 0 && <span className="notif-header__icon-dot" />}
        </div>

        <div className="notif-header__titles">
          <div className="notif-header__title-line">
            <h1 className="notif-header__title">Centro de Notificaciones</h1>
            {metrics.unread > 0 && (
              <ColorChip
                label={`${metrics.unread} pendiente${metrics.unread === 1 ? '' : 's'}`}
                color="var(--palette-sky)"
                variant="soft"
                size="xs"
                withDot
                className="notif-header__unread-pill"
              />
            )}
          </div>
          <p className="notif-header__subtitle">
            Supervisa alertas del sistema, avisos operativos y seguimiento de lectura en tiempo real.
          </p>
        </div>
      </div>

      <div className="notif-header__right">
        <div className="notif-header__kpis" role="group" aria-label="Resumen de notificaciones">
          <Tooltip
            content="Ver todas las notificaciones registradas"
            position="bottom"
            followCursor={false}
            themeColor="slate"
          >
            <ColorChip
              label={`Total: ${metrics.total}`}
              color="var(--palette-slate)"
              variant={activeTab === 'all' && !activePriority ? 'outline' : 'soft'}
              size="xs"
              icon={<Inbox size={12} />}
              onClick={() => onSelectTab('all')}
            />
          </Tooltip>

          <Tooltip
            content="Filtrar notificaciones pendientes de lectura"
            position="bottom"
            followCursor={false}
            themeColor="sky"
          >
            <ColorChip
              label={`Sin leer: ${metrics.unread}`}
              color="var(--palette-sky)"
              variant={activeTab === 'unread' && !isUrgentQuickActive ? 'outline' : 'soft'}
              size="xs"
              icon={<MailOpen size={12} />}
              onClick={() => onSelectTab('unread')}
            />
          </Tooltip>

          {metrics.urgent > 0 && (
            <Tooltip
              content="Filtrar alertas urgentes sin leer"
              position="bottom"
              followCursor={false}
              themeColor="red"
            >
              <ColorChip
                label={`Prioritarias: ${metrics.urgent}`}
                color="var(--palette-red)"
                variant={isUrgentQuickActive ? 'solid' : 'soft'}
                size="xs"
                icon={<AlertTriangle size={12} />}
                onClick={onFilterUrgent}
              />
            </Tooltip>
          )}

          <Tooltip
            content="Ver notificaciones ya leídas"
            position="bottom"
            followCursor={false}
            themeColor="emerald"
          >
            <ColorChip
              label={`Leídas: ${metrics.read}`}
              color="var(--palette-emerald)"
              variant={activeTab === 'read' ? 'outline' : 'soft'}
              size="xs"
              icon={<CheckCircle2 size={12} />}
              onClick={() => onSelectTab('read')}
            />
          </Tooltip>
        </div>

        <div className="notif-header__actions">
          <Tooltip
            content="Actualizar bandeja"
            position="bottom"
            followCursor={false}
            themeColor="info"
          >
            <Button
              type="button"
              variant="outline"
              size="xs"
              iconOnly
              onClick={onRefresh}
              disabled={isLoading}
              leftIcon={
                <RefreshCw
                  size={14}
                  className={isLoading ? 'notif-spin' : undefined}
                />
              }
              aria-label="Actualizar notificaciones"
            />
          </Tooltip>

          <Tooltip
            content={
              metrics.unread > 0
                ? `Marcar ${metrics.unread} notificación(es) como leídas`
                : 'Todas las notificaciones ya están leídas'
            }
            position="bottom"
            followCursor={false}
            themeColor="success"
          >
            <Button
              type="button"
              variant="primary"
              color="primary"
              size="xs"
              leftIcon={<CheckCheck size={14} />}
              onClick={onMarkAllAsRead}
              disabled={metrics.unread === 0 || isLoading || isMarkingAll}
              isLoading={isMarkingAll}
              aria-label="Marcar todas como leídas"
            >
              Marcar todo leído
            </Button>
          </Tooltip>
        </div>
      </div>
    </header>
  );
};
