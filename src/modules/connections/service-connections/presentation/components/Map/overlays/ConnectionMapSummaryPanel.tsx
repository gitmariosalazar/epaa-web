import React from 'react';
import { Compass, Eye, EyeOff } from 'lucide-react';
import type { ConnectionMapMetricsSnapshot } from '../../../../domain/models/ConnectionMapLegend';
import { CollapsibleMapOverlayPanel } from '@/shared/presentation/components/MapOverlay/CollapsibleMapOverlayPanel';
import { MapFullscreenButton } from '@/shared/presentation/components/MapOverlay/MapFullscreenButton';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import styles from './ConnectionMapSummaryPanel.module.css';

export interface ConnectionMapSummaryPanelProps {
  readonly metrics: ConnectionMapMetricsSnapshot;
  readonly currentZoom: number;
  readonly isExpanded: boolean;
  readonly isFullMapMode: boolean;
  readonly isFullscreen?: boolean;
  readonly isFullscreenSupported?: boolean;
  readonly onToggle: () => void;
  readonly onToggleFullMapMode: () => void;
  readonly onToggleFullscreen?: () => void | Promise<void>;
}

const TOOLTIP_ZOOM_THRESHOLD = 17;

/**
 * Presentation component dedicated exclusively to displaying real-time
 * spatial viewport telemetry and the one-click "Mapa Total" toggle
 * over the Service Connections Map (SRP).
 */
export const ConnectionMapSummaryPanel: React.FC<
  ConnectionMapSummaryPanelProps
> = ({
  metrics,
  currentZoom,
  isExpanded,
  isFullMapMode,
  isFullscreen = false,
  isFullscreenSupported = false,
  onToggle,
  onToggleFullMapMode,
  onToggleFullscreen
}) => {
  const roundedZoom = Math.round(currentZoom * 10) / 10;
  const hoverTooltipsActive = currentZoom >= TOOLTIP_ZOOM_THRESHOLD;

  return (
    <div className={styles.summaryWrapper}>
      <CollapsibleMapOverlayPanel
        title="Vista Geográfica"
        icon={<Compass size={15} />}
        isExpanded={isExpanded}
        onToggle={onToggle}
        className={
          isExpanded ? styles.panelExpanded : styles.panelMinimized
        }
        bodyClassName={styles.panelBody}
        minimizedSummary={`${metrics.visibleInViewportCount.toLocaleString()} vis.`}
        expandLabel="Maximizar resumen geográfico"
        collapseLabel="Minimizar resumen geográfico"
        headerActions={
          <>
            <Tooltip
              content={
                isFullMapMode
                  ? 'Restaurar leyenda y panel sobre el mapa'
                  : 'Minimizar paneles para ver el mapa completo'
              }
              position="bottom"
              followCursor={false}
            >
              <button
                type="button"
                className={`${styles.fullMapButton} ${isFullMapMode ? styles.fullMapButtonActive : ''}`}
                onClick={onToggleFullMapMode}
                aria-label={
                  isFullMapMode
                    ? 'Mostrar paneles del mapa'
                    : 'Modo mapa total'
                }
              >
                {isFullMapMode ? <Eye size={13} /> : <EyeOff size={13} />}
                <span>{isFullMapMode ? 'Paneles' : 'Mapa Total'}</span>
              </button>
            </Tooltip>
            {onToggleFullscreen && (
              <MapFullscreenButton
                isFullscreen={isFullscreen}
                isSupported={isFullscreenSupported}
                onToggle={onToggleFullscreen}
                variant="inline"
              />
            )}
          </>
        }
      >
        <div className={styles.statRow}>
          <span className={styles.statLabel}>Georreferenciadas</span>
          <span className={styles.statValueHighlight}>
            {metrics.georeferencedCount.toLocaleString()} /{' '}
            {metrics.totalConnections.toLocaleString()}
          </span>
        </div>
        <div className={styles.statRow}>
          <span className={styles.statLabel}>En pantalla actual</span>
          <span className={styles.statValue}>
            {metrics.visibleInViewportCount.toLocaleString()}
          </span>
        </div>
        <div className={styles.statRow}>
          <span className={styles.statLabel}>Nivel de zoom</span>
          <span className={styles.statValue}>{roundedZoom}x</span>
        </div>

        <div
          className={`${styles.zoomHint} ${hoverTooltipsActive ? styles.zoomHintActive : ''}`}
        >
          {hoverTooltipsActive
            ? 'Etiquetas rápidas activas al pasar el cursor'
            : `Acércate a zoom ≥ ${TOOLTIP_ZOOM_THRESHOLD}x para etiquetas rápidas`}
        </div>
      </CollapsibleMapOverlayPanel>
    </div>
  );
};
