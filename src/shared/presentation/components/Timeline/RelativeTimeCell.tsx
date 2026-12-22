import React, { useMemo } from 'react';
import { FiAlertCircle, FiClock, FiMinusCircle } from 'react-icons/fi';
import {
  ColorChip,
  type ColorChipProps
} from '@/shared/presentation/components/chip/ColorChip';
import {
  Tooltip,
  type TooltipPosition
} from '@/shared/presentation/components/common/Tooltip/Tooltip';
import { CalendarTimeClassifier } from './domain/CalendarTimeClassifier';
import { TimelineDateFormatter } from './application/TimelineDateFormatter';
import { RELATIVE_TIME_VISUAL_CONFIG } from './config/relativeTimeVisualConfig';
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
  const parsed = useMemo(() => CalendarTimeClassifier.parseDate(date), [date]);

  if (parsed.kind === 'empty') {
    return (
      <Tooltip
        position={tooltipPosition}
        themeColor="slate"
        variant="soft"
        followCursor={false}
        content={
          <span
            className="rtc-tooltip-content rtc-tooltip-content--compact"
            style={
              { '--rtc-accent': 'var(--palette-slate)' } as React.CSSProperties
            }
          >
            <span className="rtc-tooltip-header">
              <span className="rtc-tooltip-title-group">
                <span className="rtc-tooltip-icon-badge">
                  <FiClock />
                </span>
                <span className="rtc-tooltip-eyebrow">{prefixLabel}</span>
              </span>
            </span>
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

  if (parsed.kind === 'invalid') {
    return (
      <Tooltip
        position={tooltipPosition}
        themeColor="rose"
        variant="soft"
        followCursor={false}
        content={
          <span
            className="rtc-tooltip-content rtc-tooltip-content--compact"
            style={
              { '--rtc-accent': 'var(--palette-rose)' } as React.CSSProperties
            }
          >
            <span className="rtc-tooltip-header">
              <span className="rtc-tooltip-title-group">
                <span className="rtc-tooltip-icon-badge">
                  <FiAlertCircle />
                </span>
                <span className="rtc-tooltip-eyebrow">{prefixLabel}</span>
              </span>
              <span className="rtc-tooltip-tier">Inválida</span>
            </span>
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

  const timeData = TimelineDateFormatter.buildRelativeSnapshot(parsed.date);
  const config = RELATIVE_TIME_VISUAL_CONFIG[timeData.status];

  const tooltipContent = (
    <span
      className="rtc-tooltip-content"
      style={{ '--rtc-accent': config.chipColor } as React.CSSProperties}
    >
      <span className="rtc-tooltip-header">
        <span className="rtc-tooltip-title-group">
          <span className="rtc-tooltip-icon-badge" aria-hidden="true">
            {config.renderTooltipIcon()}
          </span>
          <span className="rtc-tooltip-eyebrow">{prefixLabel}</span>
        </span>
        <span className="rtc-tooltip-tier">{config.tierLabel}</span>
      </span>

      <span className="rtc-tooltip-body">
        <span className="rtc-tooltip-date">{timeData.fullDate}</span>
        <span className="rtc-tooltip-footer">
          <span className="rtc-tooltip-time">
            <FiClock className="rtc-tooltip-time-icon" aria-hidden="true" />
            {timeData.fullTime}
          </span>
          <span className="rtc-tooltip-relative">{timeData.relativeLabel}</span>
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
