import React, { useEffect, useMemo, useState } from 'react';
import {
  AdvancedMarker,
  ControlPosition,
  Map,
  useMap
} from '@vis.gl/react-google-maps';
import { GoogleMapsOverlay } from '@deck.gl/google-maps';
import type { LayersList, PickingInfo } from '@deck.gl/core';
import {
  Layers,
  Lock,
  Map as MapIcon,
  Maximize2,
  Satellite
} from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { MapFullscreenButton } from '@/shared/presentation/components/MapOverlay/MapFullscreenButton';
import { useFullscreenContainer } from '@/shared/presentation/hooks/useFullscreenContainer';
import { useTheme } from '@/shared/presentation/context/ThemeContext';
import { FALLBACK_CENTER_ANTONIO_ANTE } from '@/shared/utils/types/IGeolocationData';
import type { GeoJsonFeature } from '../../../../domain/models/GeoJsonFeature';
import type { AffectedConnectionGeoJsonFeature } from '../../../../domain/models/HydraulicGis';
import type { ValveClosureSimulationImpact } from '../../../../domain/models/HydraulicSimulation';
import type {
  AffectedMapFocusAction,
  AffectedPolygonContext
} from '../../../../domain/models/AffectedConnectionsExplorer';
import { HydraulicGisVisualPolicy } from '../../../../domain/services/HydraulicGisVisualPolicy';
import { NodeClassifier } from '../../../../domain/services/NodeClassifier';
import type { ExplorerMapTypeId } from '../../../hooks/useAffectedConnectionsExplorerViewModel';
import { buildAffectedConnectionsMapLayers } from './layers/buildAffectedConnectionsMapLayers';
import { AffectedConnectionsMapCameraController } from './controllers/AffectedConnectionsMapCameraController';
import { SelectedAffectedConnectionCallout } from './SelectedAffectedConnectionCallout';
import styles from './ValveAffectedConnectionsModal.module.css';

interface GoogleMapsOverlayInternal {
  setMap(map: google.maps.Map | null): void;
  setProps(props: unknown): void;
  finalize(): void;
  _onDrawRaster?: () => void;
  _overlay?: {
    getProjection?: () => google.maps.MapCanvasProjection | null;
  };
}

interface ExplorerDeckOverlayProps {
  readonly layers: LayersList;
  readonly simulationImpact: ValveClosureSimulationImpact | null;
}

function buildModalMapTooltipHtml(
  info: PickingInfo,
  simulationImpact: ValveClosureSimulationImpact | null
): string | null {
  if (HydraulicGisVisualPolicy.isAffectedConnectionFeature(info.object)) {
    return HydraulicGisVisualPolicy.buildAffectedConnectionTooltipHtml(
      info.object
    );
  }
  if (HydraulicGisVisualPolicy.isHydraulicMapFeature(info.object)) {
    return HydraulicGisVisualPolicy.buildTooltipHtml(
      info.object,
      simulationImpact ?? undefined
    );
  }
  if (info.object && typeof info.object === 'object') {
    const candidate = info.object as GeoJsonFeature;
    if (NodeClassifier.isHydraulicSector(candidate)) {
      const color = HydraulicGisVisualPolicy.resolveTankPolygonHex(candidate);
      return [
        `<div style="display:flex;align-items:center;gap:6px"><span style="width:9px;height:9px;border-radius:50%;background:${color};display:inline-block"></span><strong>Polígono Tanque (DMA):</strong> ${candidate.properties.name ?? candidate.properties.code ?? ''}</div>`
      ].join('');
    }
  }
  return null;
}

const ExplorerDeckOverlay: React.FC<ExplorerDeckOverlayProps> = ({
  layers,
  simulationImpact
}) => {
  const map = useMap();
  const [overlay, setOverlay] = useState<GoogleMapsOverlay | null>(null);

  useEffect(() => {
    if (!map) return;

    const instance = new GoogleMapsOverlay({ interleaved: false });
    const internalInstance = instance as unknown as GoogleMapsOverlayInternal;

    if (typeof internalInstance._onDrawRaster === 'function') {
      const originalDrawRaster =
        internalInstance._onDrawRaster.bind(internalInstance);
      internalInstance._onDrawRaster = () => {
        const overlayView = internalInstance._overlay;
        if (overlayView && !overlayView.getProjection?.()) {
          return;
        }
        originalDrawRaster();
      };
    }

    const listener = google.maps.event.addListenerOnce(map, 'idle', () => {
      instance.setMap(map);
      setOverlay(instance);
    });

    return () => {
      google.maps.event.removeListener(listener);
      instance.setMap(null);
      instance.finalize();
    };
  }, [map]);

  useEffect(() => {
    if (!overlay) return;

    overlay.setProps({
      layers,
      getTooltip: (info: PickingInfo) => {
        const html = buildModalMapTooltipHtml(info, simulationImpact);
        if (!html) return null;
        return {
          html,
          style: {
            backgroundColor: '#1e293b',
            color: '#ffffff',
            padding: '8px 12px',
            borderRadius: '6px',
            fontFamily: 'Inter, sans-serif',
            fontSize: '12.5px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.32)',
            border: '1px solid #334155'
          }
        };
      }
    });
  }, [layers, overlay, simulationImpact]);

  return null;
};

