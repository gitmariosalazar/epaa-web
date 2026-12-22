import type { Geometry, Position } from 'geojson';
import type {
  HydraulicMapFeature,
  ValveGeoJsonFeature,
  ZoningGeoJsonFeature
} from '../models/HydraulicGis';
import type {
  AffectedZoneSummary,
  ClosedValveSnapshot,
  MapDisplayMode,
  ValveClosureSimulationImpact
} from '../models/HydraulicSimulation';
import { HydraulicGisVisualPolicy } from './HydraulicGisVisualPolicy';

export interface MapModeVisibilityFlags {
  readonly showScadaNetwork: boolean;
  readonly showHydraulicGis: boolean;
}

function collectPositions(geometry: Geometry, acc: Position[]): void {
  if (geometry.type === 'Point') {
    acc.push(geometry.coordinates);
    return;
  }
  if (geometry.type === 'LineString' || geometry.type === 'MultiPoint') {
    for (const pos of geometry.coordinates) {
      acc.push(pos);
    }
    return;
  }
  if (geometry.type === 'Polygon' || geometry.type === 'MultiLineString') {
    for (const ring of geometry.coordinates) {
      for (const pos of ring) {
        acc.push(pos);
      }
    }
    return;
  }
  if (geometry.type === 'MultiPolygon') {
    for (const poly of geometry.coordinates) {
      for (const ring of poly) {
        for (const pos of ring) {
          acc.push(pos);
        }
      }
    }
  }
}

function computeApproximateCentroid(
  geometry: Geometry
): { readonly lat: number; readonly lng: number } | null {
  const positions: Position[] = [];
  collectPositions(geometry, positions);
  if (positions.length === 0) return null;

  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  for (const pos of positions) {
    if (pos.length < 2) continue;
    const [lng, lat] = pos;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }

  if (!Number.isFinite(minLng)) return null;
  return {
    lat: Number(((minLat + maxLat) / 2).toFixed(6)),
    lng: Number(((minLng + maxLng) / 2).toFixed(6))
  };
}

/**
 * Pure domain policy governing:
 * 1. Map display mode visibility (all / network_only / zoning_only).
 * 2. Immutable transitions for opening/closing single valves or entire zones.
 * 3. Spatial impact calculation of closed valves on zoning polygons.
 */
export class HydraulicSimulationPolicy {
  static normalizeCode(code: string): string {
    return code.trim().toUpperCase();
  }

  static resolveDisplayModeFlags(mode: MapDisplayMode): MapModeVisibilityFlags {
    switch (mode) {
      case 'network_only':
        return { showScadaNetwork: true, showHydraulicGis: false };
      case 'zoning_only':
        return { showScadaNetwork: false, showHydraulicGis: true };
      case 'all':
      default:
        return { showScadaNetwork: true, showHydraulicGis: true };
    }
  }

  static toggleValveCode(
    closedCodes: readonly string[],
    rawCode: string
  ): readonly string[] {
    const code = this.normalizeCode(rawCode);
    if (!code) return closedCodes;

    const normalizedExisting = closedCodes.map((c) => this.normalizeCode(c));
    if (normalizedExisting.includes(code)) {
      return normalizedExisting.filter((item) => item !== code);
    }
    return [...normalizedExisting, code];
  }

  static closeValveCodes(
    closedCodes: readonly string[],
    rawCodesToClose: readonly string[]
  ): readonly string[] {
    const result = new Set<string>(
      closedCodes.map((c) => this.normalizeCode(c)).filter(Boolean)
    );
    for (const raw of rawCodesToClose) {
      const normalized = this.normalizeCode(raw);
      if (normalized) result.add(normalized);
    }
    return Array.from(result);
  }

