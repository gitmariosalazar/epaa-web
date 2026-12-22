import React, { useMemo } from 'react';
import { AlertCircle, Calendar, Clock, MinusCircle, User } from 'lucide-react';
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
import { CREATION_TIER_VISUAL_CONFIG } from './config/creationTierVisualConfig';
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
  const parsed = useMemo(() => CalendarTimeClassifier.parseDate(date), [date]);

  if (parsed.kind === 'empty') {
    return (
      <Tooltip
        position={tooltipPosition}
        themeColor="slate"
        variant="soft"
        followCursor={false}
        icon={
          <Calendar className="cac-tooltip-state-icon cac-tooltip-state-icon--slate" />
        }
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

  if (parsed.kind === 'invalid') {
    return (
      <Tooltip
        position={tooltipPosition}
        themeColor="rose"
        variant="soft"
        followCursor={false}
        icon={
          <AlertCircle className="cac-tooltip-state-icon cac-tooltip-state-icon--rose" />
        }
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

  const creationData = TimelineDateFormatter.buildCreationSnapshot(parsed.date);
  const config = CREATION_TIER_VISUAL_CONFIG[creationData.tier];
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
