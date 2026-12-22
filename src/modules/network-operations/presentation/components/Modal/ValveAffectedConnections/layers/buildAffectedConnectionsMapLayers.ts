import type { Layer, PickingInfo } from '@deck.gl/core';
import { GeoJsonLayer, TextLayer } from '@deck.gl/layers';
import type {
  GeoJsonFeature,
  GeoJsonFeatureProperties
} from '../../../../../domain/models/GeoJsonFeature';
import type {
  AffectedConnectionFeatureProperties,
  AffectedConnectionGeoJsonFeature,
  ValveFeatureProperties,
  ValveGeoJsonFeature,
  ZoningFeatureProperties,
  ZoningGeoJsonFeature
} from '../../../../../domain/models/HydraulicGis';
import type { AffectedPolygonContext } from '../../../../../domain/models/AffectedConnectionsExplorer';
import { AffectedConnectionsExplorerPolicy } from '../../../../../domain/services/AffectedConnectionsExplorerPolicy';
import { HydraulicGisVisualPolicy } from '../../../../../domain/services/HydraulicGisVisualPolicy';

export interface BuildAffectedConnectionsMapLayersParams {
  readonly polygonContext: AffectedPolygonContext;
  readonly connections: readonly AffectedConnectionGeoJsonFeature[];
  readonly selectedConnection: AffectedConnectionGeoJsonFeature | null;
  readonly activeZoneCode: string | null;
  readonly showClosedValves: boolean;
  readonly showContextZones: boolean;
  readonly showDmaPolygons: boolean;
  readonly dmaCoveragePolygons?: readonly GeoJsonFeature[];
  readonly onSelectConnection: (
    connection: AffectedConnectionGeoJsonFeature
  ) => void;
}

/**
 * Pure Deck.gl layer factory (SRP) dedicated to rendering the full affected
 * polygon(s), optional neighboring context/DMA polygons, closed valves, and
 * selectable affected house connections inside the explorer modal.
 */