export interface AffectedConnectionsMapPanelProps {
  readonly polygonContext: AffectedPolygonContext;
  readonly connections: readonly AffectedConnectionGeoJsonFeature[];
  readonly selectedConnection: AffectedConnectionGeoJsonFeature | null;
  readonly activeZoneCode: string | null;
  readonly focusAction: AffectedMapFocusAction;
  readonly simulationImpact: ValveClosureSimulationImpact | null;
  readonly dmaCoveragePolygons?: readonly GeoJsonFeature[];
  readonly showClosedValves: boolean;
  readonly showContextZones: boolean;
  readonly showDmaPolygons: boolean;
  readonly mapType: ExplorerMapTypeId;
  readonly loadingPolygons: boolean;
  readonly onSelectConnection: (
    connection: AffectedConnectionGeoJsonFeature
  ) => void;
  readonly onClearSelectedConnection: () => void;
  readonly onFitFullPolygon: () => void;
  readonly onToggleShowClosedValves: () => void;
  readonly onToggleShowContextZones: () => void;
  readonly onToggleShowDmaPolygons: () => void;
  readonly onChangeMapType: (mapType: ExplorerMapTypeId) => void;
  readonly onOpenInMainMap?: (
    connection: AffectedConnectionGeoJsonFeature
  ) => void;
}

/**
 * Single Responsibility right-side interactive geospatial panel inside the
 * full-screen Affected Connections modal. Renders the complete affected
 * polygon(s), closed valves, and live interactive connection pins with smooth
 * in-modal focusing and full-polygon reset.
 */
export const AffectedConnectionsMapPanel: React.FC<
  AffectedConnectionsMapPanelProps
