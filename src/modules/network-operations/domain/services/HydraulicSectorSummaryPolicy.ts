import type { SectorValvesSummaryResponse } from '../models/HydraulicGis';

export interface SectorSummaryAggregate {
  readonly sectorCount: number;
  readonly totalZones: number;
  readonly polygonZones: number;
  readonly totalRegulatingValves: number;
  readonly totalControlValves: number;
  readonly totalValves: number;
}

/**
 * Pure domain policy for aggregating and formatting operational hydraulic
 * sector summary metrics without UI dependencies.
 */
export class HydraulicSectorSummaryPolicy {
  public static computeAggregate(
    summaries: readonly SectorValvesSummaryResponse[]
  ): SectorSummaryAggregate {
    return summaries.reduce<SectorSummaryAggregate>(
      (acc, item) => ({
        sectorCount: acc.sectorCount + 1,
        totalZones: acc.totalZones + item.totalZones,
        polygonZones: acc.polygonZones + item.polygonZones,
        totalRegulatingValves:
          acc.totalRegulatingValves + item.totalRegulatingValves,
        totalControlValves: acc.totalControlValves + item.totalControlValves,
        totalValves: acc.totalValves + item.totalValves
      }),
      {
        sectorCount: 0,
        totalZones: 0,
        polygonZones: 0,
        totalRegulatingValves: 0,
        totalControlValves: 0,
        totalValves: 0
      }
    );
  }

  public static formatRegulatingDiameterDetail(
    regulatingByDiameter: Readonly<Record<string, number>>
  ): string {
    return Object.entries(regulatingByDiameter)
      .map(([diameter, count]) => `${diameter}: ${count}`)
      .join(' · ');
  }
}
