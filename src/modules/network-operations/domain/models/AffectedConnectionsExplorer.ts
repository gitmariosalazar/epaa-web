import type {
  AffectedConnectionGeoJsonFeature,
  ValveGeoJsonFeature,
  ZoningGeoJsonFeature
} from './HydraulicGis';

export interface GeoBounds {
  readonly minLat: number;
  readonly maxLat: number;
  readonly minLng: number;
  readonly maxLng: number;
}

export interface AffectedConnectionsFilterCriteria {
  readonly searchTerm: string;
  readonly zoneCode: string | null;
  readonly onlyWithMeter: boolean;
}

export interface AffectedConnectionsMetrics {
  readonly totalCount: number;
  readonly filteredCount: number;
  readonly affectedZonesCount: number;
  readonly closedValvesCount: number;
  readonly estimatedPeopleCount: number;
  readonly affectedAreaHectares: number;
  readonly withMeterCount: number;
}

export interface AffectedPolygonContext {
  readonly affectedPolygons: readonly ZoningGeoJsonFeature[];
  readonly contextPolygons: readonly ZoningGeoJsonFeature[];
  readonly closedValves: readonly ValveGeoJsonFeature[];
  readonly bounds: GeoBounds | null;
}

export type AffectedMapFocusAction =
  | {
      readonly type: 'fit_polygon';
      readonly token: number;
    }
  | {
      readonly type: 'focus_connection';
      readonly token: number;
      readonly connection: AffectedConnectionGeoJsonFeature;
    }
  | {
      readonly type: 'focus_zone';
      readonly token: number;
      readonly zoneCode: string;
    };

export const DEFAULT_AFFECTED_CONNECTIONS_FILTER: Readonly<AffectedConnectionsFilterCriteria> =
  {
    searchTerm: '',
    zoneCode: null,
    onlyWithMeter: false
  };
