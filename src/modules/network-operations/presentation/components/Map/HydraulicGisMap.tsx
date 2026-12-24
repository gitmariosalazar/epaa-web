import React, { useEffect, useMemo, useState } from 'react';
import {
  AdvancedMarker,
  ControlPosition,
  Map,
  useMap
} from '@vis.gl/react-google-maps';
import { GoogleMapsOverlay } from '@deck.gl/google-maps';
import type { LayersList, PickingInfo } from '@deck.gl/core';
import { GeoJsonLayer, TextLayer } from '@deck.gl/layers';
import { useTheme } from '@/shared/presentation/context/ThemeContext';
import { FALLBACK_CENTER_ANTONIO_ANTE } from '@/shared/utils/types/IGeolocationData';
import type {
  GeoJsonFeature,
  GeoJsonFeatureProperties
} from '../../../domain/models/GeoJsonFeature';
import type {
  AffectedConnectionGeoJsonFeature,
  HydraulicMapFeature,
  HydraulicMapGeoJsonResponse,
  ValveAffectedConnectionsResponse
} from '../../../domain/models/HydraulicGis';
import type {
  MapDisplayMode,
  ValveClosureSimulationImpact
} from '../../../domain/models/HydraulicSimulation';
import { HydraulicGisVisualPolicy } from '../../../domain/services/HydraulicGisVisualPolicy';
import { HydraulicSimulationPolicy } from '../../../domain/services/HydraulicSimulationPolicy';
import { NodeClassifier } from '../../../domain/services/NodeClassifier';
import { NodeVisualConfigProvider } from './utils/nodeVisualConfig';
import { buildHydraulicGisLayers } from './layers/buildHydraulicGisLayers';
import { HydraulicGisCameraController } from './controllers/HydraulicGisCameraController';
import { SelectedZoneMapCallout } from './SelectedZoneMapCallout';
import { SelectedValveMapCallout } from './SelectedValveMapCallout';
import './HydraulicGisMap.css';
import { Button } from '@/shared/presentation/components/Button/Button';
import { MapFullscreenButton } from '@/shared/presentation/components/MapOverlay/MapFullscreenButton';
import { useFullscreenContainer } from '@/shared/presentation/hooks/useFullscreenContainer';

export interface HydraulicGisMapProps {
  readonly mapInstanceId?: string;
  readonly isPreviewMode?: boolean;
  readonly hideFloatingFullscreen?: boolean;
  readonly hydraulicMapData: HydraulicMapGeoJsonResponse | null;
  readonly facilityNodes: readonly GeoJsonFeature[];
  readonly dmaCoveragePolygons: readonly GeoJsonFeature[];
  readonly showTanksLayer: boolean;
  readonly showDmaCoverageLayer: boolean;
  readonly onToggleDmaCoverageLayer: () => void;
  readonly mapDisplayMode: MapDisplayMode;
  readonly onChangeMapDisplayMode: (mode: MapDisplayMode) => void;
  readonly selectedHydraulicFeature: HydraulicMapFeature | null;
  readonly selectedTankFeature: GeoJsonFeature | null;
  readonly selectedSector: string | null;
  readonly selectedDiameterMm: number | null;
  readonly simulationImpact: ValveClosureSimulationImpact;
  readonly showAffectedZonesLayer?: boolean;
  readonly onlyAffectedZones?: boolean;
  readonly affectedConnectionsData?: ValveAffectedConnectionsResponse | null;
  readonly showAffectedConnectionsOnMap?: boolean;
  readonly selectedAffectedConnection?: AffectedConnectionGeoJsonFeature | null;
  readonly onSelectHydraulicFeature: (feature: HydraulicMapFeature) => void;
  readonly onSelectTankFeature: (feature: GeoJsonFeature) => void;
  readonly onSelectAffectedConnection?: (
    feature: AffectedConnectionGeoJsonFeature
  ) => void;
  readonly onOpenAffectedConnectionsModal?: () => void;
  readonly onToggleValveClosure?: (code: string) => void;
  readonly onCloseZoneValves?: (zoneId: number) => void;
  readonly onOpenZoneValves?: (zoneId: number) => void;
  readonly onClearSelection?: () => void;
  readonly onOpenAllValves: () => void;
}

