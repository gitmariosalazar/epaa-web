import React, { useMemo } from 'react';
import {
  CheckCircle2,
  Inbox,
  MailOpen,
  RotateCcw,
  Search
} from 'lucide-react';
import { Tabs, type TabItem } from '@/shared/presentation/components/Tabs/Tabs';
import { Input } from '@/shared/presentation/components/Input/Input';
import { Select } from '@/shared/presentation/components/Input/Select';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import type {
  NotificationChannel,
  NotificationPriority
} from '../../../domain/model/Notification';
import type {
  NotificationFilters,
  NotificationMetrics,
  NotificationTab
} from '../../../domain/model/NotificationQuery';
import {
  NOTIFICATION_CHANNEL_OPTIONS,
  NOTIFICATION_PRIORITY_OPTIONS
} from '../../config/notificationsConfig';

export interface NotificationsFiltersBarProps {
  tab: NotificationTab;
  metrics: NotificationMetrics;
  filter: NotificationFilters;
  activeFilterCount: number;
  onTabChange: (tab: NotificationTab) => void;
  onSearchChange: (value: string) => void;
  onChannelChange: (value: NotificationChannel | '') => void;
  onPriorityChange: (value: NotificationPriority | '') => void;
  onClearFilters: () => void;
}

/**
 * NotificationsFiltersBar
 *
 * Anchored toolbar placed inside `PageLayout.filters`.
 * Combines shared `Tabs`, `Input`, `Select`, and `Button` components.
 *
 * SOLID:
 * - SRP: Renders inbox filter & view controls; holds zero domain state.
 * - OCP: Channel/priority options come from `notificationsConfig`.
 */
export const NotificationsFiltersBar: React.FC<
  NotificationsFiltersBarProps
> = ({
  tab,
  metrics,
  filter,
  activeFilterCount,
  onTabChange,
  onSearchChange,
  onChannelChange,
  onPriorityChange,
  onClearFilters
}) => {
  const tabs = useMemo<TabItem<NotificationTab>[]>(
    () => [
      {
        id: 'all',
        label: `Todas (${metrics.total})`,
        icon: <Inbox size={14} />
      },
      {
        id: 'unread',
        label:
          metrics.unread > 0
            ? `No leídas (${metrics.unread})`
            : 'No leídas',
        icon: <MailOpen size={14} />
      },
      {
        id: 'read',
        label: `Leídas (${metrics.read})`,
        icon: <CheckCircle2 size={14} />
      }
    ],
    [metrics.total, metrics.unread, metrics.read]
  );

  return (
    <div
      className="notif-filters-card"
      role="toolbar"
      aria-label="Filtros de la bandeja de notificaciones"
    >
      <div className="notif-filters-card__tabs">
        <Tabs<NotificationTab>
          tabs={tabs}
          activeTab={tab}
          onTabChange={onTabChange}
          className="notif-filters-tabs"
        />
      </div>

      <div className="notif-filters-card__controls">
        <div className="notif-filters-card__search">
          <Input
            size="small"
            value={filter.search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por título, mensaje o referencia..."
            leftIcon={<Search size={14} />}
            aria-label="Buscar notificaciones"
          />
        </div>

        <div className="notif-filters-card__select">
          <Select
            size="small"
            value={filter.channel}
            onChange={(e) =>
              onChannelChange(e.target.value as NotificationChannel | '')
            }
            options={NOTIFICATION_CHANNEL_OPTIONS as { value: string; label: string }[]}
            aria-label="Filtrar por canal"
          />
        </div>

        <div className="notif-filters-card__select">
          <Select
            size="small"
            value={filter.priority}
            onChange={(e) =>
              onPriorityChange(e.target.value as NotificationPriority | '')
            }
            options={NOTIFICATION_PRIORITY_OPTIONS as { value: string; label: string }[]}
            aria-label="Filtrar por prioridad"
          />
        </div>

        {activeFilterCount > 0 && (
          <Tooltip
            content={`Limpiar ${activeFilterCount} filtro(s) activo(s)`}
            position="top"
            followCursor={false}
            themeColor="warning"
          >
            <Button
              type="button"
              variant="outline"
              color="warning"
              size="xs"
              leftIcon={<RotateCcw size={13} />}
              onClick={onClearFilters}
              aria-label="Limpiar filtros"
            >
              Limpiar ({activeFilterCount})
            </Button>
          </Tooltip>
        )}
      </div>
    </div>
  );
};
