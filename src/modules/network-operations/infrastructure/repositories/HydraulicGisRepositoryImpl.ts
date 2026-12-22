import { apiClient } from '@/shared/infrastructure/api/client/ApiClient';
import type { HttpClientInterface } from '@/shared/infrastructure/api/interfaces/HttpClientInterface';
import type { ApiResponse } from '@/shared/infrastructure/api/response/ApiResponse';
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
} from '../../domain/models/HydraulicGis';
import type { HydraulicGisRepository } from '../../domain/repositories/HydraulicGisRepository';
import type {
  HydraulicMapGeoJsonApiDto,
  NearbyValveApiDto,
  SectorValvesSummaryApiDto,
  ValveAffectedConnectionsApiDto,
  ValveDetailApiDto,
  ValveGeoJsonApiDto,
  ZoningGeoJsonApiDto,
  ZoningZoneDetailApiDto
} from '../dto/HydraulicGisApiDto';
import { HydraulicGisMapper } from '../mappers/HydraulicGisMapper';

const HYDRAULIC_GIS_BASE_PATH = '/NetworkMap/hydraulic';

type QueryParamPrimitive = string | number | boolean | undefined;

function buildUrlWithQuery(
  path: string,
  params: Readonly<Record<string, QueryParamPrimitive>>
): string {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      searchParams.set(key, String(value));
    }
  }
  const queryString = searchParams.toString();
  return queryString ? `${path}?${queryString}` : path;
}

export class HydraulicGisRepositoryImpl implements HydraulicGisRepository {
  private readonly client: HttpClientInterface;

  constructor(client: HttpClientInterface = apiClient) {
    this.client = client;
  }

  async getHydraulicMap(
    query: HydraulicMapFilterQuery = {}
  ): Promise<HydraulicMapGeoJsonResponse> {
    const url = buildUrlWithQuery(`${HYDRAULIC_GIS_BASE_PATH}/map`, {
      layers:
        query.layers && query.layers.length > 0
          ? query.layers.join(',')
          : undefined,
      sector: query.sector,
      diameterMm: query.diameterMm,
      onlyPolygons: query.onlyPolygons
    });

    const response =
      await this.client.get<ApiResponse<HydraulicMapGeoJsonApiDto>>(url);
    return HydraulicGisMapper.toHydraulicMapDomain(response.data.data);
  }

  async getZoningGeoJson(
    query: ZoningFilterQuery = {}
  ): Promise<ZoningGeoJsonResponse> {
    const url = buildUrlWithQuery(`${HYDRAULIC_GIS_BASE_PATH}/zoning`, {
      sector: query.sector,
      onlyPolygons: query.onlyPolygons,
      includeAutoClosed: query.includeAutoClosed,
      geometryMode: query.geometryMode
    });

    const response =
      await this.client.get<ApiResponse<ZoningGeoJsonApiDto>>(url);
    return HydraulicGisMapper.toZoningGeoJsonDomain(response.data.data);
  }

  async getZoningById(id: number): Promise<ZoningZoneDetailResponse> {
    const response = await this.client.get<ApiResponse<ZoningZoneDetailApiDto>>(
      `${HYDRAULIC_GIS_BASE_PATH}/zoning/${encodeURIComponent(String(id))}`
    );
    return HydraulicGisMapper.toZoningDetailDomain(response.data.data);
  }

  async getAllValvesGeoJson(
    query: UnifiedValveFilterQuery = {}
  ): Promise<ValveGeoJsonResponse> {
    const url = buildUrlWithQuery(`${HYDRAULIC_GIS_BASE_PATH}/valves`, {
      sector: query.sector,
      zoneId: query.zoneId,
      valveType: query.valveType,
      diameterMm: query.diameterMm
    });

    const response =
      await this.client.get<ApiResponse<ValveGeoJsonApiDto>>(url);
    return HydraulicGisMapper.toValveGeoJsonDomain(response.data.data);
  }

  async getRegulatingValvesGeoJson(
    query: RegulatingValveFilterQuery = {}
  ): Promise<ValveGeoJsonResponse> {
    const url = buildUrlWithQuery(
      `${HYDRAULIC_GIS_BASE_PATH}/valves/regulating`,
      {
        sector: query.sector,
        zoneId: query.zoneId,
        diameterMm: query.diameterMm,
        geometryMode: query.geometryMode
      }
    );

    const response =
      await this.client.get<ApiResponse<ValveGeoJsonApiDto>>(url);
    return HydraulicGisMapper.toValveGeoJsonDomain(response.data.data);
  }

  async getControlValvesGeoJson(
    query: ControlValveFilterQuery = {}
  ): Promise<ValveGeoJsonResponse> {
    const url = buildUrlWithQuery(`${HYDRAULIC_GIS_BASE_PATH}/valves/control`, {
      sector: query.sector,
      zoneId: query.zoneId,
      onlyOnBoundary: query.onlyOnBoundary
    });

    const response =
      await this.client.get<ApiResponse<ValveGeoJsonApiDto>>(url);
    return HydraulicGisMapper.toValveGeoJsonDomain(response.data.data);
  }

  async getValveByCode(code: string): Promise<ValveDetailResponse> {
    const response = await this.client.get<ApiResponse<ValveDetailApiDto>>(
      `${HYDRAULIC_GIS_BASE_PATH}/valves/${encodeURIComponent(code.trim())}`
    );
    return HydraulicGisMapper.toValveDetailDomain(response.data.data);
  }

  async getNearbyValves(
    query: NearbyValvesQuery
  ): Promise<readonly NearbyValveResponse[]> {
    const url = buildUrlWithQuery(`${HYDRAULIC_GIS_BASE_PATH}/valves/nearby`, {
      latitude: query.latitude,
      longitude: query.longitude,
      radiusMeters: query.radiusMeters,
      limit: query.limit,
      valveType: query.valveType
    });

    const response =
      await this.client.get<ApiResponse<readonly NearbyValveApiDto[]>>(url);
    return HydraulicGisMapper.toNearbyValvesDomain(response.data.data);
  }

  async getAffectedConnectionsByValves(
    query: ValveAffectedConnectionsQuery
  ): Promise<ValveAffectedConnectionsResponse> {
    const url = buildUrlWithQuery(
      `${HYDRAULIC_GIS_BASE_PATH}/valves/affected-connections`,
      {
        valveCodes:
          query.valveCodes.length > 0 ? query.valveCodes.join(',') : undefined,
        onlyActive: query.onlyActive
      }
    );

    const response =
      await this.client.get<ApiResponse<ValveAffectedConnectionsApiDto>>(url);
    return HydraulicGisMapper.toAffectedConnectionsDomain(response.data.data);
  }

  async getSectorValvesSummary(): Promise<
    readonly SectorValvesSummaryResponse[]
  > {
    const response = await this.client.get<
      ApiResponse<readonly SectorValvesSummaryApiDto[]>
    >(`${HYDRAULIC_GIS_BASE_PATH}/sectors/summary`);
    return HydraulicGisMapper.toSectorSummaryDomain(response.data.data);
  }
}
