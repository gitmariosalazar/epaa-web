import React from 'react';
import { Maximize, Minimize } from 'lucide-react';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import styles from './MapFullscreenButton.module.css';

export type MapFullscreenButtonVariant = 'floating' | 'inline';
export type MapFullscreenButtonPosition =
  | 'top-right'
  | 'top-left'
  | 'bottom-right'
  | 'bottom-left';

export interface MapFullscreenButtonProps {
  readonly isFullscreen: boolean;
  readonly isSupported?: boolean;
  readonly onToggle: () => void | Promise<void>;
  readonly variant?: MapFullscreenButtonVariant;
  readonly position?: MapFullscreenButtonPosition;
  readonly showLabel?: boolean;
  readonly enterLabel?: string;
  readonly exitLabel?: string;
  readonly className?: string;
}

const POSITION_CLASS: Record<MapFullscreenButtonPosition, string> = {
  'top-right': styles.posTopRight,
  'top-left': styles.posTopLeft,
  'bottom-right': styles.posBottomRight,
  'bottom-left': styles.posBottomLeft
};

/**
 * Reusable container-fullscreen toggle button for any map, dashboard or chart.
 * Replaces Google Maps' native fullscreenControl so all floating overlays,
 * legends, filters and side panels stay visible in fullscreen mode (SRP + OCP).
 */
export const MapFullscreenButton: React.FC<MapFullscreenButtonProps> = ({
  isFullscreen,
  isSupported = true,
  onToggle,
  variant = 'floating',
  position = 'top-right',
  showLabel = false,
  enterLabel = 'Pantalla completa (con leyendas y filtros)',
  exitLabel = 'Salir de pantalla completa (Esc)',
  className = ''
}) => {
  if (!isSupported) {
    return null;
  }

  const label = isFullscreen ? exitLabel : enterLabel;
  const tooltipPosition = position.startsWith('bottom') ? 'top' : 'bottom';

  const button = (
    <Tooltip content={label} position={tooltipPosition} followCursor={false}>
      <button
        type="button"
        className={[
          styles.button,
          variant === 'floating' ? styles.floatingButton : styles.inlineButton,
          isFullscreen ? styles.active : '',
          showLabel ? styles.withLabel : '',
          className
        ]
          .filter(Boolean)
          .join(' ')}
        onClick={() => {
          void onToggle();
        }}
        aria-pressed={isFullscreen}
        aria-label={label}
      >
        {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
        {showLabel && (
          <span>{isFullscreen ? 'Salir' : 'Pantalla completa'}</span>
        )}
      </button>
    </Tooltip>
  );

  if (variant === 'inline') {
    return button;
  }

  return (
    <div className={`${styles.floatingAnchor} ${POSITION_CLASS[position]}`}>
      {button}
    </div>
  );
};