> = ({
  polygonContext,
  connections,
  selectedConnection,
  activeZoneCode,
  focusAction,
  simulationImpact,
  dmaCoveragePolygons = [],
  showClosedValves,
  showContextZones,
  showDmaPolygons,
  mapType,
  loadingPolygons,
  onSelectConnection,
  onClearSelectedConnection,
  onFitFullPolygon,
  onToggleShowClosedValves,
  onToggleShowContextZones,
  onToggleShowDmaPolygons,
  onChangeMapType,
  onOpenInMainMap
}) => {
  const { theme } = useTheme();
  const mapId = import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID';
  const {
    containerRef: panelRef,
    isFullscreen,
    isSupported: isFullscreenSupported,
    toggleFullscreen
  } = useFullscreenContainer<HTMLElement>();

  const layers: LayersList = useMemo(
    () =>
      buildAffectedConnectionsMapLayers({
        polygonContext,
        connections,
        selectedConnection,
        activeZoneCode,
        showClosedValves,
        showContextZones,
        showDmaPolygons,
        dmaCoveragePolygons,
        onSelectConnection
      }),
    [
      polygonContext,
      connections,
      selectedConnection,
      activeZoneCode,
      showClosedValves,
      showContextZones,
      showDmaPolygons,
      dmaCoveragePolygons,
      onSelectConnection
    ]
  );

  const polygonBadgeLabel =
    polygonContext.affectedPolygons.length === 1
      ? `Polígono ${polygonContext.affectedPolygons[0].properties.code}`
      : `${polygonContext.affectedPolygons.length} polígonos en corte`;

  return (
    <section
      ref={panelRef}
      className={`${styles.panelColumn} ${styles.mapColumn}`}
      aria-label="Mapa de polígono completo y ubicación de acometidas"
    >
      <header className={styles.panelHeader}>
        <span
          className={`${styles.panelHeaderTitle} ${styles.panelHeaderTitleDanger}`}
        >
          <MapIcon size={14} />
          Mapa del Polígono Completo y Ubicación
        </span>
        <div className={styles.panelHeaderRight}>
          <span className={`${styles.countPill} ${styles.countPillDanger}`}>
            {polygonBadgeLabel}
          </span>
          <Button
            type="button"
            variant="outline"
            color="red"
            size="xs"
            leftIcon={<Maximize2 size={12} />}
            onClick={onFitFullPolygon}
            title="Encuadrar el polígono completo y todas las acometidas afectadas"
          >
            Polígono completo
          </Button>
          <MapFullscreenButton
            isFullscreen={isFullscreen}
            isSupported={isFullscreenSupported}
            onToggle={toggleFullscreen}
            variant="inline"
          />
        </div>
      </header>

      <div className={styles.mapToolbar}>
        <div className={styles.mapToolbarGroup}>
          <button
            type="button"
            className={`${styles.mapTogglePill} ${showClosedValves ? styles.mapTogglePillDangerActive : ''}`.trim()}
            onClick={onToggleShowClosedValves}
            title="Mostrar u ocultar válvulas cerradas en el borde del polígono"
          >
            <Lock size={11} />
            Válvulas ({polygonContext.closedValves.length})
          </button>

          {polygonContext.contextPolygons.length > 0 && (
            <button
              type="button"
              className={`${styles.mapTogglePill} ${showContextZones ? styles.mapTogglePillActive : ''}`.trim()}
              onClick={onToggleShowContextZones}
              title="Mostrar u ocultar polígonos vecinos como referencia geográfica"
            >
              <Layers size={11} />
              Contexto zonas
            </button>
          )}

          {dmaCoveragePolygons.length > 0 && (
            <button
              type="button"
              className={`${styles.mapTogglePill} ${showDmaPolygons ? styles.mapTogglePillActive : ''}`.trim()}
              onClick={onToggleShowDmaPolygons}
              title="Mostrar u ocultar polígonos de cobertura de tanques (DMA)"
            >
              <Layers size={11} />
              Tanques DMA
            </button>
          )}
        </div>

        <div className={styles.mapToolbarGroup}>
          <button
            type="button"
            className={`${styles.mapTogglePill} ${mapType === 'roadmap' ? styles.mapTogglePillActive : ''}`.trim()}
            onClick={() => onChangeMapType('roadmap')}
          >
            <MapIcon size={11} />
            Mapa
          </button>
          <button
            type="button"
            className={`${styles.mapTogglePill} ${mapType === 'hybrid' ? styles.mapTogglePillActive : ''}`.trim()}
            onClick={() => onChangeMapType('hybrid')}
          >
            <Satellite size={11} />
            Satélite
          </button>
        </div>
      </div>

      <div className={styles.mapViewport}>
        <Map
          key={`affected-explorer-map-${theme}`}
          id="valve-affected-connections-modal-map"
          mapId={mapId}
          mapTypeId={mapType}
          style={{ width: '100%', height: '100%' }}
          colorScheme={theme === 'dark' ? 'DARK' : 'LIGHT'}
          defaultCenter={FALLBACK_CENTER_ANTONIO_ANTE}
          defaultZoom={13}
          gestureHandling="greedy"
          disableDefaultUI={false}
          rotateControl={false}
          mapTypeControl={false}
          streetViewControl={false}
          fullscreenControl={false}
          zoomControl={true}
          zoomControlOptions={{ position: ControlPosition.RIGHT_BOTTOM }}
        >
          <AffectedConnectionsMapCameraController
            focusAction={focusAction}
            fullPolygonBounds={polygonContext.bounds}
            affectedPolygons={polygonContext.affectedPolygons}
            connections={connections}
          />

          <ExplorerDeckOverlay
            layers={layers}
            simulationImpact={simulationImpact}
          />

          {showClosedValves &&
            polygonContext.closedValves.map((valve) => (
              <AdvancedMarker
                key={`modal_closed_valve_${valve.properties.code}`}
                position={{
                  lat: valve.properties.latitude,
                  lng: valve.properties.longitude
                }}
                zIndex={115}
              >
                <div className={styles.valvePulseMarker} />
              </AdvancedMarker>
            ))}

          {selectedConnection && (
            <AdvancedMarker
              key={`modal_selected_conn_${selectedConnection.properties.cadastralKey}`}
              position={{
                lat: selectedConnection.properties.latitude,
                lng: selectedConnection.properties.longitude
              }}
              zIndex={130}
            >
              <div className={styles.pinWrapper}>
                <span className={styles.pinBadge}>
                  {selectedConnection.properties.cadastralKey}
                </span>
                <div className={styles.pinPulseRing} />
              </div>
            </AdvancedMarker>
          )}
        </Map>

        <div className={styles.mapLegendPill} aria-hidden="true">
          <span className={styles.legendItem}>
            <span className={styles.legendSwatchPoly} />
            Polígono afectado
          </span>
          <span className={styles.legendItem}>
            <span className={styles.legendSwatchConn} />
            Acometidas ({connections.length})
          </span>
          {selectedConnection && (
            <span className={styles.legendItem}>
              <span className={styles.legendSwatchSelected} />
              Ubicada
            </span>
          )}
          {showClosedValves && polygonContext.closedValves.length > 0 && (
            <span className={styles.legendItem}>
              <span className={styles.legendSwatchValve} />
              Válvula cerrada
            </span>
          )}
        </div>

        {loadingPolygons && (
          <div className={styles.mapHydratingPill}>
            Cargando polígono completo...
          </div>
        )}

        {selectedConnection && (
          <SelectedAffectedConnectionCallout
            connection={selectedConnection}
            onFocusConnection={onSelectConnection}
            onFitFullPolygon={onFitFullPolygon}
            onOpenInMainMap={onOpenInMainMap}
            onClose={onClearSelectedConnection}
          />
        )}
      </div>
    </section>
  );
};
