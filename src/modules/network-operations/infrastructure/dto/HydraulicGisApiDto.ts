import type {
  HydraulicMapGeoJsonResponse,
  NearbyValveResponse,
  SectorValvesSummaryResponse,
  ValveAffectedConnectionsResponse,
  ValveDetailResponse,
  ValveGeoJsonResponse,
  ZoningGeoJsonResponse,
  ZoningZoneDetailResponse
} from '../../domain/models/HydraulicGis';

export type HydraulicMapGeoJsonApiDto = HydraulicMapGeoJsonResponse;
export type ZoningGeoJsonApiDto = ZoningGeoJsonResponse;
export type ZoningZoneDetailApiDto = ZoningZoneDetailResponse;
export type ValveGeoJsonApiDto = ValveGeoJsonResponse;
export type ValveDetailApiDto = ValveDetailResponse;
export type NearbyValveApiDto = NearbyValveResponse;
export type SectorValvesSummaryApiDto = SectorValvesSummaryResponse;
export type ValveAffectedConnectionsApiDto = ValveAffectedConnectionsResponse;
