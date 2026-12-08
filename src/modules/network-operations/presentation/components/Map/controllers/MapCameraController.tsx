import React, { useEffect, useRef } from 'react';
import { useMap } from '@vis.gl/react-google-maps';
import type { Position } from 'geojson';
import type { GeoJsonFeature } from '../../../../domain/models/GeoJsonFeature';
import { NodeClassifier } from '../../../../domain/services/NodeClassifier';
import { FALLBACK_CENTER_ANTONIO_ANTE } from '@/shared/utils/types/IGeolocationData';

interface MapCameraControllerProps {
  selectedTankFilter: string | null;
  features: GeoJsonFeature[];
  selectedNode?: GeoJsonFeature | null;
}

const VIEWPORT_PADDING: google.maps.Padding = {
  top: 80,
  right: 360, // Clear the 320px sidebar on the right
  bottom: 90,
  left: 90 // Clear the floating filter on the left
};

function appendRingPoints(
  ring: Position[],
  target: google.maps.LatLngLiteral[]
): void {
  ring.forEach((coord) => {
    if (coord.length >= 2) {
      target.push({ lat: coord[1], lng: coord[0] });
    }
  });
}

function extractPolygonLatLngs(
  geometry: GeoJsonFeature['geometry']
): google.maps.LatLngLiteral[] {
  const points: google.maps.LatLngLiteral[] = [];
  if (geometry.type === 'Polygon') {
    geometry.coordinates.forEach((ring) => appendRingPoints(ring, points));
  } else if (geometry.type === 'MultiPolygon') {
    geometry.coordinates.forEach((polygon) => {
      polygon.forEach((ring) => appendRingPoints(ring, points));
    });
  }
  return points;
}

/**
 * Controller responsible for calculating and animating the optimal Google Maps viewport
 * (centering and bounds-fitting with intelligent padding) whenever a tank filter is applied
 * or when an individual node/connection is selected.
 */
export const MapCameraController: React.FC<MapCameraControllerProps> = ({
  selectedTankFilter,
  features,
  selectedNode
}) => {
  const map = useMap();
  const prevFilterRef = useRef<string | null>(null);
  const prevSelectedNodeRef = useRef<string | number | undefined>(undefined);

  // 1. Manejo de centrado proporcional por sector/tanque
  useEffect(() => {
    if (!map) return;

    // Detect if filter actually changed
    const isFirstRun = prevFilterRef.current === null;
    prevFilterRef.current = selectedTankFilter;

    if (!selectedTankFilter) {
      // Filter cleared -> smooth pan back to municipal overview
      if (!isFirstRun) {
        map.panTo(FALLBACK_CENTER_ANTONIO_ANTE);
        map.setZoom(11.5);
      }
      return;
    }

    // Filter active: Collect all points belonging to this tank/plant, its supplied connections, and its coverage polygons
    const targetPoints: google.maps.LatLngLiteral[] = [];

    features.forEach((f) => {
      if (
        NodeClassifier.isHydraulicSector(f) &&
        f.properties?.suppliedByTank === selectedTankFilter
      ) {
        targetPoints.push(...extractPolygonLatLngs(f.geometry));
        return;
      }

      if (f.geometry?.type !== 'Point' || !f.geometry.coordinates || f.geometry.coordinates.length < 2) {
        return;
      }

      const [lng, lat] = f.geometry.coordinates;

      // The tank or plant itself
      if (
        (NodeClassifier.isTank(f) || NodeClassifier.isPlant(f)) &&
        f.properties?.name === selectedTankFilter
      ) {
        targetPoints.push({ lat, lng });
      }

      // Connections supplied by this tank or plant
      if (f.properties?.nodeType === 'CONNECTION' && f.properties?.suppliedByTank === selectedTankFilter) {
        targetPoints.push({ lat, lng });
      }
    });

    if (targetPoints.length === 0) return;

    if (targetPoints.length === 1) {
      // Only the tank point exists
      map.panTo(targetPoints[0]);
      map.setZoom(15.5);
    } else {
      // Multiple points: Calculate bounding box encompassing the tank, its coverage polygon, and all supplied houses
      const bounds = new google.maps.LatLngBounds();
      targetPoints.forEach((pt) => bounds.extend(pt));

      map.fitBounds(bounds, VIEWPORT_PADDING);

      // Prevent over-zooming on ultra-dense clusters
      const listener = google.maps.event.addListenerOnce(map, 'idle', () => {
        const currentZoom = map.getZoom();
        if (currentZoom !== undefined && currentZoom > 16.5) {
          map.setZoom(16.5);
        }
      });

      return () => {
        google.maps.event.removeListener(listener);
      };
    }
  }, [map, selectedTankFilter, features]);

  // 2. Manejo de foco cuando se selecciona una acometida o sector hidráulico específico
  useEffect(() => {
    if (!map || !selectedNode) return;
    const nodeId = selectedNode.id || selectedNode.properties?.cadastralKey;
    if (nodeId && nodeId === prevSelectedNodeRef.current) return;
    prevSelectedNodeRef.current = nodeId;

    if (NodeClassifier.isHydraulicSector(selectedNode)) {
      const polygonPoints = extractPolygonLatLngs(selectedNode.geometry);
      if (polygonPoints.length > 0) {
        const bounds = new google.maps.LatLngBounds();
        polygonPoints.forEach((pt) => bounds.extend(pt));
        map.fitBounds(bounds, VIEWPORT_PADDING);
      }
      return;
    }

    if (
      selectedNode.properties?.nodeType === 'CONNECTION' &&
      selectedNode.geometry?.type === 'Point' &&
      selectedNode.geometry.coordinates.length >= 2
    ) {
      const [lng, lat] = selectedNode.geometry.coordinates;
      map.panTo({ lat, lng });
      const currentZoom = map.getZoom() || 0;
      if (currentZoom < 16.5) {
        map.setZoom(17);
      }
    }
  }, [map, selectedNode]);

  return null;
};