export function buildAffectedConnectionsMapLayers(
  params: BuildAffectedConnectionsMapLayersParams
): Layer[] {
  const {
    polygonContext,
    connections,
    selectedConnection,
    activeZoneCode,
    showClosedValves,
    showContextZones,
    showDmaPolygons,
    dmaCoveragePolygons = [],
    onSelectConnection
  } = params;

  const layers: Layer[] = [];
  const selectedConnKey = selectedConnection
    ? AffectedConnectionsExplorerPolicy.getConnectionKey(selectedConnection)
    : '';
  const normalizedActiveZone = activeZoneCode?.trim().toUpperCase() ?? '';
  const polygonTrigger = `${polygonContext.affectedPolygons.length}|${normalizedActiveZone}`;

  // 1. Subtle neighboring zoning polygons for geographical orientation
  if (showContextZones && polygonContext.contextPolygons.length > 0) {
    layers.push(
      new GeoJsonLayer<ZoningFeatureProperties>({
        id: 'affected-modal-context-zoning-layer',
        data: [...polygonContext.contextPolygons],
        pickable: true,
        stroked: true,
        filled: true,
        extruded: false,
        lineWidthScale: 1,
        lineWidthMinPixels: 1,
        lineWidthUnits: 'pixels',
        getFillColor: (feature: ZoningGeoJsonFeature) =>
          HydraulicGisVisualPolicy.parseHexToRgba(
            feature.properties.colorMarker,
            18
          ),
        getLineColor: (feature: ZoningGeoJsonFeature) =>
          HydraulicGisVisualPolicy.parseHexToRgba(
            feature.properties.colorMarker,
            115
          ),
        getLineWidth: 1.25
      })
    );
  }

  // 2. Optional Tank DMA coverage polygons
  if (showDmaPolygons && dmaCoveragePolygons.length > 0) {
    layers.push(
      new GeoJsonLayer<GeoJsonFeatureProperties>({
        id: 'affected-modal-dma-polygons-layer',
        data: [...dmaCoveragePolygons],
        pickable: true,
        stroked: true,
        filled: true,
        extruded: false,
        lineWidthScale: 1,
        lineWidthMinPixels: 2.5,
        lineWidthUnits: 'pixels',
        getFillColor: (feature: GeoJsonFeature) =>
          HydraulicGisVisualPolicy.getTankPolygonStyle(feature, false)
            .fillColor,
        getLineColor: (feature: GeoJsonFeature) =>
          HydraulicGisVisualPolicy.getTankPolygonStyle(feature, false)
            .lineColor,
        getLineWidth: 3
      })
    );
  }

  // 3. Complete Affected Polygon(s) — luminous outer halo + crimson polygon fill & crisp perimeter
  if (polygonContext.affectedPolygons.length > 0) {
    layers.push(
      new GeoJsonLayer<ZoningFeatureProperties>({
        id: 'affected-modal-polygon-halo-layer',
        data: [...polygonContext.affectedPolygons],
        pickable: false,
        stroked: true,
        filled: false,
        extruded: false,
        lineWidthScale: 1,
        lineWidthMinPixels: 8,
        lineWidthUnits: 'pixels',
        getLineColor: (feature: ZoningGeoJsonFeature) =>
          normalizedActiveZone &&
          feature.properties.code.trim().toUpperCase() === normalizedActiveZone
            ? [254, 240, 138, 195]
            : [254, 202, 202, 145],
        getLineWidth: 9,
        updateTriggers: {
          getLineColor: [polygonTrigger]
        }
      }),
      new GeoJsonLayer<ZoningFeatureProperties>({
        id: 'affected-modal-polygon-fill-layer',
        data: [...polygonContext.affectedPolygons],
        pickable: true,
        stroked: true,
        filled: true,
        extruded: false,
        lineWidthScale: 1,
        lineWidthMinPixels: 3,
        lineWidthUnits: 'pixels',
        getFillColor: (feature: ZoningGeoJsonFeature) => {
          const isFocusedZone =
            Boolean(normalizedActiveZone) &&
            feature.properties.code.trim().toUpperCase() ===
              normalizedActiveZone;
          return isFocusedZone ? [220, 38, 38, 122] : [220, 38, 38, 86];
        },
        getLineColor: (feature: ZoningGeoJsonFeature) => {
          const isFocusedZone =
            Boolean(normalizedActiveZone) &&
            feature.properties.code.trim().toUpperCase() ===
              normalizedActiveZone;
          return isFocusedZone ? [250, 204, 21, 255] : [239, 68, 68, 255];
        },
        getLineWidth: (feature: ZoningGeoJsonFeature) =>
          normalizedActiveZone &&
          feature.properties.code.trim().toUpperCase() === normalizedActiveZone
            ? 5
            : 3.5,
        updateTriggers: {
          getFillColor: [polygonTrigger],
          getLineColor: [polygonTrigger],
          getLineWidth: [polygonTrigger]
        }
      })
    );

    const polygonLabels = polygonContext.affectedPolygons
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
          readonly feature: ZoningGeoJsonFeature;
          readonly position: [number, number];
        } => item.position !== null
      );

    if (polygonLabels.length > 0) {
      layers.push(
        new TextLayer<{
          readonly feature: ZoningGeoJsonFeature;
          readonly position: [number, number];
        }>({
          id: 'affected-modal-polygon-labels-layer',
          data: polygonLabels,
          characterSet: 'auto',
          pickable: false,
          background: true,
          backgroundPadding: [8, 4],
          getBackgroundColor: [153, 27, 27, 232],
          getBorderColor: [254, 202, 202, 255],
          getBorderWidth: 1.5,
          getPosition: (item): [number, number] => item.position,
          getText: (item): string => {
            const p = item.feature.properties;
            const area =
              p.areaHectares !== null ? ` · ${p.areaHectares.toFixed(2)} ha` : '';
            return `POLÍGONO CORTE · ${p.code}${area}`;
          },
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

  // 4. Affected Connections Layer (selected connection rendered on top)
  if (connections.length > 0) {
    const sortedConnections = [...connections].sort((a, b) => {
      const aSelected =
        AffectedConnectionsExplorerPolicy.getConnectionKey(a) === selectedConnKey
          ? 1
          : 0;
      const bSelected =
        AffectedConnectionsExplorerPolicy.getConnectionKey(b) === selectedConnKey
          ? 1
          : 0;
      return aSelected - bSelected;
    });

    layers.push(
      new GeoJsonLayer<AffectedConnectionFeatureProperties>({
        id: 'affected-modal-connections-layer',
        data: sortedConnections,
        pickable: true,
        stroked: true,
        filled: true,
        extruded: false,
        pointType: 'circle',
        lineWidthScale: 1,
        lineWidthMinPixels: 1.4,
        lineWidthUnits: 'pixels',
        pointRadiusMinPixels: 5,
        pointRadiusUnits: 'pixels',
        getFillColor: (feature: AffectedConnectionGeoJsonFeature) => {
          const isSelected =
            AffectedConnectionsExplorerPolicy.getConnectionKey(feature) ===
            selectedConnKey;
          return HydraulicGisVisualPolicy.getAffectedConnectionStyle(isSelected)
            .fillColor;
        },
        getLineColor: (feature: AffectedConnectionGeoJsonFeature) => {
          const isSelected =
            AffectedConnectionsExplorerPolicy.getConnectionKey(feature) ===
            selectedConnKey;
          return isSelected ? [15, 23, 42, 255] : [255, 255, 255, 255];
        },
        getPointRadius: (feature: AffectedConnectionGeoJsonFeature) => {
          const isSelected =
            AffectedConnectionsExplorerPolicy.getConnectionKey(feature) ===
            selectedConnKey;
          return isSelected ? 10 : 6;
        },
        getLineWidth: (feature: AffectedConnectionGeoJsonFeature) => {
          const isSelected =
            AffectedConnectionsExplorerPolicy.getConnectionKey(feature) ===
            selectedConnKey;
          return isSelected ? 3 : 1.6;
        },
        updateTriggers: {
          getFillColor: [selectedConnKey],
          getLineColor: [selectedConnKey],
          getPointRadius: [selectedConnKey],
          getLineWidth: [selectedConnKey]
        },
        onClick: (info: PickingInfo) => {
          if (HydraulicGisVisualPolicy.isAffectedConnectionFeature(info.object)) {
            onSelectConnection(info.object);
          }
        }
      })
    );
  }

  // 5. Closed Valves Layer + Labels
  if (showClosedValves && polygonContext.closedValves.length > 0) {
    layers.push(
      new GeoJsonLayer<ValveFeatureProperties>({
        id: 'affected-modal-closed-valves-layer',
        data: [...polygonContext.closedValves],
        pickable: true,
        stroked: true,
        filled: true,
        extruded: false,
        pointType: 'circle',
        lineWidthScale: 1,
        lineWidthMinPixels: 2.5,
        lineWidthUnits: 'pixels',
        pointRadiusMinPixels: 8,
        pointRadiusUnits: 'pixels',
        getFillColor: [185, 28, 28, 255],
        getLineColor: [254, 240, 138, 255],
        getPointRadius: 10,
        getLineWidth: 3.2
      }),
      new TextLayer<ValveGeoJsonFeature>({
        id: 'affected-modal-closed-valves-labels-layer',
        data: [...polygonContext.closedValves],
        characterSet: 'auto',
        pickable: false,
        background: true,
        backgroundPadding: [6, 3],
        getBackgroundColor: [127, 29, 29, 235],
        getBorderColor: [254, 240, 138, 255],
        getBorderWidth: 1.2,
        getPosition: (feature: ValveGeoJsonFeature): [number, number] => [
          feature.properties.longitude,
          feature.properties.latitude
        ],
        getText: (feature: ValveGeoJsonFeature): string =>
          `CERRADA · ${feature.properties.code}`,
        getSize: 10.5,
        getColor: [254, 240, 138, 255],
        getTextAnchor: 'start',
        getAlignmentBaseline: 'center',
        getPixelOffset: [14, 0],
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'bold'
      })
    );
  }

  return layers;
}
