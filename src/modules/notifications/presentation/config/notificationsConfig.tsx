import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowDown,
  Bell,
  CheckCircle2,
  CircleDot,
  Mail,
  MessageSquare,
  Minus,
  Smartphone,
  Wifi
} from 'lucide-react';
import type { Column } from '@/shared/presentation/components/Table/DataList';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import type { TooltipThemeColor } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import {
  CreatedAtCell,
  RelativeTimeCell
} from '@/shared/presentation/components/Timeline';
import type {
  Notification,
  NotificationChannel,
  NotificationPriority
} from '../../domain/model/Notification';

/**
 * Pure presentation configuration, visual metadata catalogs, and `DataList`
 * column definitions for the Notifications inbox.
 *
 * Clean Architecture & SOLID:
 * - SRP: Single Source of Truth for channel/priority labels, semantic palette
 *        tokens, icons, filter options, and DataList column metadata.
 * - OCP: Adding a new channel, priority, or column only extends these
 *        declarative registries without modifying row/page components.
 */

export const NOTIFICATIONS_PAGE_SIZE = 10;

export interface ChannelVisualMeta {
  label: string;
  shortLabel: string;
  color: string;
  tooltipColor: TooltipThemeColor;
  renderIcon: (size?: number) => React.ReactNode;
}

export interface PriorityVisualMeta {
  label: string;
  color: string;
  tooltipColor: TooltipThemeColor;
  pulseWhenUnread?: boolean;
  renderIcon: (size?: number) => React.ReactNode;
}

export const CHANNEL_META: Readonly<
  Record<NotificationChannel, ChannelVisualMeta>
> = {
  IN_APP: {
    label: 'En la aplicación',
    shortLabel: 'En app',
    color: 'var(--palette-blue)',
    tooltipColor: 'blue',
    renderIcon: (size = 13) => <Bell size={size} />
  },
  EMAIL: {
    label: 'Correo electrónico',
    shortLabel: 'Email',
    color: 'var(--palette-rose)',
    tooltipColor: 'rose',
    renderIcon: (size = 13) => <Mail size={size} />
  },
  SMS: {
    label: 'Mensaje SMS',
    shortLabel: 'SMS',
    color: 'var(--palette-emerald)',
    tooltipColor: 'emerald',
    renderIcon: (size = 13) => <MessageSquare size={size} />
  },
  PUSH: {
    label: 'Notificación Push',
    shortLabel: 'Push',
    color: 'var(--palette-purple)',
    tooltipColor: 'purple',
    renderIcon: (size = 13) => <Smartphone size={size} />
  },
  WHATSAPP: {
    label: 'WhatsApp',
    shortLabel: 'WhatsApp',
    color: 'var(--palette-teal)',
    tooltipColor: 'teal',
    renderIcon: (size = 13) => <Wifi size={size} />
  }
};

export const PRIORITY_META: Readonly<
  Record<NotificationPriority, PriorityVisualMeta>
> = {
  LOW: {
    label: 'Baja',
    color: 'var(--palette-slate)',
    tooltipColor: 'slate',
    renderIcon: (size = 12) => <ArrowDown size={size} />
  },
  NORMAL: {
    label: 'Normal',
    color: 'var(--palette-sky)',
    tooltipColor: 'sky',
    renderIcon: (size = 12) => <Minus size={size} />
  },
  HIGH: {
    label: 'Alta',
    color: 'var(--palette-amber)',
    tooltipColor: 'amber',
    renderIcon: (size = 12) => <AlertTriangle size={size} />
  },
  URGENT: {
    label: 'Urgente',
    color: 'var(--palette-red)',
    tooltipColor: 'red',
    pulseWhenUnread: true,
    renderIcon: (size = 12) => <AlertOctagon size={size} />
  }
};

export function getChannelMeta(channel: string): ChannelVisualMeta {
  return (
    CHANNEL_META[channel as NotificationChannel] ?? {
      label: channel || 'Sistema',
      shortLabel: channel || 'Sistema',
      color: 'var(--palette-slate)',
      tooltipColor: 'slate',
      renderIcon: (size = 13) => <Bell size={size} />
    }
  );
}

