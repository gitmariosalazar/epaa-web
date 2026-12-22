import React, { useMemo } from 'react';
import {
  FiAlertCircle,
  FiCalendar,
  FiClock,
  FiMinusCircle
} from 'react-icons/fi';
import {
  ColorChip,
  type ColorChipProps
} from '@/shared/presentation/components/chip/ColorChip';
import {
  Tooltip,
  type TooltipPosition,
  type TooltipThemeColor
} from '@/shared/presentation/components/common/Tooltip/Tooltip';
import './RelativeTimeCell.css';

export interface RelativeTimeCellProps {
  /** Fecha a formatear (Date, string ISO o timestamp compatible) */
  date?: Date | string | null;
  /** Muestra la fecha y hora exacta compacta debajo del chip (default: true) */
  showExactDate?: boolean;
  /** Etiqueta de contexto mostrada en la cabecera del tooltip */
  prefixLabel?: string;
  /** Tamaño del ColorChip (default: 'xs') */
  size?: Extract<ColorChipProps['size'], 'xs' | 'sm'>;
  /** Variante visual del ColorChip (default: 'soft') */
  variant?: Extract<ColorChipProps['variant'], 'soft' | 'outline' | 'ghost'>;
  /** Posición preferida del Tooltip (default: 'top') */
  tooltipPosition?: TooltipPosition;
  /** Texto mostrado cuando no existe fecha */
  emptyLabel?: string;
  /** Clases CSS adicionales para el contenedor */
  className?: string;
}

type TimeStatus = 'recent' | 'today' | 'week' | 'month' | 'old' | 'future';

interface StatusVisualConfig {
  chipColor: string;
  tooltipColor: TooltipThemeColor;
  tierLabel: string;
  withDot: boolean;
  renderIcon: () => React.ReactNode;
  renderTooltipIcon: () => React.ReactNode;
}

