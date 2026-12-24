import React, { useEffect, useMemo, useState } from 'react';
import { Map, useMap, AdvancedMarker, ControlPosition } from '@vis.gl/react-google-maps';
import { GoogleMapsOverlay } from '@deck.gl/google-maps';
import type { LayersList, PickingInfo } from '@deck.gl/core';
import { GeoJsonLayer, TextLayer } from '@deck.gl/layers';
import type {
  GeoJsonFeature,
  GeoJsonFeatureProperties,
  MapGeojsonResponse
} from '../../../domain/models/GeoJsonFeature';
import { NodeClassifier } from '../../../domain/services/NodeClassifier';
import { NetworkVisibilityPolicy } from '../../../domain/services/NetworkVisibilityPolicy';
import { NodeVisualConfigProvider } from './utils/nodeVisualConfig';
import { MapCameraController } from './controllers/MapCameraController';
import { ScadaMapFilter, type TankOption } from './ScadaMapFilter';
import { MapFullscreenButton } from '@/shared/presentation/components/MapOverlay/MapFullscreenButton';
import { useFullscreenContainer } from '@/shared/presentation/hooks/useFullscreenContainer';
import { useTheme } from '@/shared/presentation/context/ThemeContext';
import { FALLBACK_CENTER_ANTONIO_ANTE } from '@/shared/utils/types/IGeolocationData';
import './ScadaMap.css';

// Re-exports for presentation backwards-compatibility
export const isPlantNode = (f?: GeoJsonFeature | null): boolean => NodeClassifier.isPlant(f);
export const isTankNode = (f?: GeoJsonFeature | null): boolean => NodeClassifier.isTank(f);
export const isPumpNode = (f?: GeoJsonFeature | null): boolean => NodeClassifier.isPump(f);