interface GoogleMapsOverlayInternal {
  setMap(map: google.maps.Map | null): void;
  setProps(props: unknown): void;
  finalize(): void;
  _onDrawRaster?: () => void;
  _overlay?: {
    getProjection?: () => google.maps.MapCanvasProjection | null;
  };
}

interface HydraulicDeckOverlayProps {
  readonly layers: LayersList;
  readonly simulationImpact: ValveClosureSimulationImpact;
}

function buildFacilityTooltipHtml(feature: GeoJsonFeature): string | null {
  if (NodeClassifier.isHydraulicSector(feature)) {
    const color = HydraulicGisVisualPolicy.resolveTankPolygonHex(feature);
    const area =
      feature.properties.areaHectares !== undefined
        ? ` | Área: ${feature.properties.areaHectares} ha`
        : '';
    return [
      `<div style="display:flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:50%;background:${color};display:inline-block"></span><strong>Polígono de Tanque (DMA):</strong> ${feature.properties.name ?? feature.properties.code ?? ''}</div>`,
      `<div style="color:${color};font-size:11px;font-weight:700;margin-top:2px">Código: ${feature.properties.code ?? 'N/A'}${area}</div>`,
      feature.properties.suppliedByTank
        ? `<div style="color:#cbd5e1;font-size:11px;margin-top:2px">Planta/Tanque: ${feature.properties.suppliedByTank}</div>`
        : '',
      feature.properties.activeConnectionsCount !== undefined
        ? `<div style="color:#94a3b8;font-size:11px;margin-top:2px">Acometidas activas: ${feature.properties.activeConnectionsCount}</div>`
        : ''
    ].join('');
  }

  const config = NodeVisualConfigProvider.getConfig(feature);
  if (!feature.properties.name) return null;
  return [
    `<strong>${config.labelPrefix} ${config.tooltipCategory}:</strong> ${feature.properties.name}`,
    feature.properties.code
      ? `<div style="color:#94a3b8;font-size:11px;margin-top:2px">Código: ${feature.properties.code}</div>`
      : ''
  ].join('');
}

const HydraulicDeckOverlay: React.FC<HydraulicDeckOverlayProps> = ({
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
        let html: string | null = null;

        if (HydraulicGisVisualPolicy.isAffectedConnectionFeature(info.object)) {
          html = HydraulicGisVisualPolicy.buildAffectedConnectionTooltipHtml(
            info.object
          );
        } else if (HydraulicGisVisualPolicy.isHydraulicMapFeature(info.object)) {
          html = HydraulicGisVisualPolicy.buildTooltipHtml(
            info.object,
            simulationImpact
          );
        } else if (info.object && typeof info.object === 'object') {
          html = buildFacilityTooltipHtml(info.object as GeoJsonFeature);
        }

        if (!html) return null;

        return {
          html,
          style: {
            backgroundColor: '#1e293b',
            color: '#ffffff',
            padding: '8px 12px',
            borderRadius: '6px',
            fontFamily: 'Inter, sans-serif',
            fontSize: '13px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.28)',
            border: '1px solid #334155'
          }
        };
      }
    });
  }, [layers, overlay, simulationImpact]);

  return null;
};

const QUICK_MODES: readonly {
  readonly value: MapDisplayMode;
  readonly label: string;
}[] = [
    { value: 'all', label: 'Todos' },
    { value: 'network_only', label: 'Solo Tanques / Plantas' },
    { value: 'zoning_only', label: 'Solo Zonificación y Válvulas' }
  ];

