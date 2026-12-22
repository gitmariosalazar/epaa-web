import type {
  ControlValveFilterQuery,
  HydraulicMapFilterQuery,
  HydraulicMapGeoJsonResponse,
  NearbyValveResponse,
  NearbyValvesQuery,
  RegulatingValveFilterQuery,
  SectorValvesSummaryResponse,
  UnifiedValveFilterQuery,
  ValveAffectedConnectionsQuery,
  ValveAffectedConnectionsResponse,
  ValveDetailResponse,
  ValveGeoJsonResponse,
  ZoningFilterQuery,
  ZoningGeoJsonResponse,
  ZoningZoneDetailResponse
} from '../models/HydraulicGis';

export interface HydraulicGisRepository {
  getHydraulicMap(
    query?: HydraulicMapFilterQuery
  ): Promise<HydraulicMapGeoJsonResponse>;

  getZoningGeoJson(query?: ZoningFilterQuery): Promise<ZoningGeoJsonResponse>;

  getZoningById(id: number): Promise<ZoningZoneDetailResponse>;

  getAllValvesGeoJson(
    query?: UnifiedValveFilterQuery
  ): Promise<ValveGeoJsonResponse>;

  getRegulatingValvesGeoJson(
    query?: RegulatingValveFilterQuery
  ): Promise<ValveGeoJsonResponse>;

  getControlValvesGeoJson(
    query?: ControlValveFilterQuery
  ): Promise<ValveGeoJsonResponse>;

  getValveByCode(code: string): Promise<ValveDetailResponse>;

  getNearbyValves(
    query: NearbyValvesQuery
  ): Promise<readonly NearbyValveResponse[]>;

  getAffectedConnectionsByValves(
    query: ValveAffectedConnectionsQuery
  ): Promise<ValveAffectedConnectionsResponse>;

  getSectorValvesSummary(): Promise<readonly SectorValvesSummaryResponse[]>;
}
