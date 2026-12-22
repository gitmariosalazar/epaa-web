import React, { useEffect, useRef } from 'react';
import { useMap } from '@vis.gl/react-google-maps';
import type {
  AffectedConnectionGeoJsonFeature,
  ZoningGeoJsonFeature
} from '../../../../../domain/models/HydraulicGis';
import type {
  AffectedMapFocusAction,
  GeoBounds
} from '../../../../../domain/models/AffectedConnectionsExplorer';
import { AffectedConnectionsExplorerPolicy } from '../../../../../domain/services/AffectedConnectionsExplorerPolicy';
import { FALLBACK_CENTER_ANTONIO_ANTE } from '@/shared/utils/types/IGeolocationData';

export interface AffectedConnectionsMapCameraControllerProps {
  readonly focusAction: AffectedMapFocusAction;
  readonly fullPolygonBounds: GeoBounds | null;
  readonly affectedPolygons: readonly ZoningGeoJsonFeature[];
  readonly connections: readonly AffectedConnectionGeoJsonFeature[];
}

const FULL_POLYGON_PADDING: google.maps.Padding = {
  top: 56,
  right: 48,
  bottom: 56,
  left: 48
};

const CONNECTION_FOCUS_ZOOM = 18.2;

function applyBounds(map: google.maps.Map, bounds: GeoBounds | null): void {
  if (!bounds) {
    map.panTo(FALLBACK_CENTER_ANTONIO_ANTE);
    map.setZoom(13);
    return;
  }

  const isSinglePoint =
    Math.abs(bounds.maxLat - bounds.minLat) < 1e-6 &&
    Math.abs(bounds.maxLng - bounds.minLng) < 1e-6;

  if (isSinglePoint) {
    map.panTo({ lat: bounds.minLat, lng: bounds.minLng });
    map.setZoom(17.5);
    return;
  }

  const gBounds = new google.maps.LatLngBounds(
    { lat: bounds.minLat, lng: bounds.minLng },
    { lat: bounds.maxLat, lng: bounds.maxLng }
  );
  map.fitBounds(gBounds, FULL_POLYGON_PADDING);
}

/**
 * Single Responsibility camera controller for the Affected Connections modal map.
 * Automatically frames the complete affected polygon(s) on initial mount / hydration
 * and flies smoothly to individual connections or zones on demand.
 */
export const AffectedConnectionsMapCameraController: React.FC<
  AffectedConnectionsMapCameraControllerProps
> = ({ focusAction, fullPolygonBounds, affectedPolygons, connections }) => {
  const map = useMap();
  const hasFittedInitialBoundsRef = useRef<boolean>(false);
  const lastPolygonCountRef = useRef<number>(0);
  const lastHandledTokenRef = useRef<number>(-1);

  // Initial auto-fit as soon as map and polygon bounds become available,
  // and re-fit if complete polygons finish hydrating asynchronously.
  useEffect(() => {
    if (!map || !fullPolygonBounds) return;
    if (focusAction.type === 'focus_connection') {
      hasFittedInitialBoundsRef.current = true;
      lastPolygonCountRef.current = affectedPolygons.length;
      return;
    }

    const polygonsJustHydrated =
      lastPolygonCountRef.current === 0 && affectedPolygons.length > 0;

    if (!hasFittedInitialBoundsRef.current || polygonsJustHydrated) {
      hasFittedInitialBoundsRef.current = true;
      lastPolygonCountRef.current = affectedPolygons.length;
      applyBounds(map, fullPolygonBounds);
    }
  }, [map, fullPolygonBounds, affectedPolygons.length, focusAction.type]);

  // Execute explicit focus commands (locate connection, fit full polygon, focus zone)
  useEffect(() => {
    if (!map) return;
    if (focusAction.token === lastHandledTokenRef.current) return;
    lastHandledTokenRef.current = focusAction.token;

    if (focusAction.type === 'focus_connection') {
      const { latitude, longitude } = focusAction.connection.properties;
      map.panTo({ lat: latitude, lng: longitude });
      const currentZoom = map.getZoom() ?? 0;
      if (currentZoom < CONNECTION_FOCUS_ZOOM) {
        map.setZoom(CONNECTION_FOCUS_ZOOM);
      }
      return;
    }

    if (focusAction.type === 'focus_zone') {
      const zoneBounds = AffectedConnectionsExplorerPolicy.computeZoneBounds(
        affectedPolygons,
        connections,
        focusAction.zoneCode
      );
      applyBounds(map, zoneBounds ?? fullPolygonBounds);
      return;
    }

    applyBounds(map, fullPolygonBounds);
  }, [map, focusAction, fullPolygonBounds, affectedPolygons, connections]);

  return null;
};
