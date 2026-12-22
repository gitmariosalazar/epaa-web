import React, { useMemo } from 'react';
import {
  AlertCircle,
  Calendar,
  CalendarClock,
  CalendarPlus,
  Clock,
  History,
  MinusCircle,
  Sparkles,
  User
} from 'lucide-react';
import {
  ColorChip,
  type ColorChipProps
} from '@/shared/presentation/components/chip/ColorChip';
import {
  Tooltip,
  type TooltipPosition,
  type TooltipThemeColor
} from '@/shared/presentation/components/common/Tooltip/Tooltip';
import './CreatedAtCell.css';

export interface CreatedAtCellProps {
  /** Fecha de creación (Date, string ISO o timestamp compatible) */
  date?: Date | string | null;
  /** Usuario o autor que creó el registro (opcional, mostrado en tooltip y opcionalmente en subtexto) */
  createdBy?: string | null;
  /** Muestra la línea secundaria con hora y antigüedad (default: true) */
  showSubtext?: boolean;
  /** Muestra la hora de creación en el subtexto (default: true) */
  showTime?: boolean;
  /** Muestra la antigüedad relativa en el subtexto (default: true) */
  showRelativeAge?: boolean;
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

type CreationTier = 'new' | 'week' | 'month' | 'year' | 'legacy' | 'future';

interface TierVisualConfig {
  chipColor: string;
  tooltipColor: TooltipThemeColor;
  tierLabel: string;
  withDot: boolean;
  renderChipIcon: () => React.ReactNode;
  renderTooltipIcon: () => React.ReactNode;
}

const TIER_CONFIG: Record<CreationTier, TierVisualConfig> = {
  new: {
    chipColor: 'var(--palette-teal)',
    tooltipColor: 'teal',
    tierLabel: 'Recién creado',
    withDot: false,
    renderChipIcon: () => <Sparkles />,
    renderTooltipIcon: () => <Sparkles />
  },
  week: {
    chipColor: 'var(--palette-cyan)',
    tooltipColor: 'cyan',
    tierLabel: 'Esta semana',
    withDot: false,
    renderChipIcon: () => <CalendarPlus />,
    renderTooltipIcon: () => <CalendarPlus />
  },
  month: {
    chipColor: 'var(--palette-blue)',
    tooltipColor: 'blue',
    tierLabel: 'Este mes',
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

// Formateadores reutilizables para máximo rendimiento en tablas grandes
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

const formatDetailedAge = (created: Date, now: Date): string => {
  const diffMs = now.getTime() - created.getTime();
  if (diffMs < -60_000) return 'Fecha futura';
  if (diffMs < 60_000) return 'Menos de 1 minuto';

  const totalMinutes = Math.floor(diffMs / 60_000);
  if (totalMinutes < 60) {
    return `${totalMinutes} ${totalMinutes === 1 ? 'minuto' : 'minutos'}`;
  }

  const totalHours = Math.floor(totalMinutes / 60);
  if (totalHours < 24) {
    return `${totalHours} ${totalHours === 1 ? 'hora' : 'horas'}`;
  }

  const totalDays = Math.floor(totalHours / 24);
  if (totalDays < 30) {
    return `${totalDays} ${totalDays === 1 ? 'día' : 'días'}`;
  }

  let years = now.getFullYear() - created.getFullYear();
  let months = now.getMonth() - created.getMonth();
  if (now.getDate() < created.getDate()) {
    months -= 1;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years <= 0) {
    const safeMonths = Math.max(1, months);
    return `${safeMonths} ${safeMonths === 1 ? 'mes' : 'meses'}`;
  }

  const yearPart = `${years} ${years === 1 ? 'año' : 'años'}`;
  if (months > 0) {
    return `${yearPart} y ${months} ${months === 1 ? 'mes' : 'meses'}`;
  }
  return yearPart;
};

interface ComputedCreationData {
  tier: CreationTier;
  chipLabel: string;
  relativeAge: string;
  detailedAge: string;
  compactTime: string;
  fullDate: string;
  fullTime: string;
  isoString: string;
}

const computeCreationData = (parsedDate: Date): ComputedCreationData => {
  const now = new Date();
  const diffInSeconds = Math.floor(
    (parsedDate.getTime() - now.getTime()) / 1000
  );
  const absSeconds = Math.abs(diffInSeconds);
  const isFuture = diffInSeconds > 60;

  let relativeText = '';
  let tier: CreationTier = 'legacy';

  if (absSeconds < 60) {
    relativeText = diffInSeconds > 0 ? 'En un momento' : 'Hace un momento';
    tier = 'new';
  } else if (absSeconds < 3600) {
    const minutes = Math.round(diffInSeconds / 60);
    relativeText = RELATIVE_FORMATTER.format(minutes, 'minute');
    tier = isFuture ? 'future' : 'new';
  } else if (absSeconds < 86400) {
    const hours = Math.round(diffInSeconds / 3600);
    relativeText = RELATIVE_FORMATTER.format(hours, 'hour');
    tier = isFuture ? 'future' : 'new';
  } else if (absSeconds < 2592000) {
    const days = Math.round(diffInSeconds / 86400);
    relativeText = RELATIVE_FORMATTER.format(days, 'day');
    if (isFuture) {
      tier = 'future';
    } else {
      tier = Math.abs(days) <= 7 ? 'week' : 'month';
    }
  } else if (absSeconds < 31536000) {
    const months = Math.round(diffInSeconds / 2592000);
    relativeText = RELATIVE_FORMATTER.format(months, 'month');
    tier = isFuture ? 'future' : 'year';
  } else {
    const years = Math.round(diffInSeconds / 31536000);
    relativeText = RELATIVE_FORMATTER.format(years, 'year');
    tier = isFuture ? 'future' : 'legacy';
  }

  return {
    tier,
    chipLabel: COMPACT_DATE_FORMATTER.format(parsedDate),
    relativeAge: capitalize(relativeText),
    detailedAge: formatDetailedAge(parsedDate, now),
    compactTime: COMPACT_TIME_FORMATTER.format(parsedDate),
    fullDate: capitalize(FULL_DATE_FORMATTER.format(parsedDate)),
    fullTime: FULL_TIME_FORMATTER.format(parsedDate),
    isoString: parsedDate.toISOString()
  };
};

export const CreatedAtCell: React.FC<CreatedAtCellProps> = ({
  date,
  createdBy,
  showSubtext = true,
  showTime = true,
  showRelativeAge = true,
  prefixLabel = 'Fecha de creación',
  size = 'xs',
  variant = 'soft',
  tooltipPosition = 'top',
  emptyLabel = 'Sin fecha',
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
        icon={<Calendar className="cac-tooltip-state-icon cac-tooltip-state-icon--slate" />}
        content={
          <span className="cac-tooltip-content">
            <span className="cac-tooltip-eyebrow">{prefixLabel}</span>
            <span className="cac-tooltip-note">
              No existe una fecha de creación registrada.
            </span>
          </span>
        }
      >
        <div className={`cac-container cac-container--empty ${className}`}>
          <ColorChip
            label={emptyLabel}
            color="var(--palette-slate)"
            variant="ghost"
            size={size}
            icon={<MinusCircle />}
            className="cac-chip cac-chip--empty"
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
        icon={<AlertCircle className="cac-tooltip-state-icon cac-tooltip-state-icon--rose" />}
        content={
          <span className="cac-tooltip-content">
            <span className="cac-tooltip-eyebrow">{prefixLabel}</span>
            <span className="cac-tooltip-note">
              El formato de la fecha recibida no es válido.
            </span>
          </span>
        }
      >
        <div className={`cac-container cac-container--invalid ${className}`}>
          <ColorChip
            label="Fecha inválida"
            color="var(--palette-rose)"
            variant="soft"
            size={size}
            icon={<AlertCircle />}
            className="cac-chip cac-chip--invalid"
          />
        </div>
      </Tooltip>
    );
  }

  const creationData = computeCreationData(parsedDate);
  const config = TIER_CONFIG[creationData.tier];
  const hasSubtext = showSubtext && (showTime || showRelativeAge);

  const tooltipContent = (
    <span className="cac-tooltip-content">
      <span className="cac-tooltip-header">
        <span className="cac-tooltip-eyebrow">{prefixLabel}</span>
        <span
          className="cac-tooltip-tier"
          style={{ '--cac-accent': config.chipColor } as React.CSSProperties}
        >
          {config.tierLabel}
        </span>
      </span>

      <span className="cac-tooltip-date">{creationData.fullDate}</span>

      <span className="cac-tooltip-footer">
        <span className="cac-tooltip-time">
          <Clock className="cac-tooltip-mini-icon" />
          {creationData.fullTime}
        </span>
        <span className="cac-tooltip-dot" aria-hidden="true">
          •
        </span>
        <span
          className="cac-tooltip-age"
          style={{ '--cac-accent': config.chipColor } as React.CSSProperties}
        >
          {creationData.tier === 'future'
            ? creationData.relativeAge
            : `Antigüedad: ${creationData.detailedAge}`}
        </span>
      </span>

      {createdBy && (
        <span className="cac-tooltip-author">
          <User className="cac-tooltip-mini-icon" />
          <span className="cac-tooltip-author-label">Creado por:</span>
          <span className="cac-tooltip-author-name">{createdBy}</span>
        </span>
      )}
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
          className="cac-tooltip-icon-badge"
          style={{ '--cac-accent': config.chipColor } as React.CSSProperties}
        >
          {config.renderTooltipIcon()}
        </span>
      }
      content={tooltipContent}
    >
      <div
        className={`cac-container cac-container--${creationData.tier} ${className}`}
        style={{ '--cac-accent': config.chipColor } as React.CSSProperties}
      >
        <ColorChip
          label={creationData.chipLabel}
          color={config.chipColor}
          variant={variant}
          size={size}
          withDot={config.withDot}
          icon={config.renderChipIcon()}
          className={`cac-chip cac-chip--${creationData.tier}`}
        />

        {hasSubtext && (
          <time className="cac-subtext" dateTime={creationData.isoString}>
            {showTime && (
              <span className="cac-time-part">{creationData.compactTime}</span>
            )}
            {showTime && showRelativeAge && (
              <span className="cac-subtext-sep" aria-hidden="true">
                ·
              </span>
            )}
            {showRelativeAge && (
              <span className="cac-age-part">{creationData.relativeAge}</span>
            )}
          </time>
        )}
      </div>
    </Tooltip>
  );
};
