import type React from 'react';
import {
  Calendar,
  CalendarClock,
  CalendarPlus,
  History,
  Sparkles
} from 'lucide-react';
import type { TooltipThemeColor } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import type { CreationTimeTier } from '../domain/CalendarTimeModels';

export interface CreationTierVisualConfig {
  readonly chipColor: string;
  readonly tooltipColor: TooltipThemeColor;
  readonly tierLabel: string;
  readonly withDot: boolean;
  readonly renderChipIcon: () => React.ReactNode;
  readonly renderTooltipIcon: () => React.ReactNode;
}

/**
 * Open/Closed visual registry mapping CreationTimeTier values to tokens,
 * icons, and calendar-accurate tier badges.
 */
export const CREATION_TIER_VISUAL_CONFIG: Record<
  CreationTimeTier,
  CreationTierVisualConfig
> = {
  new: {
    chipColor: 'var(--palette-teal)',
    tooltipColor: 'teal',
    tierLabel: 'Hoy',
    withDot: false,
    renderChipIcon: () => <Sparkles />,
    renderTooltipIcon: () => <Sparkles />
  },
  yesterday: {
    chipColor: 'var(--palette-sky)',
    tooltipColor: 'sky',
    tierLabel: 'Ayer',
    withDot: false,
    renderChipIcon: () => <CalendarPlus />,
    renderTooltipIcon: () => <CalendarPlus />
  },
  week: {
    chipColor: 'var(--palette-cyan)',
    tooltipColor: 'cyan',
    tierLabel: 'Últimos 7 días',
    withDot: false,
    renderChipIcon: () => <CalendarPlus />,
    renderTooltipIcon: () => <CalendarPlus />
  },
  month: {
    chipColor: 'var(--palette-blue)',
    tooltipColor: 'blue',
    tierLabel: 'Últimos 30 días',
    withDot: false,
    renderChipIcon: () => <Calendar />,
    renderTooltipIcon: () => <Calendar />
  },
  year: {
    chipColor: 'var(--palette-purple)',
    tooltipColor: 'purple',
    tierLabel: 'Este año',
    withDot: false,
    renderChipIcon: () => <Calendar />,
    renderTooltipIcon: () => <Calendar />
  },
  legacy: {
    chipColor: 'var(--palette-slate)',
    tooltipColor: 'slate',
    tierLabel: 'Histórico',
    withDot: false,
    renderChipIcon: () => <History />,
    renderTooltipIcon: () => <History />
  },
  future: {
    chipColor: 'var(--palette-fuchsia)',
    tooltipColor: 'fuchsia',
    tierLabel: 'Programado',
    withDot: true,
    renderChipIcon: () => null,
    renderTooltipIcon: () => <CalendarClock />
  }
};
