import type { Layer, PickingInfo } from '@deck.gl/core';
import { GeoJsonLayer, TextLayer } from '@deck.gl/layers';
import type {
  AffectedConnectionFeatureProperties,
  AffectedConnectionGeoJsonFeature,
  HydraulicMapFeature,
  HydraulicMapGeoJsonResponse,
  ValveFeatureProperties,
  ValveGeoJsonFeature,
  ZoningFeatureProperties,
  ZoningGeoJsonFeature
} from '../../../../domain/models/HydraulicGis';
import type {
  AffectedZoneSummary,
  ValveClosureSimulationImpact
} from '../../../../domain/models/HydraulicSimulation';
import { HydraulicGisVisualPolicy } from '../../../../domain/services/HydraulicGisVisualPolicy';

export interface BuildHydraulicGisLayersParams {
  readonly hydraulicMapData: HydraulicMapGeoJsonResponse | null;
  readonly selectedFeature?: HydraulicMapFeature | null;
  readonly selectedSector?: string | null;
  readonly selectedDiameterMm?: number | null;
  readonly simulationImpact?: ValveClosureSimulationImpact | null;
  readonly isSimulationMode?: boolean;
  readonly showAffectedZones?: boolean;
  readonly onlyAffectedZones?: boolean;
  readonly affectedConnections?: readonly AffectedConnectionGeoJsonFeature[];
  readonly selectedAffectedConnection?: AffectedConnectionGeoJsonFeature | null;
  readonly theme: 'light' | 'dark';
  readonly onFeatureSelect?: (feature: HydraulicMapFeature) => void;
  readonly onAffectedConnectionSelect?: (
    feature: AffectedConnectionGeoJsonFeature
  ) => void;
}

export interface HydraulicGisLayerGroups {
  readonly underlayLayers: readonly Layer[];
  readonly overlayLayers: readonly Layer[];
}

/**
 * Pure Deck.gl layer factory for Hydraulic GIS layers (zoning polygons,
 * simulated red cut-off polygons, regulating/control valves, CAD symbols,
 * and contextual operational labels).
 */
