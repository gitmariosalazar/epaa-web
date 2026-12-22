import React, { useEffect, useRef } from 'react';
import { useMap } from '@vis.gl/react-google-maps';
import type { Geometry, Position } from 'geojson';
import type { GeoJsonFeature } from '../../../../domain/models/GeoJsonFeature';
import type {
  AffectedConnectionGeoJsonFeature,
  GeoJsonBbox,
  HydraulicMapFeature
} from '../../../../domain/models/HydraulicGis';
import { HydraulicGisVisualPolicy } from '../../../../domain/services/HydraulicGisVisualPolicy';
import { FALLBACK_CENTER_ANTONIO_ANTE } from '@/shared/utils/types/IGeolocationData';

export interface HydraulicGisCameraControllerProps {
  readonly selectedHydraulicFeature: HydraulicMapFeature | null;
  readonly selectedTankFeature: GeoJsonFeature | null;
  readonly selectedAffectedConnection?: AffectedConnectionGeoJsonFeature | null;
  readonly selectedSector: string | null;
  readonly focusBbox: GeoJsonBbox | null;
  readonly isPreviewMode?: boolean;
}

const VIEWPORT_PADDING: google.maps.Padding = {
  top: 84,
  right: 360,
  bottom: 90,
  left: 90
};

const PREVIEW_VIEWPORT_PADDING: google.maps.Padding = {
  top: 32,
  right: 32,
  bottom: 32,
  left: 32
};

function appendRingPoints(
  ring: Position[],
  target: google.maps.LatLngLiteral[]
): void {
  for (const coord of ring) {
    if (coord.length >= 2) {
      target.push({ lat: coord[1], lng: coord[0] });
    }
  }
}

function extractGeometryPoints(geometry: Geometry): google.maps.LatLngLiteral[] {
  const points: google.maps.LatLngLiteral[] = [];
  if (geometry.type === 'Polygon') {
    for (const ring of geometry.coordinates) {
      appendRingPoints(ring, points);
    }
  } else if (geometry.type === 'MultiPolygon') {
    for (const polygon of geometry.coordinates) {
      for (const ring of polygon) {
        appendRingPoints(ring, points);
      }
    }
  } else if (geometry.type === 'LineString') {
    appendRingPoints(geometry.coordinates, points);
  } else if (geometry.type === 'MultiLineString') {
    for (const line of geometry.coordinates) {
      appendRingPoints(line, points);
    }
  }
  return points;
}

export const HydraulicGisCameraController: React.FC<
  HydraulicGisCameraControllerProps
> = ({
  selectedHydraulicFeature,
  selectedTankFeature,
  selectedAffectedConnection = null,
  selectedSector,
  focusBbox,
  isPreviewMode = false
}) => {
  const map = useMap();
  const viewportPadding = isPreviewMode
    ? PREVIEW_VIEWPORT_PADDING
    : VIEWPORT_PADDING;
  const prevFeatureRef = useRef<string | number | undefined>(undefined);
  const prevTankRef = useRef<string | number | undefined>(undefined);
  const prevConnRef = useRef<string | number | undefined>(undefined);
  const prevSectorFocusRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!map || !selectedHydraulicFeature) return;
    const key =
      selectedHydraulicFeature.id ?? selectedHydraulicFeature.properties.code;
    if (key && key === prevFeatureRef.current) return;
    prevFeatureRef.current = key;

    if (HydraulicGisVisualPolicy.isValveFeature(selectedHydraulicFeature)) {
      map.panTo({
        lat: selectedHydraulicFeature.properties.latitude,
        lng: selectedHydraulicFeature.properties.longitude
      });
      const zoom = map.getZoom() ?? 0;
      if (zoom < 16.5) {
        map.setZoom(16.8);
      }
      return;
    }

    const points = extractGeometryPoints(selectedHydraulicFeature.geometry);
    if (points.length > 0) {
      const bounds = new google.maps.LatLngBounds();
      for (const pt of points) bounds.extend(pt);
      map.fitBounds(bounds, viewportPadding);
    }
  }, [map, selectedHydraulicFeature, viewportPadding]);

  useEffect(() => {
    if (!map || !selectedTankFeature) return;
    const key = selectedTankFeature.id ?? selectedTankFeature.properties.code;
    if (key && key === prevTankRef.current) return;
    prevTankRef.current = key;

    if (
      selectedTankFeature.geometry.type === 'Point' &&
      selectedTankFeature.geometry.coordinates.length >= 2
    ) {
      const [lng, lat] = selectedTankFeature.geometry.coordinates;
      map.panTo({ lat, lng });
      const zoom = map.getZoom() ?? 0;
      if (zoom < 15) {
        map.setZoom(15.5);
      }
      return;
    }

    const polygonPoints = extractGeometryPoints(selectedTankFeature.geometry);
    if (polygonPoints.length > 0) {
      const bounds = new google.maps.LatLngBounds();
      for (const pt of polygonPoints) bounds.extend(pt);
      map.fitBounds(bounds, viewportPadding);
    }
  }, [map, selectedTankFeature, viewportPadding]);

  useEffect(() => {
    if (!map || !selectedAffectedConnection) return;
    const key =
      selectedAffectedConnection.id ??
      selectedAffectedConnection.properties.cadastralKey;
    if (key && key === prevConnRef.current) return;
    prevConnRef.current = key;

    map.panTo({
      lat: selectedAffectedConnection.properties.latitude,
      lng: selectedAffectedConnection.properties.longitude
    });
    const zoom = map.getZoom() ?? 0;
    if (zoom < 17) {
      map.setZoom(17.5);
    }
  }, [map, selectedAffectedConnection]);

  useEffect(() => {
    if (!map) return;
    const bboxKey = focusBbox ? focusBbox.join(',') : '';
    const focusKey = `${selectedSector ?? ''}|${bboxKey}`;
    if (focusKey === prevSectorFocusRef.current) return;
    const hadPrevious = prevSectorFocusRef.current !== undefined;
    prevSectorFocusRef.current = focusKey;

    if (!selectedSector) {
      if (hadPrevious) {
        map.panTo(FALLBACK_CENTER_ANTONIO_ANTE);
        map.setZoom(12);
      }
      return;
    }

    if (!focusBbox) return;
    const [minLng, minLat, maxLng, maxLat] = focusBbox;
    const bounds = new google.maps.LatLngBounds(
      { lat: minLat, lng: minLng },
      { lat: maxLat, lng: maxLng }
    );
    map.fitBounds(bounds, viewportPadding);
  }, [map, selectedSector, focusBbox, viewportPadding]);

  return null;
};
