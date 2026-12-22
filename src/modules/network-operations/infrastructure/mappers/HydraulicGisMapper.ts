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

export class HydraulicGisMapper {
  static toHydraulicMapDomain(
    dto: HydraulicMapGeoJsonApiDto | null | undefined
  ): HydraulicMapGeoJsonResponse {
    if (!dto) {
      return {
        type: 'FeatureCollection',
        metadata: {
          totalFeatures: 0,
          activeLayers: [],
          countsByLayer: {
            zoning: 0,
            regulatingValves: 0,
            controlValves: 0
          },
          availableSectors: [],
          availableDiametersMm: [],
          bbox: null
        },
        features: []
      };
    }

    return {
      type: 'FeatureCollection',
      metadata: {
        totalFeatures: dto.metadata?.totalFeatures ?? dto.features?.length ?? 0,
        activeLayers: dto.metadata?.activeLayers ?? [],
        countsByLayer: {
          zoning: dto.metadata?.countsByLayer?.zoning ?? 0,
          regulatingValves: dto.metadata?.countsByLayer?.regulatingValves ?? 0,
          controlValves: dto.metadata?.countsByLayer?.controlValves ?? 0
        },
        availableSectors: dto.metadata?.availableSectors ?? [],
        availableDiametersMm: dto.metadata?.availableDiametersMm ?? [],
        bbox: dto.metadata?.bbox ?? null
      },
      features: dto.features ?? []
    };
  }

  static toZoningGeoJsonDomain(
    dto: ZoningGeoJsonApiDto | null | undefined
  ): ZoningGeoJsonResponse {
    return {
      type: 'FeatureCollection',
      features: dto?.features ?? []
    };
  }

  static toZoningDetailDomain(
    dto: ZoningZoneDetailApiDto
  ): ZoningZoneDetailResponse {
    return {
      ...dto,
      relatedHydraulicSectors: dto.relatedHydraulicSectors ?? []
    };
  }

  static toValveGeoJsonDomain(
    dto: ValveGeoJsonApiDto | null | undefined
  ): ValveGeoJsonResponse {
    return {
      type: 'FeatureCollection',
      features: dto?.features ?? []
    };
  }

  static toValveDetailDomain(dto: ValveDetailApiDto): ValveDetailResponse {
    return { ...dto };
  }

  static toNearbyValvesDomain(
    dtos: readonly NearbyValveApiDto[] | null | undefined
  ): readonly NearbyValveResponse[] {
    return dtos ? dtos.map((item) => ({ ...item })) : [];
  }

  static toSectorSummaryDomain(
    dtos: readonly SectorValvesSummaryApiDto[] | null | undefined
  ): readonly SectorValvesSummaryResponse[] {
    return dtos
      ? dtos.map((item) => ({
          ...item,
          regulatingByDiameter: item.regulatingByDiameter ?? {}
        }))
      : [];
  }

  static toAffectedConnectionsDomain(
    dto: ValveAffectedConnectionsApiDto | null | undefined
  ): ValveAffectedConnectionsResponse {
    if (!dto) {
      return {
        type: 'FeatureCollection',
        summary: {
          requestedValveCodes: [],
          matchedValveCodes: [],
          affectedZoneIds: [],
          affectedZoneCodes: [],
          affectedSectors: [],
          totalAffectedConnections: 0,
          estimatedAffectedPeople: 0
        },
        features: []
      };
    }

    return {
      type: 'FeatureCollection',
      summary: {
        requestedValveCodes: dto.summary?.requestedValveCodes ?? [],
        matchedValveCodes: dto.summary?.matchedValveCodes ?? [],
        affectedZoneIds: dto.summary?.affectedZoneIds ?? [],
        affectedZoneCodes: dto.summary?.affectedZoneCodes ?? [],
        affectedSectors: dto.summary?.affectedSectors ?? [],
        totalAffectedConnections:
          dto.summary?.totalAffectedConnections ?? dto.features?.length ?? 0,
        estimatedAffectedPeople: dto.summary?.estimatedAffectedPeople ?? 0
      },
      features: dto.features ?? []
    };
  }
}