export function getPriorityMeta(priority: string): PriorityVisualMeta {
  return (
    PRIORITY_META[priority as NotificationPriority] ?? PRIORITY_META.NORMAL
  );
}

export const NOTIFICATION_CHANNEL_OPTIONS: ReadonlyArray<{
  value: NotificationChannel | '';
  label: string;
}> = [
  { value: '', label: 'Todos los canales' },
  { value: 'IN_APP', label: 'En la aplicación' },
  { value: 'EMAIL', label: 'Correo electrónico' },
  { value: 'SMS', label: 'SMS' },
  { value: 'PUSH', label: 'Push' },
  { value: 'WHATSAPP', label: 'WhatsApp' }
];

export const NOTIFICATION_PRIORITY_OPTIONS: ReadonlyArray<{
  value: NotificationPriority | '';
  label: string;
}> = [
  { value: '', label: 'Todas las prioridades' },
  { value: 'URGENT', label: 'Urgente' },
  { value: 'HIGH', label: 'Alta' },
  { value: 'NORMAL', label: 'Normal' },
  { value: 'LOW', label: 'Baja' }
];

export function formatEntityTypeLabel(entityType: string | null): string {
  if (!entityType) return '';
  return entityType
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function createNotificationColumns(): Column<Notification>[] {
  return [
    {
      id: 'title',
      header: 'Notificación',
      accessor: 'title',
      sortable: true,
      sortKey: 'title',
      filterValueGetter: (item) =>
        `${item.title} ${item.body} ${item.entityType ?? ''} ${item.entityId ?? ''}`.trim()
    },
    {
      id: 'channel',
      header: 'Canal',
      accessor: (item) => {
        const meta = getChannelMeta(item.channel);
        return (
          <ColorChip
            label={meta.shortLabel}
            color={meta.color}
            variant="soft"
            size="xs"
            icon={meta.renderIcon(12)}
          />
        );
      },
      sortable: true,
      sortKey: 'channel',
      filterValueGetter: (item) =>
        `${item.channel} ${getChannelMeta(item.channel).label}`
    },
    {
      id: 'priority',
      header: 'Prioridad',
      accessor: (item) => {
        const meta = getPriorityMeta(item.priority);
        return (
          <ColorChip
            label={meta.label}
            color={meta.color}
            variant="soft"
            size="xs"
            icon={meta.renderIcon(12)}
          />
        );
      },
      sortable: true,
      sortKey: 'priority',
      filterValueGetter: (item) =>
        `${item.priority} ${getPriorityMeta(item.priority).label}`
    },
    {
      id: 'isRead',
      header: 'Estado',
      accessor: (item) =>
        item.isRead ? (
          <ColorChip
            label="Leída"
            color="var(--palette-emerald)"
            variant="soft"
            size="xs"
            icon={<CheckCircle2 size={12} />}
          />
        ) : (
          <ColorChip
            label="No leída"
            color="var(--palette-sky)"
            variant="soft"
            size="xs"
            icon={<CircleDot size={12} />}
          />
        ),
      sortable: true,
      sortKey: 'isRead',
      filterValueGetter: (item) => (item.isRead ? 'Leída' : 'No leída')
    },
    {
      id: 'createdAt',
      header: 'Creada',
      accessor: (item) => (
        <CreatedAtCell date={item.createdAt} showSubtext={false} />
      ),
      sortable: true,
      sortKey: 'createdAt',
      filterValueGetter: (item) =>
        item.createdAt ? new Date(item.createdAt).toLocaleString('es-EC') : ''
    },
    {
      id: 'readAt',
      header: 'Lectura',
      accessor: (item) => (
        <RelativeTimeCell
          date={item.readAt}
          showExactDate={false}
          prefixLabel="Fecha de lectura"
          emptyLabel="Pendiente"
        />
      ),
      isColumnVisible: false,
      filterValueGetter: (item) =>
        item.readAt ? new Date(item.readAt).toLocaleString('es-EC') : 'Pendiente'
    }
  ];
}