  static openValveCodes(
    closedCodes: readonly string[],
    rawCodesToOpen: readonly string[]
  ): readonly string[] {
    const toRemove = new Set<string>(
      rawCodesToOpen.map((c) => this.normalizeCode(c)).filter(Boolean)
    );
    return closedCodes
      .map((c) => this.normalizeCode(c))
      .filter((code) => code.length > 0 && !toRemove.has(code));
  }

  static extractValvesInZone(
    features: readonly HydraulicMapFeature[],
    zoneId: number
  ): readonly ValveGeoJsonFeature[] {
    return features.filter(
      (feature): feature is ValveGeoJsonFeature =>
        HydraulicGisVisualPolicy.isValveFeature(feature) &&
        feature.properties.zoneId === zoneId
    );
  }

  static computeClosureImpact(
    features: readonly HydraulicMapFeature[],
    closedValveCodes: ReadonlySet<string>
  ): ValveClosureSimulationImpact {
    if (closedValveCodes.size === 0) {
      return {
        isActive: false,
        closedValveCodes,
        closedValves: [],
        affectedZoneIds: new Set<number>(),
        affectedZones: [],
        affectedSectors: [],
        totalAffectedAreaHectares: 0
      };
    }

    const zoningById = new Map<number, ZoningGeoJsonFeature>();
    const valvesByCode = new Map<string, ValveGeoJsonFeature>();

    for (const feature of features) {
      if (HydraulicGisVisualPolicy.isZoningFeature(feature)) {
        zoningById.set(feature.properties.zoneId, feature);
      } else if (HydraulicGisVisualPolicy.isValveFeature(feature)) {
        valvesByCode.set(
          this.normalizeCode(feature.properties.code),
          feature
        );
      }
    }

    const closedValves: ClosedValveSnapshot[] = [];
    const zoneToClosedCodes = new Map<number, string[]>();
    const affectedSectorsSet = new Set<string>();

    for (const rawCode of closedValveCodes) {
      const normalizedCode = this.normalizeCode(rawCode);
      const valve = valvesByCode.get(normalizedCode);
      if (!valve) continue;

      const props = valve.properties;
      closedValves.push({
        code: props.code,
        name: props.name,
        valveType: props.valveType,
        diameter: props.diameter,
        sector: props.sector,
        zoneId: props.zoneId,
        zoneCode: props.zoneCode,
        latitude: props.latitude,
        longitude: props.longitude
      });

      if (props.sector) {
        affectedSectorsSet.add(props.sector);
      }

      if (props.zoneId !== null) {
        const list = zoneToClosedCodes.get(props.zoneId) ?? [];
        list.push(props.code);
        zoneToClosedCodes.set(props.zoneId, list);
      }
    }

    const affectedZoneIds = new Set<number>(zoneToClosedCodes.keys());
    const affectedZones: AffectedZoneSummary[] = [];
    let totalAreaHa = 0;

    for (const [zoneId, valveCodes] of zoneToClosedCodes.entries()) {
      const zone = zoningById.get(zoneId);
      if (!zone) continue;

      const props = zone.properties;
      if (props.areaHectares !== null) {
        totalAreaHa += props.areaHectares;
      }
      affectedSectorsSet.add(props.sector);

      const centroid = computeApproximateCentroid(zone.geometry);
      affectedZones.push({
        zoneId,
        code: props.code,
        sector: props.sector,
        areaHectares: props.areaHectares,
        closedValveCodes: valveCodes,
        totalValvesInZone: props.totalValvesCount,
        centroidLatitude: centroid?.lat ?? null,
        centroidLongitude: centroid?.lng ?? null
      });
    }

    affectedZones.sort((a, b) => a.code.localeCompare(b.code));

    return {
      isActive: closedValves.length > 0,
      closedValveCodes,
      closedValves,
      affectedZoneIds,
      affectedZones,
      affectedSectors: Array.from(affectedSectorsSet).sort((a, b) =>
        a.localeCompare(b)
      ),
      totalAffectedAreaHectares: Number(totalAreaHa.toFixed(2))
    };
  }
}