export function buildHydraulicGisLayers(
  params: BuildHydraulicGisLayersParams
): HydraulicGisLayerGroups {
  const {
    hydraulicMapData,
    selectedFeature,
    selectedSector,
    selectedDiameterMm,
    simulationImpact,
    isSimulationMode = false,
    showAffectedZones = true,
    onlyAffectedZones = false,
    affectedConnections = [],
    selectedAffectedConnection = null,
    theme,
    onFeatureSelect,
    onAffectedConnectionSelect
  } = params;

  if (!hydraulicMapData || hydraulicMapData.features.length === 0) {
    return { underlayLayers: [], overlayLayers: [] };
  }

  const zoningFeatures: ZoningGeoJsonFeature[] = [];
  const valveFeatures: ValveGeoJsonFeature[] = [];

  for (const feature of hydraulicMapData.features) {
    if (HydraulicGisVisualPolicy.isZoningFeature(feature)) {
      zoningFeatures.push(feature);
    } else if (HydraulicGisVisualPolicy.isValveFeature(feature)) {
      valveFeatures.push(feature);
    }
  }

  const selectedId = selectedFeature?.id ?? '';
  const selectedZoneId =
    selectedFeature && HydraulicGisVisualPolicy.isZoningFeature(selectedFeature)
      ? selectedFeature.properties.zoneId
      : null;
  const hasAnySelectedZone = selectedZoneId !== null;
  const isSectorFiltered = Boolean(selectedSector);
  const rawAffectedZoneIds =
    simulationImpact?.affectedZoneIds ?? new Set<number>();
  const affectedZoneIds = showAffectedZones
    ? rawAffectedZoneIds
    : new Set<number>();
  const closedValveCodes =
    simulationImpact?.closedValveCodes ?? new Set<string>();
  const simulationKey = Array.from(closedValveCodes).sort().join(',');
  const triggerKey = `${selectedId}|${selectedSector ?? ''}|${selectedDiameterMm ?? ''}|${simulationKey}|${String(showAffectedZones)}|${String(onlyAffectedZones)}|${String(isSimulationMode)}`;

  const visibleZoningFeatures =
    onlyAffectedZones && rawAffectedZoneIds.size > 0
      ? showAffectedZones
        ? zoningFeatures.filter((feature) =>
            rawAffectedZoneIds.has(feature.properties.zoneId)
          )
        : []
      : zoningFeatures;

  // Draw normal polygons first, then affected red polygons, then selected polygon on top
  const sortedZoning = [...visibleZoningFeatures].sort((a, b) => {
    const aWeight =
      (affectedZoneIds.has(a.properties.zoneId) ? 2 : 0) +
      (a.id === selectedId ? 1 : 0);
    const bWeight =
      (affectedZoneIds.has(b.properties.zoneId) ? 2 : 0) +
      (b.id === selectedId ? 1 : 0);
    return aWeight - bWeight;
  });

  const underlayLayers: Layer[] = [];
  const overlayLayers: Layer[] = [];

  if (sortedZoning.length > 0) {
    underlayLayers.push(
      new GeoJsonLayer<ZoningFeatureProperties>({
        id: 'hydraulic-gis-zoning-layer',
        data: sortedZoning,
        pickable: true,
        stroked: true,
        filled: true,
        extruded: false,
        lineWidthScale: 1,
        lineWidthMinPixels: 1.25,
        lineWidthUnits: 'pixels',
        getFillColor: (feature: ZoningGeoJsonFeature) =>
          HydraulicGisVisualPolicy.getZoningStyle(
            feature,
            feature.id === selectedId,
            isSectorFiltered,
            affectedZoneIds.has(feature.properties.zoneId),
            hasAnySelectedZone
          ).fillColor,
        getLineColor: (feature: ZoningGeoJsonFeature) =>
          HydraulicGisVisualPolicy.getZoningStyle(
            feature,
            feature.id === selectedId,
            isSectorFiltered,
            affectedZoneIds.has(feature.properties.zoneId),
            hasAnySelectedZone
          ).lineColor,
        getLineWidth: (feature: ZoningGeoJsonFeature) =>
          HydraulicGisVisualPolicy.getZoningStyle(
            feature,
            feature.id === selectedId,
            isSectorFiltered,
            affectedZoneIds.has(feature.properties.zoneId),
            hasAnySelectedZone
          ).lineWidth,
        updateTriggers: {
          getFillColor: [triggerKey],
          getLineColor: [triggerKey],
          getLineWidth: [triggerKey]
        },
        onClick: (info: PickingInfo) => {
          if (
            onFeatureSelect &&
            HydraulicGisVisualPolicy.isZoningFeature(info.object)
          ) {
            onFeatureSelect(info.object);
          }
        }
      })
    );
  }

  // High-contrast outer halo exclusively for the selected/focused zoning polygon
  const selectedZoningFeature =
    selectedZoneId !== null
      ? visibleZoningFeatures.find(
          (feature) => feature.properties.zoneId === selectedZoneId
        ) ?? null
      : null;

  if (selectedZoningFeature) {
    const isSelectedAffected = affectedZoneIds.has(
      selectedZoningFeature.properties.zoneId
    );
    overlayLayers.push(
      new GeoJsonLayer<ZoningFeatureProperties>({
        id: 'hydraulic-gis-selected-zone-halo-layer',
        data: [selectedZoningFeature],
        pickable: false,
        stroked: true,
        filled: false,
        extruded: false,
        lineWidthScale: 1,
        lineWidthMinPixels: 9,
        lineWidthUnits: 'pixels',
        getLineColor: isSelectedAffected
          ? [254, 240, 138, 170]
          : [255, 255, 255, 200],
        getLineWidth: 10,
        updateTriggers: {
          getLineColor: [triggerKey]
        }
      })
    );
  }

  // Prominent crimson alert pills on the centroid of each affected zone during simulation
  // (exclude the focused/selected zone because it renders the richer interactive callout)
  const affectedWithCoords = showAffectedZones
    ? (simulationImpact?.affectedZones ?? []).filter(
        (
          zone
        ): zone is AffectedZoneSummary & {
          readonly centroidLatitude: number;
          readonly centroidLongitude: number;
        } =>
          zone.centroidLatitude !== null &&
          zone.centroidLongitude !== null &&
          zone.zoneId !== selectedZoneId
      )
    : [];

  if (affectedWithCoords.length > 0) {
    overlayLayers.push(
      new TextLayer<
        AffectedZoneSummary & {
          readonly centroidLatitude: number;
          readonly centroidLongitude: number;
        }
      >({
        id: 'hydraulic-gis-affected-zones-labels-layer',
        data: affectedWithCoords,
        characterSet: 'auto',
        pickable: false,
        background: true,
        backgroundPadding: [8, 4],
        getBackgroundColor: [185, 28, 28, 235],
        getBorderColor: [254, 202, 202, 255],
        getBorderWidth: 1.5,
        getPosition: (zone): [number, number] => [
          zone.centroidLongitude,
          zone.centroidLatitude
        ],
        getText: (zone): string =>
          `CORTE · ${zone.code} (${zone.closedValveCodes.length})`,
        getSize: 11,
        getColor: [255, 255, 255, 255],
        getTextAnchor: 'middle',
        getAlignmentBaseline: 'center',
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'bold'
      })
    );
  }

  if (affectedConnections.length > 0) {
    const selectedConnId = selectedAffectedConnection?.id ?? '';
    overlayLayers.push(
      new GeoJsonLayer<AffectedConnectionFeatureProperties>({
        id: 'hydraulic-gis-affected-connections-layer',
        data: [...affectedConnections],
        pickable: true,
        stroked: true,
        filled: true,
        extruded: false,
        pointType: 'circle',
        lineWidthScale: 1,
        lineWidthMinPixels: 1.2,
        lineWidthUnits: 'pixels',
        pointRadiusMinPixels: 4,
        pointRadiusUnits: 'pixels',
        getFillColor: (feature: AffectedConnectionGeoJsonFeature) =>
          HydraulicGisVisualPolicy.getAffectedConnectionStyle(
            feature.id === selectedConnId
          ).fillColor,
        getLineColor: (feature: AffectedConnectionGeoJsonFeature) =>
          HydraulicGisVisualPolicy.getAffectedConnectionStyle(
            feature.id === selectedConnId
          ).lineColor,
        getPointRadius: (feature: AffectedConnectionGeoJsonFeature) =>
          HydraulicGisVisualPolicy.getAffectedConnectionStyle(
            feature.id === selectedConnId
          ).radius,
        getLineWidth: (feature: AffectedConnectionGeoJsonFeature) =>
          HydraulicGisVisualPolicy.getAffectedConnectionStyle(
            feature.id === selectedConnId
          ).lineWidth,
        updateTriggers: {
          getFillColor: [selectedConnId],
          getLineColor: [selectedConnId],
          getPointRadius: [selectedConnId],
          getLineWidth: [selectedConnId]
        },
        onClick: (info: PickingInfo) => {
          if (
            onAffectedConnectionSelect &&
            HydraulicGisVisualPolicy.isAffectedConnectionFeature(info.object)
          ) {
            onAffectedConnectionSelect(info.object);
          }
        }
      })
    );
  }

  if (valveFeatures.length > 0) {
    // Draw closed valves on top of open valves so they stand out unmistakably
    const sortedValves = [...valveFeatures].sort((a, b) => {
      const aClosed = closedValveCodes.has(a.properties.code.toUpperCase())
        ? 1
        : 0;
      const bClosed = closedValveCodes.has(b.properties.code.toUpperCase())
        ? 1
        : 0;
      return aClosed - bClosed;
    });

    overlayLayers.push(
      new GeoJsonLayer<ValveFeatureProperties>({
        id: 'hydraulic-gis-valves-layer',
        data: sortedValves,
        pickable: true,
        stroked: true,
        filled: true,
        extruded: false,
        pointType: 'circle',
        lineWidthScale: 1,
        lineWidthMinPixels: 1.5,
        lineWidthUnits: 'pixels',
        pointRadiusMinPixels: 5,
        pointRadiusUnits: 'pixels',
        getFillColor: (feature: ValveGeoJsonFeature) =>
          HydraulicGisVisualPolicy.getValveStyle(
            feature,
            feature.id === selectedId,
            closedValveCodes.has(feature.properties.code.toUpperCase()),
            isSimulationMode
          ).fillColor,
        getLineColor: (feature: ValveGeoJsonFeature) =>
          HydraulicGisVisualPolicy.getValveStyle(
            feature,
            feature.id === selectedId,
            closedValveCodes.has(feature.properties.code.toUpperCase()),
            isSimulationMode
          ).lineColor,
        getPointRadius: (feature: ValveGeoJsonFeature) =>
          HydraulicGisVisualPolicy.getValveStyle(
            feature,
            feature.id === selectedId,
            closedValveCodes.has(feature.properties.code.toUpperCase()),
            isSimulationMode
          ).radius,
        getLineWidth: (feature: ValveGeoJsonFeature) =>
          HydraulicGisVisualPolicy.getValveStyle(
            feature,
            feature.id === selectedId,
            closedValveCodes.has(feature.properties.code.toUpperCase()),
            isSimulationMode
          ).lineWidth,
        updateTriggers: {
          getFillColor: [triggerKey],
          getLineColor: [triggerKey],
          getPointRadius: [triggerKey],
          getLineWidth: [triggerKey]
        },
        onClick: (info: PickingInfo) => {
          if (
            onFeatureSelect &&
            HydraulicGisVisualPolicy.isValveFeature(info.object)
          ) {
            onFeatureSelect(info.object);
          }
        }
      })
    );

    const shouldShowLabels =
      Boolean(selectedSector) ||
      selectedDiameterMm !== null ||
      sortedValves.length <= 40;

    const labeledValves = shouldShowLabels
      ? sortedValves
      : sortedValves.filter(
          (feature) =>
            feature.id === selectedId ||
            closedValveCodes.has(feature.properties.code.toUpperCase())
        );

    if (labeledValves.length > 0) {
      overlayLayers.push(
        new TextLayer<ValveGeoJsonFeature>({
          id: 'hydraulic-gis-valves-labels-layer',
          data: labeledValves,
          characterSet: 'auto',
          pickable: false,
          getPosition: (feature: ValveGeoJsonFeature): [number, number] => [
            feature.properties.longitude,
            feature.properties.latitude
          ],
          getText: (feature: ValveGeoJsonFeature): string => {
            const isClosed = closedValveCodes.has(
              feature.properties.code.toUpperCase()
            );
            if (isClosed) {
              return `CERRADA · ${feature.properties.code}`;
            }
            return feature.properties.valveType === 'regulating' &&
              feature.properties.diameter
              ? `${feature.properties.diameter}`
              : feature.properties.code;
          },
          getSize: (feature: ValveGeoJsonFeature): number =>
            closedValveCodes.has(feature.properties.code.toUpperCase())
              ? 12
              : 11,
          getColor: (feature: ValveGeoJsonFeature) =>
            closedValveCodes.has(feature.properties.code.toUpperCase())
              ? [254, 202, 202, 255]
              : theme === 'dark'
                ? [248, 250, 252, 240]
                : [15, 23, 42, 240],
          getTextAnchor: 'start',
          getAlignmentBaseline: 'center',
          getPixelOffset: [12, 0],
          fontFamily: 'Inter, sans-serif',
          fontWeight: 'bold',
          updateTriggers: {
            getText: [simulationKey],
            getSize: [simulationKey],
            getColor: [simulationKey, theme]
          }
        })
      );
    }
  }

  return { underlayLayers, overlayLayers };
}