export const HydraulicGisMap: React.FC<HydraulicGisMapProps> = ({
  mapInstanceId,
  isPreviewMode = false,
  hideFloatingFullscreen = false,
  hydraulicMapData,
  facilityNodes,
  dmaCoveragePolygons,
  showTanksLayer,
  showDmaCoverageLayer,
  onToggleDmaCoverageLayer,
  mapDisplayMode,
  onChangeMapDisplayMode,
  selectedHydraulicFeature,
  selectedTankFeature,
  selectedSector,
  selectedDiameterMm,
  simulationImpact,
  showAffectedZonesLayer = true,
  onlyAffectedZones = false,
  affectedConnectionsData = null,
  showAffectedConnectionsOnMap = true,
  selectedAffectedConnection = null,
  onSelectHydraulicFeature,
  onSelectTankFeature,
  onSelectAffectedConnection,
  onOpenAffectedConnectionsModal,
  onToggleValveClosure,
  onCloseZoneValves,
  onOpenZoneValves,
  onClearSelection,
  onOpenAllValves
}) => {
  const { theme } = useTheme();
  const {
    containerRef: mapWrapperRef,
    isFullscreen,
    isSupported: isFullscreenSupported,
    toggleFullscreen
  } = useFullscreenContainer<HTMLDivElement>();
  const displayFlags = useMemo(
    () => HydraulicSimulationPolicy.resolveDisplayModeFlags(mapDisplayMode),
    [mapDisplayMode]
  );

  const showFacilities = displayFlags.showScadaNetwork && showTanksLayer;
  const showDma = showDmaCoverageLayer;
  const showHydraulic = displayFlags.showHydraulicGis;

  const layers: LayersList = useMemo(() => {
    const hydraulicGroups = showHydraulic
      ? buildHydraulicGisLayers({
        hydraulicMapData,
        selectedFeature: selectedHydraulicFeature,
        selectedSector,
        selectedDiameterMm,
        simulationImpact,
        showAffectedZones: showAffectedZonesLayer,
        onlyAffectedZones,
        affectedConnections: showAffectedConnectionsOnMap
          ? (affectedConnectionsData?.features ?? [])
          : [],
        selectedAffectedConnection,
        theme: theme === 'dark' ? 'dark' : 'light',
        onFeatureSelect: onSelectHydraulicFeature,
        onAffectedConnectionSelect: onSelectAffectedConnection
      })
      : { underlayLayers: [], overlayLayers: [] };

    const result: LayersList = [...hydraulicGroups.underlayLayers];

    if (showDma && dmaCoveragePolygons.length > 0) {
      const selectedTankId = selectedTankFeature?.id ?? '';
      const tankPolyTrigger = `${selectedTankId}|${dmaCoveragePolygons.length}`;

      const dmaLabels = dmaCoveragePolygons
        .map((feature) => ({
          feature,
          position: HydraulicGisVisualPolicy.computeGeometryCentroidLngLat(
            feature.geometry
          )
        }))
        .filter(
          (
            item
          ): item is {
            readonly feature: GeoJsonFeature;
            readonly position: [number, number];
          } => item.position !== null
        );

      result.push(
        new GeoJsonLayer<GeoJsonFeatureProperties>({
          id: 'gis-dma-coverage-layer',
          data: [...dmaCoveragePolygons],
          pickable: true,
          stroked: true,
          filled: true,
          extruded: false,
          lineWidthScale: 1,
          lineWidthMinPixels: 3,
          lineWidthUnits: 'pixels',
          getFillColor: (f: GeoJsonFeature) =>
            HydraulicGisVisualPolicy.getTankPolygonStyle(
              f,
              f.id === selectedTankId
            ).fillColor,
          getLineColor: (f: GeoJsonFeature) =>
            HydraulicGisVisualPolicy.getTankPolygonStyle(
              f,
              f.id === selectedTankId
            ).lineColor,
          getLineWidth: (f: GeoJsonFeature) =>
            HydraulicGisVisualPolicy.getTankPolygonStyle(
              f,
              f.id === selectedTankId
            ).lineWidth,
          updateTriggers: {
            getFillColor: [tankPolyTrigger],
            getLineColor: [tankPolyTrigger],
            getLineWidth: [tankPolyTrigger]
          },
          onClick: (info: PickingInfo) => {
            const obj = info.object as GeoJsonFeature | undefined;
            if (obj) {
              onSelectTankFeature(obj);
            }
          }
        })
      );

      if (dmaLabels.length > 0) {
        result.push(
          new TextLayer<{
            readonly feature: GeoJsonFeature;
            readonly position: [number, number];
          }>({
            id: 'gis-dma-coverage-labels-layer',
            data: dmaLabels,
            characterSet: 'auto',
            pickable: false,
            background: true,
            backgroundPadding: [8, 4],
            getBackgroundColor: (item) =>
              HydraulicGisVisualPolicy.getTankPolygonBadgeBackground(
                item.feature
              ),
            getBorderColor: (item) =>
              HydraulicGisVisualPolicy.getTankPolygonStyle(item.feature, false)
                .lineColor,
            getBorderWidth: 1.5,
            getPosition: (item): [number, number] => item.position,
            getText: (item): string =>
              `TANQUE · ${item.feature.properties.name ?? item.feature.properties.code ?? ''}`,
            getSize: 11,
            getColor: [255, 255, 255, 255],
            getTextAnchor: 'middle',
            getAlignmentBaseline: 'center',
            fontFamily: 'Inter, sans-serif',
            fontWeight: 'bold'
          })
        );
      }
    }

    if (showFacilities && facilityNodes.length > 0) {
      result.push(
        new GeoJsonLayer<GeoJsonFeatureProperties>({
          id: 'gis-facilities-layer',
          data: [...facilityNodes],
          pickable: true,
          stroked: true,
          filled: true,
          extruded: false,
          pointType: 'circle',
          lineWidthScale: 1,
          lineWidthMinPixels: 2,
          lineWidthUnits: 'pixels',
          pointRadiusMinPixels: 6,
          pointRadiusUnits: 'pixels',
          getFillColor: (f: GeoJsonFeature) =>
            NodeVisualConfigProvider.getConfig(f).fillColor,
          getLineColor: (f: GeoJsonFeature) =>
            NodeVisualConfigProvider.getConfig(f).lineColor,
          getPointRadius: (f: GeoJsonFeature) =>
            NodeVisualConfigProvider.getConfig(f).radius * 0.78,
          getLineWidth: 2.5,
          onClick: (info: PickingInfo) => {
            const obj = info.object as GeoJsonFeature | undefined;
            if (obj) {
              onSelectTankFeature(obj);
            }
          }
        }),
        new TextLayer<GeoJsonFeature>({
          id: 'gis-facilities-labels-layer',
          data: facilityNodes.filter((f) => Boolean(f.properties.name?.trim())),
          characterSet: 'auto',
          pickable: false,
          getPosition: (d: GeoJsonFeature): [number, number] =>
            d.geometry.type === 'Point' && d.geometry.coordinates.length >= 2
              ? [d.geometry.coordinates[0], d.geometry.coordinates[1]]
              : [0, 0],
          getText: (d: GeoJsonFeature): string => {
            const config = NodeVisualConfigProvider.getConfig(d);
            return config.labelPrefix
              ? `${config.labelPrefix} ${d.properties.name ?? ''}`
              : (d.properties.name ?? '');
          },
          getSize: 13,
          getColor: theme === 'dark' ? [241, 245, 249, 255] : [30, 41, 59, 255],
          getTextAnchor: 'start',
          getAlignmentBaseline: 'center',
          getPixelOffset: [14, 0],
          fontFamily: 'Inter, sans-serif',
          fontWeight: 'bold'
        })
      );
    }

    result.push(...hydraulicGroups.overlayLayers);
    return result;
  }, [
    showHydraulic,
    hydraulicMapData,
    selectedHydraulicFeature,
    selectedSector,
    selectedDiameterMm,
    simulationImpact,
    showAffectedZonesLayer,
    onlyAffectedZones,
    affectedConnectionsData,
    showAffectedConnectionsOnMap,
    selectedAffectedConnection,
    theme,
    onSelectHydraulicFeature,
    onSelectAffectedConnection,
    showDma,
    dmaCoveragePolygons,
    selectedTankFeature,
    showFacilities,
    facilityNodes,
    onSelectTankFeature
  ]);

  const mapId = import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID';

  const selectedZoneFeature =
    showHydraulic &&
      selectedHydraulicFeature &&
      HydraulicGisVisualPolicy.isZoningFeature(selectedHydraulicFeature)
      ? selectedHydraulicFeature
      : null;

  const selectedValveFeature =
    showHydraulic &&
      selectedHydraulicFeature &&
      HydraulicGisVisualPolicy.isValveFeature(selectedHydraulicFeature)
      ? selectedHydraulicFeature
      : null;

  const isSelectedValveClosed = selectedValveFeature
    ? simulationImpact.closedValveCodes.has(
      selectedValveFeature.properties.code.toUpperCase()
    )
    : false;

  const selectedZoneCentroid = useMemo<[number, number] | null>(
    () =>
      selectedZoneFeature
        ? HydraulicGisVisualPolicy.computeGeometryCentroidLngLat(
          selectedZoneFeature.geometry
        )
        : null,
    [selectedZoneFeature]
  );

  const selectedZoneAffectedInfo = useMemo(
    () =>
      selectedZoneFeature
        ? simulationImpact.affectedZones.find(
          (zone) => zone.zoneId === selectedZoneFeature.properties.zoneId
        ) ?? null
        : null,
    [selectedZoneFeature, simulationImpact.affectedZones]
  );

  const showFloatingFullscreen = !isPreviewMode && !hideFloatingFullscreen;

  return (
    <div
      ref={showFloatingFullscreen ? mapWrapperRef : undefined}
      style={{
        width: '100%',
        height: '100%',
        position: 'absolute',
        top: 0,
        left: 0
      }}
    >
      <Map
        id={mapInstanceId}
        mapId={mapId}
        style={{ width: '100%', height: '100%' }}
        colorScheme={theme === 'dark' ? 'DARK' : 'LIGHT'}
        defaultCenter={FALLBACK_CENTER_ANTONIO_ANTE}
        defaultZoom={12}
        gestureHandling="greedy"
        disableDefaultUI={false}
        rotateControl={false}
        mapTypeControl={!isPreviewMode}
        mapTypeControlOptions={{ position: ControlPosition.BOTTOM_RIGHT }}
        streetViewControl={!isPreviewMode}
        streetViewControlOptions={{ position: ControlPosition.RIGHT_BOTTOM }}
        zoomControl={true}
        zoomControlOptions={{ position: ControlPosition.RIGHT_BOTTOM }}
        fullscreenControl={false}
      >
        <HydraulicGisCameraController
          selectedHydraulicFeature={selectedHydraulicFeature}
          selectedTankFeature={selectedTankFeature}
          selectedAffectedConnection={selectedAffectedConnection}
          selectedSector={selectedSector}
          focusBbox={hydraulicMapData?.metadata.bbox ?? null}
          isPreviewMode={isPreviewMode}
        />

        <HydraulicDeckOverlay
          layers={layers}
          simulationImpact={simulationImpact}
        />

        {selectedZoneFeature && selectedZoneCentroid && (
          <AdvancedMarker
            key={`selected_zone_${selectedZoneFeature.properties.zoneId}`}
            position={{
              lat: selectedZoneCentroid[1],
              lng: selectedZoneCentroid[0]
            }}
            zIndex={135}
          >
            <SelectedZoneMapCallout
              zoneFeature={selectedZoneFeature}
              affectedZoneInfo={selectedZoneAffectedInfo}
              onCloseZoneValves={onCloseZoneValves}
              onOpenZoneValves={onOpenZoneValves}
              onClose={onClearSelection}
            />
          </AdvancedMarker>
        )}

        {selectedValveFeature && (
          <AdvancedMarker
            key={`selected_valve_callout_${selectedValveFeature.properties.code}`}
            position={{
              lat: selectedValveFeature.properties.latitude,
              lng: selectedValveFeature.properties.longitude
            }}
            zIndex={140}
          >
            <SelectedValveMapCallout
              valveFeature={selectedValveFeature}
              isClosed={isSelectedValveClosed}
              onToggleValveClosure={onToggleValveClosure}
              onClose={onClearSelection}
            />
          </AdvancedMarker>
        )}

        {showHydraulic &&
          simulationImpact.isActive &&
          simulationImpact.closedValves.map((valve) => (
            <AdvancedMarker
              key={`closed_${valve.code}`}
              position={{ lat: valve.latitude, lng: valve.longitude }}
              zIndex={120}
            >
              <div className="gis-marker-wrapper">
                <div className="gis-pulse-marker closed-valve" />
              </div>
            </AdvancedMarker>
          ))}

        {showHydraulic &&
          selectedHydraulicFeature &&
          HydraulicGisVisualPolicy.isValveFeature(selectedHydraulicFeature) &&
          !simulationImpact.closedValveCodes.has(
            selectedHydraulicFeature.properties.code.toUpperCase()
          ) && (
            <AdvancedMarker
              position={{
                lat: selectedHydraulicFeature.properties.latitude,
                lng: selectedHydraulicFeature.properties.longitude
              }}
              zIndex={110}
            >
              <div className="gis-marker-wrapper">
                <div className="gis-pulse-marker selected" />
              </div>
            </AdvancedMarker>
          )}

        {showHydraulic && selectedAffectedConnection && (
          <AdvancedMarker
            position={{
              lat: selectedAffectedConnection.properties.latitude,
              lng: selectedAffectedConnection.properties.longitude
            }}
            zIndex={115}
          >
            <div className="gis-marker-wrapper">
              <div className="gis-pulse-marker selected" />
            </div>
          </AdvancedMarker>
        )}

        {showFacilities &&
          selectedTankFeature?.geometry.type === 'Point' &&
          selectedTankFeature.geometry.coordinates.length >= 2 && (
            <AdvancedMarker
              position={{
                lat: selectedTankFeature.geometry.coordinates[1],
                lng: selectedTankFeature.geometry.coordinates[0]
              }}
              zIndex={110}
            >
              <div className="gis-marker-wrapper">
                <div className="gis-pulse-marker selected" />
              </div>
            </AdvancedMarker>
          )}
      </Map>

      {/* Selector flotante rápido arriba-izquierda (oculto en vista previa de modal) */}
      {!isPreviewMode && (
        <div
          className={`gis-mode-pill-bar ${theme === 'dark' ? 'dark' : 'light'}`}
          role="group"
          aria-label="Filtro rápido de vista GIS"
        >
          {QUICK_MODES.map((item) => (
            <Button
              key={item.value}
              type="button"
              size='xs'
              className={`gis-mode-pill ${mapDisplayMode === item.value ? 'active' : ''}`}
              onClick={() => onChangeMapDisplayMode(item.value)}
            >
              {item.label}
            </Button>
          ))}
          <span className="gis-mode-divider" aria-hidden="true" />
          <Button
            type="button"
            size='xs'
            className={`gis-mode-pill tank-poly-toggle ${showDmaCoverageLayer ? 'tank-poly-active' : ''}`}
            onClick={onToggleDmaCoverageLayer}
            title="Mostrar u ocultar polígonos de cobertura de tanques con colores diferenciados (Fucsia / Lima)"
          >
            🗺️ Polígonos Tanques ({dmaCoveragePolygons.length})
          </Button>
        </div>
      )}

      {/* Banner operativo rojo de simulación de corte activo */}
      {showHydraulic && simulationImpact.isActive && (
        <div className="gis-simulation-banner" role="status">
          <span className="gis-simulation-dot" />
          <div className="gis-simulation-text">
            <strong>CORTE:</strong>
            <span>
              {simulationImpact.closedValves.length}{' '}
              {simulationImpact.closedValves.length === 1
                ? 'válvula cerrada'
                : 'válvulas cerradas'}
            </span>
            <span>·</span>
            <span>
              {simulationImpact.affectedZones.length}{' '}
              {simulationImpact.affectedZones.length === 1
                ? 'zona afectada'
                : 'zonas afectadas'}
            </span>
            {simulationImpact.totalAffectedAreaHectares > 0 && (
              <>
                <span>·</span>
                <span>{simulationImpact.totalAffectedAreaHectares} ha</span>
              </>
            )}
            {affectedConnectionsData && (
              <>
                <span>·</span>
                <span>
                  🏠 {affectedConnectionsData.summary.totalAffectedConnections}{' '}
                  acometidas
                </span>
              </>
            )}
          </div>
          {onOpenAffectedConnectionsModal &&
            affectedConnectionsData &&
            affectedConnectionsData.summary.totalAffectedConnections > 0 && (
              <button
                type="button"
                className="gis-simulation-reset-btn"
                onClick={onOpenAffectedConnectionsModal}
              >
                Ver Acometidas
              </button>
            )}
          <button
            type="button"
            className="gis-simulation-reset-btn"
            onClick={onOpenAllValves}
          >
            Restaurar Red
          </button>
        </div>
      )}

      {showFloatingFullscreen && (
        <MapFullscreenButton
          isFullscreen={isFullscreen}
          isSupported={isFullscreenSupported}
          onToggle={toggleFullscreen}
          variant="floating"
          position="top-right"
        />
      )}
    </div>
  );
};