export interface ScadaMapProps {
  geoJsonData: MapGeojsonResponse | null;
  onNodeSelect?: (node: GeoJsonFeature | null) => void;
  selectedNode?: GeoJsonFeature | null;
  selectedTankFilter?: string | null;
  onTankFilterChange?: (tankName: string | null) => void;
  showFilterControl?: boolean;
  isFilterExpanded?: boolean;
  onToggleFilterExpand?: () => void;
  hideFloatingFullscreen?: boolean;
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

interface DeckGlOverlayProps {
  layers: LayersList;
}

const DeckGlOverlay: React.FC<DeckGlOverlayProps> = ({ layers }) => {
  const map = useMap();
  const [overlay, setOverlay] = React.useState<GoogleMapsOverlay | null>(null);

  useEffect(() => {
    if (!map) return;

    const instance = new GoogleMapsOverlay({ interleaved: false });
    const internalInstance = instance as unknown as GoogleMapsOverlayInternal;

    // Workaround for deck.gl bug where it crashes on resize/draw if projection is null
    if (typeof internalInstance._onDrawRaster === 'function') {
      const originalDrawRaster = internalInstance._onDrawRaster.bind(internalInstance);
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
    if (overlay) {
      overlay.setProps({
        layers,
        getTooltip: (info: PickingInfo) => {
          const object = info.object as GeoJsonFeature | undefined;
          if (!object) return null;

          const config = NodeVisualConfigProvider.getConfig(object);
          let html = '';

          if (NodeClassifier.isHydraulicSector(object)) {
            html = `<strong>🗺️ Sector Hidráulico:</strong> ${object.properties?.name || object.properties?.code || 'Sin nombre'}`;
            if (object.properties?.code) {
              html += `<div style="color:#38bdf8;font-size:11px;margin-top:2px">Código: ${object.properties.code}</div>`;
            }
            if (object.properties?.suppliedByTank) {
              html += `<div style="color:#94a3b8;font-size:11px;margin-top:2px">Abastecido por: ${object.properties.suppliedByTank}</div>`;
            }
            const sectorMetrics: string[] = [];
            if (object.properties?.areaHectares !== undefined) {
              sectorMetrics.push(`Área: ${object.properties.areaHectares} ha`);
            }
            if (object.properties?.activeConnectionsCount !== undefined) {
              sectorMetrics.push(`Acometidas: ${object.properties.activeConnectionsCount}`);
            }
            if (object.properties?.estimatedPopulation !== undefined) {
              sectorMetrics.push(`Pob.: ${object.properties.estimatedPopulation}`);
            }
            if (sectorMetrics.length > 0) {
              html += `<div style="color:#cbd5e1;font-size:11px;margin-top:2px">${sectorMetrics.join(' | ')}</div>`;
            }
          } else if (object.properties?.nodeType === 'TRANSMISSION_LINK' || object.properties?.nodeType === 'PIPELINE') {
            html = `<strong>⚡ Línea de Impulsión / Conducción:</strong> ${object.properties.name || ''}`;
            if (object.properties.source && object.properties.destination) {
              html += `<div style="color:#f97316;font-size:12px;margin-top:2px">${object.properties.source} ➔ ${object.properties.destination}</div>`;
            }
            const details: string[] = [];
            if (object.properties.pipelineMaterial) details.push(`Mat: ${object.properties.pipelineMaterial}`);
            if (object.properties.pipelineDiameterMm) details.push(`Ø ${object.properties.pipelineDiameterMm} mm`);
            if (object.properties.distanceInMeters) details.push(`${Math.round(object.properties.distanceInMeters)} m`);
            if (details.length > 0) {
              html += `<div style="color:#94a3b8;font-size:11px;margin-top:2px">${details.join(' | ')}</div>`;
            }
          } else if (NodeClassifier.isPlant(object)) {
            html = `<strong>🏭 Planta de Tratamiento:</strong> ${object.properties?.name || 'Desconocido'}`;
            if (object.properties?.code) {
              html += `<div style="color:#94a3b8;font-size:11px;margin-top:2px">Código: ${object.properties.code}</div>`;
            }
          } else if (NodeClassifier.isTank(object)) {
            html = `<strong>🛢️ Tanque de Reserva:</strong> ${object.properties?.name || 'Desconocido'}`;
            if (object.properties?.code) {
              html += `<div style="color:#94a3b8;font-size:11px;margin-top:2px">Código: ${object.properties.code}</div>`;
            }
          } else if (NodeClassifier.isPump(object)) {
            html = `<strong>⚡ Estación de Bombeo:</strong> ${object.properties?.name || 'Desconocido'}`;
            if (object.properties?.code) {
              html += `<div style="color:#94a3b8;font-size:11px;margin-top:2px">Código: ${object.properties.code}</div>`;
            }
          } else if (object.properties?.cadastralKey) {
            html = `<strong>🏠 Acometida:</strong> ${object.properties.cadastralKey}`;
            if (object.properties.suppliedByTank) {
              html += `<div style="color:#94a3b8;font-size:11px;margin-top:2px">Abastecido por: ${object.properties.suppliedByTank}</div>`;
            }
          } else if (object.properties?.name) {
            html = `<strong>${config.tooltipCategory}:</strong> ${object.properties.name}`;
          } else {
            return null;
          }

          return {
            html,
            style: {
              backgroundColor: '#1e293b',
              color: 'white',
              padding: '8px 12px',
              borderRadius: '6px',
              fontFamily: 'Inter, sans-serif',
              fontSize: '13px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)',
              border: '1px solid #334155'
            }
          };
        }
      });
    }
  }, [layers, overlay]);

  return null;
};

export const ScadaMap: React.FC<ScadaMapProps> = ({
  geoJsonData,
  onNodeSelect,
  selectedNode,
  selectedTankFilter,
  onTankFilterChange,
  showFilterControl = true,
  isFilterExpanded,
  onToggleFilterExpand,
  hideFloatingFullscreen = false
}) => {
  const { theme } = useTheme();
  const {
    containerRef: mapWrapperRef,
    isFullscreen,
    isSupported: isFullscreenSupported,
    toggleFullscreen
  } = useFullscreenContainer<HTMLDivElement>();

  // Internal filter state for uncontrolled usage
  const [internalFilter, setInternalFilter] = useState<string | null>(null);
  const activeTankFilter = selectedTankFilter !== undefined ? selectedTankFilter : internalFilter;

  const handleFilterChange = (tank: string | null) => {
    if (onTankFilterChange) {
      onTankFilterChange(tank);
    }
    setInternalFilter(tank);
  };

  // Extraer todos los tanques y plantas disponibles con su conteo de acometidas
  const tankOptions = useMemo<TankOption[]>(
    () => NetworkVisibilityPolicy.extractTankSummaries(geoJsonData?.features),
    [geoJsonData]
  );

  // Features filtradas según el tanque/planta seleccionado (sin acometidas en vista general)
  const filteredFeatures = useMemo(
    () =>
      NetworkVisibilityPolicy.filterMapFeatures(
        geoJsonData?.features,
        activeTankFilter
      ),
    [geoJsonData, activeTankFilter]
  );

  // Estadísticas del filtro activo
  const stats = useMemo(() => {
    let connectionsCount = 0;
    let plantsCount = 0;
    let tanksCount = 0;

    filteredFeatures.forEach((f) => {
      if (NodeClassifier.isPlant(f)) plantsCount++;
      else if (NodeClassifier.isTank(f)) tanksCount++;
      else if (NodeClassifier.isConnection(f)) connectionsCount++;
    });

    const totalConnections =
      geoJsonData?.features.filter((f) => NodeClassifier.isConnection(f))
        .length || 0;

    return {
      connectionsCount,
      plantsCount,
      tanksCount,
      totalConnections
    };
  }, [filteredFeatures, geoJsonData]);

  // Encontrar la instalación abastecedora si la selección es una acometida
  const selectedTankFeature = useMemo(() => {
    if (!selectedNode || !geoJsonData) return null;
    if (selectedNode.properties?.nodeType === 'CONNECTION' && selectedNode.properties?.suppliedByTank) {
      return (
        geoJsonData.features.find(
          (f) =>
            (NodeClassifier.isTank(f) || NodeClassifier.isPlant(f)) &&
            f.properties?.name === selectedNode.properties?.suppliedByTank
        ) || null
      );
    }
    return null;
  }, [selectedNode, geoJsonData]);

  const layers: LayersList = useMemo(() => {
    if (!geoJsonData || filteredFeatures.length === 0) return [];

    // Mantener todos los polígonos visibles y dibujar el seleccionado encima de los demás
    const sectorPolygonsData = filteredFeatures
      .filter((f) => NodeClassifier.isHydraulicSector(f))
      .sort((a, b) => {
        const aSelected =
          NetworkVisibilityPolicy.resolveHydraulicSectorState(
            a,
            selectedNode,
            activeTankFilter
          ) === 'selected'
            ? 1
            : 0;
        const bSelected =
          NetworkVisibilityPolicy.resolveHydraulicSectorState(
            b,
            selectedNode,
            activeTankFilter
          ) === 'selected'
            ? 1
            : 0;
        return aSelected - bSelected;
      });
    const nodesData = filteredFeatures.filter((f) => f.geometry.type === 'Point');
    const labeledNodesData = nodesData.filter(
      (f) => Boolean(f.properties?.name?.trim())
    );
    const polygonTriggerKey = `${selectedNode?.id ?? ''}|${selectedNode?.properties?.name ?? ''}|${activeTankFilter ?? ''}`;

    return [
      // 0. Layer de Polígonos de Cobertura / Sectores Hidráulicos (debajo de nodos y etiquetas)
      new GeoJsonLayer<GeoJsonFeatureProperties>({
        id: 'scada-hydraulic-sectors-layer',
        data: sectorPolygonsData,
        pickable: true,
        stroked: true,
        filled: true,
        extruded: false,
        lineWidthScale: 1,
        lineWidthMinPixels: 1.5,
        lineWidthUnits: 'pixels',
        getFillColor: (f: GeoJsonFeature) => {
          const state = NetworkVisibilityPolicy.resolveHydraulicSectorState(
            f,
            selectedNode,
            activeTankFilter
          );
          return NodeVisualConfigProvider.getPolygonStyle(f, state).fillColor;
        },
        getLineColor: (f: GeoJsonFeature) => {
          const state = NetworkVisibilityPolicy.resolveHydraulicSectorState(
            f,
            selectedNode,
            activeTankFilter
          );
          return NodeVisualConfigProvider.getPolygonStyle(f, state).lineColor;
        },
        getLineWidth: (f: GeoJsonFeature) => {
          const state = NetworkVisibilityPolicy.resolveHydraulicSectorState(
            f,
            selectedNode,
            activeTankFilter
          );
          return NodeVisualConfigProvider.getPolygonStyle(f, state).lineWidth;
        },
        updateTriggers: {
          getFillColor: [polygonTriggerKey],
          getLineColor: [polygonTriggerKey],
          getLineWidth: [polygonTriggerKey]
        },
        onClick: (info: PickingInfo) => {
          const object = info.object as GeoJsonFeature | undefined;
          if (object && onNodeSelect) {
            onNodeSelect(object);
          } else if (onNodeSelect) {
            onNodeSelect(null);
          }
        }
      }),

      // 1. Layer de nodos/puntos (Configurado con NodeVisualConfigProvider - OCP)
      new GeoJsonLayer<GeoJsonFeatureProperties>({
        id: 'scada-network-layer',
        data: nodesData,
        pickable: true,
        stroked: true,
        filled: true,
        extruded: false,
        pointType: 'circle',
        lineWidthScale: 1,
        lineWidthMinPixels: 2,
        lineWidthUnits: 'pixels',
        pointRadiusMinPixels: 4,
        pointRadiusUnits: 'pixels',
        getFillColor: (f: GeoJsonFeature) => NodeVisualConfigProvider.getConfig(f).fillColor,
        getLineColor: (f: GeoJsonFeature) => NodeVisualConfigProvider.getConfig(f).lineColor,
        getPointRadius: (f: GeoJsonFeature) => NodeVisualConfigProvider.getConfig(f).radius,
        getLineWidth: (f: GeoJsonFeature) => NodeVisualConfigProvider.getConfig(f).lineWidth,
        onClick: (info: PickingInfo) => {
          const object = info.object as GeoJsonFeature | undefined;
          if (object && onNodeSelect) {
            onNodeSelect(object);
          } else if (onNodeSelect) {
            onNodeSelect(null);
          }
        }
      }),

      // 2. Text Layer for Labels
      new TextLayer<GeoJsonFeature>({
        id: 'scada-text-layer',
        data: labeledNodesData,
        characterSet: 'auto',
        pickable: false,
        getPosition: (d: GeoJsonFeature): [number, number] => {
          if (d.geometry.type === 'Point' && d.geometry.coordinates.length >= 2) {
            return [d.geometry.coordinates[0], d.geometry.coordinates[1]];
          }
          return [0, 0];
        },
        getText: (d: GeoJsonFeature): string => {
          const name = d.properties?.name || '';
          const config = NodeVisualConfigProvider.getConfig(d);
          if (config.labelPrefix) {
            return `${config.labelPrefix} ${name}`;
          }
          return name;
        },
        getSize: 15,
        getColor: theme === 'dark' ? [241, 245, 249, 255] : [30, 41, 59, 255],
        getAngle: 0,
        getTextAnchor: 'start',
        getAlignmentBaseline: 'center',
        getPixelOffset: [16, 0],
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'bold'
      })
    ];
  }, [geoJsonData, filteredFeatures, onNodeSelect, selectedNode, activeTankFilter, theme]);

  const mapId = import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID';

  return (
    <div
      ref={hideFloatingFullscreen ? undefined : mapWrapperRef}
      style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0 }}
    >
      <Map
        mapId={mapId}
        style={{ width: '100%', height: '100%' }}
        colorScheme={theme === 'dark' ? 'DARK' : 'LIGHT'}
        defaultCenter={FALLBACK_CENTER_ANTONIO_ANTE}
        defaultZoom={11.5}
        gestureHandling="greedy"
        disableDefaultUI={false}
        rotateControl={false}
        mapTypeControl={true}
        mapTypeControlOptions={{
          position: ControlPosition.BOTTOM_RIGHT
        }}
        streetViewControl={true}
        streetViewControlOptions={{
          position: ControlPosition.RIGHT_BOTTOM
        }}
        zoomControl={true}
        zoomControlOptions={{
          position: ControlPosition.RIGHT_BOTTOM
        }}
        fullscreenControl={false}
      >
        {/* Controlador inteligente de centrado y zoom proporcional a la red del tanque */}
        <MapCameraController
          selectedTankFilter={activeTankFilter}
          features={geoJsonData?.features || []}
          selectedNode={selectedNode}
        />

        <DeckGlOverlay layers={layers} />

        {/* Marcador animado para el nodo seleccionado */}
        {selectedNode?.geometry?.type === 'Point' && (
          <AdvancedMarker
            position={{
              lat: selectedNode.geometry.coordinates[1],
              lng: selectedNode.geometry.coordinates[0]
            }}
            zIndex={100}
          >
            <div className="marker-centering-wrapper">
              <div
                className={`heartbeat-marker ${NodeClassifier.isPlant(selectedNode)
                  ? 'plant-selected'
                  : NodeClassifier.isTank(selectedNode)
                    ? 'tank-selected'
                    : 'node-selected'
                  }`}
              />
            </div>
          </AdvancedMarker>
        )}

        {/* Marcador animado para el tanque abastecedor */}
        {selectedTankFeature?.geometry?.type === 'Point' && (
          <AdvancedMarker
            position={{
              lat: selectedTankFeature.geometry.coordinates[1],
              lng: selectedTankFeature.geometry.coordinates[0]
            }}
            zIndex={100}
          >
            <div className="marker-centering-wrapper">
              <div className="heartbeat-marker tank-selected" />
            </div>
          </AdvancedMarker>
        )}
      </Map>

      {/* Floating Tank Filter Control (Single Responsibility Component) */}
      {showFilterControl && (
        <ScadaMapFilter
          tankOptions={tankOptions}
          activeTankFilter={activeTankFilter}
          totalConnectionsCount={stats.totalConnections}
          visibleConnectionsCount={stats.connectionsCount}
          plantsCount={stats.plantsCount}
          theme={theme === 'dark' ? 'dark' : 'light'}
          onFilterChange={handleFilterChange}
          isExpanded={isFilterExpanded}
          onToggleExpand={onToggleFilterExpand}
        />
      )}

      {!hideFloatingFullscreen && (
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
