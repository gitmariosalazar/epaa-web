import type React from 'react';
import { FiCalendar, FiClock } from 'react-icons/fi';
import type { TooltipThemeColor } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import type { RelativeTimeStatus } from '../domain/CalendarTimeModels';

export interface RelativeTimeVisualConfig {
  readonly chipColor: string;
  readonly tooltipColor: TooltipThemeColor;
  readonly tierLabel: string;
  readonly withDot: boolean;
  readonly renderIcon: () => React.ReactNode;
  readonly renderTooltipIcon: () => React.ReactNode;
}

/**
 * Open/Closed visual registry mapping semantic RelativeTimeStatus tiers to
 * palette tokens, tooltip colors, icons, and calendar-honest labels.
 */
export const RELATIVE_TIME_VISUAL_CONFIG: Record<
  RelativeTimeStatus,
  RelativeTimeVisualConfig
> = {
  recent: {
    chipColor: 'var(--palette-emerald)',
    tooltipColor: 'emerald',
    tierLabel: 'Reciente',
    withDot: true,
    renderIcon: () => null,
    renderTooltipIcon: () => <FiClock />
  },
  today: {
    chipColor: 'var(--palette-sky)',
    tooltipColor: 'sky',
    tierLabel: 'Hoy',
    withDot: false,
    renderIcon: () => <FiClock />,
    renderTooltipIcon: () => <FiClock />
  },
  yesterday: {
    chipColor: 'var(--palette-blue)',
    tooltipColor: 'blue',
    tierLabel: 'Ayer',
    withDot: false,
    renderIcon: () => <FiClock />,
    renderTooltipIcon: () => <FiCalendar />
  },
  week: {
    chipColor: 'var(--palette-indigo)',
    tooltipColor: 'indigo',
    tierLabel: 'Últimos 7 días',
    withDot: false,
    renderIcon: () => <FiCalendar />,
    renderTooltipIcon: () => <FiCalendar />
  },
  month: {
    chipColor: 'var(--palette-amber)',
    tooltipColor: 'amber',
    tierLabel: 'Últimos 30 días',
    withDot: false,
    renderIcon: () => <FiCalendar />,
    renderTooltipIcon: () => <FiCalendar />
  },
  old: {
    chipColor: 'var(--palette-slate)',
    tooltipColor: 'slate',
    tierLabel: 'Histórico',
    withDot: false,
    renderIcon: () => <FiCalendar />,
    renderTooltipIcon: () => <FiCalendar />
  },
  future: {
    chipColor: 'var(--palette-purple)',
    tooltipColor: 'purple',
    tierLabel: 'Programado',
    withDot: true,
    renderIcon: () => null,
    renderTooltipIcon: () => <FiCalendar />
  }
};