const STATUS_CONFIG: Record<TimeStatus, StatusVisualConfig> = {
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
  week: {
    chipColor: 'var(--palette-indigo)',
    tooltipColor: 'indigo',
    tierLabel: 'Esta semana',
    withDot: false,
    renderIcon: () => <FiCalendar />,
    renderTooltipIcon: () => <FiCalendar />
  },
  month: {
    chipColor: 'var(--palette-amber)',
    tooltipColor: 'amber',
    tierLabel: 'Este mes',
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

// Formateadores reutilizables (evitan instanciación repetida en tablas grandes)
const RELATIVE_FORMATTER = new Intl.RelativeTimeFormat('es', {
  numeric: 'auto'
});

const COMPACT_DATE_FORMATTER = new Intl.DateTimeFormat('es-EC', {
  day: '2-digit',
  month: 'short',
  year: 'numeric'
});

const COMPACT_TIME_FORMATTER = new Intl.DateTimeFormat('es-EC', {
  hour: '2-digit',
  minute: '2-digit'
});

const FULL_DATE_FORMATTER = new Intl.DateTimeFormat('es-EC', {
  weekday: 'long',
  day: '2-digit',
  month: 'long',
  year: 'numeric'
});

const FULL_TIME_FORMATTER = new Intl.DateTimeFormat('es-EC', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit'
});

const capitalize = (text: string): string =>
  text ? text.charAt(0).toUpperCase() + text.slice(1) : text;

interface ComputedTimeData {
  status: TimeStatus;
  relativeLabel: string;
  compactDate: string;
  compactTime: string;
  fullDate: string;
  fullTime: string;
  isoString: string;
}

const computeRelativeTime = (parsedDate: Date): ComputedTimeData => {
  const now = new Date();
  const diffInSeconds = Math.floor(
    (parsedDate.getTime() - now.getTime()) / 1000
  );
  const absSeconds = Math.abs(diffInSeconds);
  const isFuture = diffInSeconds > 60;

  let relativeText = '';
  let status: TimeStatus = 'old';

  if (absSeconds < 60) {
    relativeText = diffInSeconds > 0 ? 'En un momento' : 'Hace un momento';
    status = 'recent';
  } else if (absSeconds < 3600) {
    const minutes = Math.round(diffInSeconds / 60);
    relativeText = RELATIVE_FORMATTER.format(minutes, 'minute');
    status = isFuture ? 'future' : 'recent';
  } else if (absSeconds < 86400) {
    const hours = Math.round(diffInSeconds / 3600);
    relativeText = RELATIVE_FORMATTER.format(hours, 'hour');
    status = isFuture ? 'future' : 'today';
  } else if (absSeconds < 2592000) {
    const days = Math.round(diffInSeconds / 86400);
    relativeText = RELATIVE_FORMATTER.format(days, 'day');
    if (isFuture) {
      status = 'future';
    } else {
      status = Math.abs(days) <= 7 ? 'week' : 'month';
    }
  } else if (absSeconds < 31536000) {
    const months = Math.round(diffInSeconds / 2592000);
    relativeText = RELATIVE_FORMATTER.format(months, 'month');
    status = isFuture ? 'future' : 'old';
  } else {
    const years = Math.round(diffInSeconds / 31536000);
    relativeText = RELATIVE_FORMATTER.format(years, 'year');
    status = isFuture ? 'future' : 'old';
  }

  return {
    status,
    relativeLabel: capitalize(relativeText),
    compactDate: COMPACT_DATE_FORMATTER.format(parsedDate),
    compactTime: COMPACT_TIME_FORMATTER.format(parsedDate),
    fullDate: capitalize(FULL_DATE_FORMATTER.format(parsedDate)),
    fullTime: FULL_TIME_FORMATTER.format(parsedDate),
    isoString: parsedDate.toISOString()
  };
};

export const RelativeTimeCell: React.FC<RelativeTimeCellProps> = ({
  date,
  showExactDate = true,
  prefixLabel = 'Última actualización',
  size = 'xs',
  variant = 'soft',
  tooltipPosition = 'top',
  emptyLabel = 'Sin registro',
  className = ''
}) => {
  const parsedDate = useMemo(() => {
    if (!date) return null;
    const candidate = date instanceof Date ? date : new Date(date);
    return Number.isNaN(candidate.getTime()) ? 'invalid' : candidate;
  }, [date]);

  if (parsedDate === null) {
    return (
      <Tooltip
        position={tooltipPosition}
        themeColor="slate"
        variant="soft"
        followCursor={false}
        icon={<FiClock className="rtc-tooltip-state-icon rtc-tooltip-state-icon--slate" />}
        content={
          <span className="rtc-tooltip-content">
            <span className="rtc-tooltip-eyebrow">{prefixLabel}</span>
            <span className="rtc-tooltip-note">
              No existe una fecha registrada.
            </span>
          </span>
        }
      >
        <div className={`rtc-container rtc-container--empty ${className}`}>
          <ColorChip
            label={emptyLabel}
            color="var(--palette-slate)"
            variant="ghost"
            size={size}
            icon={<FiMinusCircle />}
            className="rtc-chip rtc-chip--empty"
          />
        </div>
      </Tooltip>
    );
  }

  if (parsedDate === 'invalid') {
    return (
      <Tooltip
        position={tooltipPosition}
        themeColor="rose"
        variant="soft"
        followCursor={false}
        icon={<FiAlertCircle className="rtc-tooltip-state-icon rtc-tooltip-state-icon--rose" />}
        content={
          <span className="rtc-tooltip-content">
            <span className="rtc-tooltip-eyebrow">{prefixLabel}</span>
            <span className="rtc-tooltip-note">
              El formato de la fecha recibida no es válido.
            </span>
          </span>
        }
      >
        <div className={`rtc-container rtc-container--invalid ${className}`}>
          <ColorChip
            label="Fecha inválida"
            color="var(--palette-rose)"
            variant="soft"
            size={size}
            icon={<FiAlertCircle />}
            className="rtc-chip rtc-chip--invalid"
          />
        </div>
      </Tooltip>
    );
  }

  const timeData = computeRelativeTime(parsedDate);
  const config = STATUS_CONFIG[timeData.status];

  const tooltipContent = (
    <span className="rtc-tooltip-content">
      <span className="rtc-tooltip-header">
        <span className="rtc-tooltip-eyebrow">{prefixLabel}</span>
        <span
          className="rtc-tooltip-tier"
          style={{ '--rtc-accent': config.chipColor } as React.CSSProperties}
        >
          {config.tierLabel}
        </span>
      </span>
      <span className="rtc-tooltip-date">{timeData.fullDate}</span>
      <span className="rtc-tooltip-footer">
        <span className="rtc-tooltip-time">
          <FiClock className="rtc-tooltip-time-icon" />
          {timeData.fullTime}
        </span>
        <span className="rtc-tooltip-dot" aria-hidden="true">
          •
        </span>
        <span
          className="rtc-tooltip-relative"
          style={{ '--rtc-accent': config.chipColor } as React.CSSProperties}
        >
          {timeData.relativeLabel}
        </span>
      </span>
    </span>
  );

  return (
    <Tooltip
      position={tooltipPosition}
      themeColor={config.tooltipColor}
      variant="soft"
      followCursor={false}
      icon={
        <span
          className="rtc-tooltip-icon-badge"
          style={{ '--rtc-accent': config.chipColor } as React.CSSProperties}
        >
          {config.renderTooltipIcon()}
        </span>
      }
      content={tooltipContent}
    >
      <div
        className={`rtc-container rtc-container--${timeData.status} ${className}`}
        style={{ '--rtc-accent': config.chipColor } as React.CSSProperties}
      >
        <ColorChip
          label={timeData.relativeLabel}
          color={config.chipColor}
          variant={variant}
          size={size}
          withDot={config.withDot}
          icon={config.renderIcon()}
          className={`rtc-chip rtc-chip--${timeData.status}`}
        />

        {showExactDate && (
          <time className="rtc-exact-date" dateTime={timeData.isoString}>
            <span className="rtc-date-part">{timeData.compactDate}</span>
            <span className="rtc-date-sep" aria-hidden="true">
              ·
            </span>
            <span className="rtc-time-part">{timeData.compactTime}</span>
          </time>
        )}
      </div>
    </Tooltip>
  );
};
