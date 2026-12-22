import type { Geometry, Position } from 'geojson';
import type {
  AffectedConnectionGeoJsonFeature,
  HydraulicMapFeature,
  ValveAffectedConnectionsSummary,
  ValveGeoJsonFeature,
  ZoningGeoJsonFeature
} from '../models/HydraulicGis';
import type { ValveClosureSimulationImpact } from '../models/HydraulicSimulation';
import type {
  AffectedConnectionsFilterCriteria,
  AffectedConnectionsMetrics,
  AffectedPolygonContext,
  GeoBounds
} from '../models/AffectedConnectionsExplorer';
import { HydraulicGisVisualPolicy } from './HydraulicGisVisualPolicy';

function extendBoundsWithPosition(
  pos: Position,
  acc: { minLat: number; maxLat: number; minLng: number; maxLng: number }
): void {
  if (pos.length < 2) return;
  const [lng, lat] = pos;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
  if (lat < acc.minLat) acc.minLat = lat;
  if (lat > acc.maxLat) acc.maxLat = lat;
  if (lng < acc.minLng) acc.minLng = lng;
  if (lng > acc.maxLng) acc.maxLng = lng;
}

function extendBoundsWithGeometry(
  geometry: Geometry,
  acc: { minLat: number; maxLat: number; minLng: number; maxLng: number }
): void {
  if (geometry.type === 'Point') {
    extendBoundsWithPosition(geometry.coordinates, acc);
    return;
  }
  if (geometry.type === 'MultiPoint' || geometry.type === 'LineString') {
    for (const pos of geometry.coordinates) {
      extendBoundsWithPosition(pos, acc);
    }
    return;
  }
  if (geometry.type === 'Polygon' || geometry.type === 'MultiLineString') {
    for (const ring of geometry.coordinates) {
      for (const pos of ring) {
        extendBoundsWithPosition(pos, acc);
      }
    }
    return;
  }
  if (geometry.type === 'MultiPolygon') {
    for (const polygon of geometry.coordinates) {
      for (const ring of polygon) {
        for (const pos of ring) {
          extendBoundsWithPosition(pos, acc);
        }
      }
    }
  }
}

/**
 * Pure domain service (SRP) governing filtering, spatial bounds computation,
 * affected polygon resolution, and KPI aggregation for the Affected
 * Connections Explorer modal.
 */
export class AffectedConnectionsExplorerPolicy {
  static getConnectionKey(
    connection: AffectedConnectionGeoJsonFeature
  ): string {
    if (connection.id !== undefined && connection.id !== null) {
      return String(connection.id);
    }
    return (
      connection.properties.connectionId ||
      connection.properties.cadastralKey
    );
  }

  static matchesConnectionKey(
    a: AffectedConnectionGeoJsonFeature | null,
    b: AffectedConnectionGeoJsonFeature | null
  ): boolean {
    if (!a || !b) return false;
    return this.getConnectionKey(a) === this.getConnectionKey(b);
  }

  static filterConnections(
    connections: readonly AffectedConnectionGeoJsonFeature[],
    criteria: AffectedConnectionsFilterCriteria
  ): readonly AffectedConnectionGeoJsonFeature[] {
    const query = criteria.searchTerm.trim().toLowerCase();
    const zoneFilter = criteria.zoneCode?.trim().toUpperCase() ?? null;

    return connections.filter((conn) => {
      const p = conn.properties;

      if (zoneFilter && p.zoneCode.trim().toUpperCase() !== zoneFilter) {
        return false;
      }

      if (criteria.onlyWithMeter && !p.meterNumber?.trim()) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (
        p.cadastralKey.toLowerCase().includes(query) ||
        p.connectionId.toLowerCase().includes(query) ||
        (p.meterNumber ?? '').toLowerCase().includes(query) ||
        (p.address ?? '').toLowerCase().includes(query) ||
        (p.reference ?? '').toLowerCase().includes(query) ||
        p.zoneCode.toLowerCase().includes(query) ||
        p.sector.toLowerCase().includes(query) ||
        (p.suppliedByTank ?? '').toLowerCase().includes(query) ||
        p.closedValveCodes.some((code) => code.toLowerCase().includes(query))
      );
    });
  }

  static extractAvailableZoneCodes(
    connections: readonly AffectedConnectionGeoJsonFeature[],
    summary: ValveAffectedConnectionsSummary | null
  ): readonly string[] {
    const zones = new Set<string>();
    if (summary) {
      for (const code of summary.affectedZoneCodes) {
        if (code.trim()) zones.add(code.trim());
      }
    }
    for (const conn of connections) {
      if (conn.properties.zoneCode.trim()) {
        zones.add(conn.properties.zoneCode.trim());
      }
    }
    return Array.from(zones).sort((a, b) => a.localeCompare(b));
  }

  static computeBounds(
    geometries: readonly Geometry[],
    extraPoints: readonly { readonly lat: number; readonly lng: number }[] = []
  ): GeoBounds | null {
    const acc = {
      minLat: Infinity,
      maxLat: -Infinity,
      minLng: Infinity,
      maxLng: -Infinity
    };

    for (const geometry of geometries) {
      extendBoundsWithGeometry(geometry, acc);
    }

    for (const pt of extraPoints) {
      if (Number.isFinite(pt.lat) && Number.isFinite(pt.lng)) {
        if (pt.lat < acc.minLat) acc.minLat = pt.lat;
        if (pt.lat > acc.maxLat) acc.maxLat = pt.lat;
        if (pt.lng < acc.minLng) acc.minLng = pt.lng;
        if (pt.lng > acc.maxLng) acc.maxLng = pt.lng;
      }
    }

    if (
      !Number.isFinite(acc.minLat) ||
      !Number.isFinite(acc.maxLat) ||
      !Number.isFinite(acc.minLng) ||
      !Number.isFinite(acc.maxLng)
    ) {
      return null;
    }

    return {
      minLat: acc.minLat,
      maxLat: acc.maxLat,
      minLng: acc.minLng,
      maxLng: acc.maxLng
    };
  }

  static resolveAffectedZoneIds(
    connections: readonly AffectedConnectionGeoJsonFeature[],
    summary: ValveAffectedConnectionsSummary | null,
    simulationImpact?: ValveClosureSimulationImpact | null
  ): ReadonlySet<number> {
    const ids = new Set<number>();
    if (summary) {
      for (const id of summary.affectedZoneIds) {
        ids.add(id);
      }
    }
    if (simulationImpact) {
      for (const id of simulationImpact.affectedZoneIds) {
        ids.add(id);
      }
    }
    for (const conn of connections) {
      if (Number.isFinite(conn.properties.zoneId)) {
        ids.add(conn.properties.zoneId);
      }
    }
    return ids;
  }

  static resolveAffectedZoneCodesSet(
    connections: readonly AffectedConnectionGeoJsonFeature[],
    summary: ValveAffectedConnectionsSummary | null,
    simulationImpact?: ValveClosureSimulationImpact | null
  ): ReadonlySet<string> {
    const codes = new Set<string>();
    if (summary) {
      for (const code of summary.affectedZoneCodes) {
        codes.add(code.trim().toUpperCase());
      }
    }
    if (simulationImpact) {
      for (const zone of simulationImpact.affectedZones) {
        codes.add(zone.code.trim().toUpperCase());
      }
    }
    for (const conn of connections) {
      if (conn.properties.zoneCode) {
        codes.add(conn.properties.zoneCode.trim().toUpperCase());
      }
    }
    return codes;
  }

  static resolveClosedValveCodesSet(
    connections: readonly AffectedConnectionGeoJsonFeature[],
    summary: ValveAffectedConnectionsSummary | null,
    simulationImpact?: ValveClosureSimulationImpact | null
  ): ReadonlySet<string> {
    const codes = new Set<string>();
    if (summary) {
      for (const code of summary.matchedValveCodes) {
        codes.add(code.trim().toUpperCase());
      }
    }
    if (simulationImpact) {
      for (const code of simulationImpact.closedValveCodes) {
        codes.add(code.trim().toUpperCase());
      }
    }
    for (const conn of connections) {
      for (const code of conn.properties.closedValveCodes) {
        codes.add(code.trim().toUpperCase());
      }
    }
    return codes;
  }

  static resolvePolygonContext(params: {
    readonly hydraulicMapFeatures: readonly HydraulicMapFeature[];
    readonly fallbackZoningFeatures?: readonly ZoningGeoJsonFeature[];
    readonly connections: readonly AffectedConnectionGeoJsonFeature[];
    readonly summary: ValveAffectedConnectionsSummary | null;
    readonly simulationImpact?: ValveClosureSimulationImpact | null;
  }): AffectedPolygonContext {
    const {
      hydraulicMapFeatures,
      fallbackZoningFeatures = [],
      connections,
      summary,
      simulationImpact
    } = params;

    const affectedZoneIds = this.resolveAffectedZoneIds(
      connections,
      summary,
      simulationImpact
    );
    const affectedZoneCodes = this.resolveAffectedZoneCodesSet(
      connections,
      summary,
      simulationImpact
    );
    const closedValveCodes = this.resolveClosedValveCodesSet(
      connections,
      summary,
      simulationImpact
    );

    const zoningById = new Map<number, ZoningGeoJsonFeature>();
    const closedValves: ValveGeoJsonFeature[] = [];

    for (const feature of hydraulicMapFeatures) {
      if (HydraulicGisVisualPolicy.isZoningFeature(feature)) {
        zoningById.set(feature.properties.zoneId, feature);
      } else if (HydraulicGisVisualPolicy.isValveFeature(feature)) {
        if (closedValveCodes.has(feature.properties.code.trim().toUpperCase())) {
          closedValves.push(feature);
        }
      }
    }

    for (const fallbackZone of fallbackZoningFeatures) {
      if (!zoningById.has(fallbackZone.properties.zoneId)) {
        zoningById.set(fallbackZone.properties.zoneId, fallbackZone);
      }
    }

    const affectedPolygons: ZoningGeoJsonFeature[] = [];
    const contextPolygons: ZoningGeoJsonFeature[] = [];

    for (const zone of zoningById.values()) {
      const matchesById = affectedZoneIds.has(zone.properties.zoneId);
      const matchesByCode = affectedZoneCodes.has(
        zone.properties.code.trim().toUpperCase()
      );
      if (matchesById || matchesByCode) {
        affectedPolygons.push(zone);
      } else {
        contextPolygons.push(zone);
      }
    }

    affectedPolygons.sort((a, b) =>
      a.properties.code.localeCompare(b.properties.code)
    );

    // Compute bounds encompassing the complete affected polygon(s), closed valves, and connections
    const geometries: Geometry[] = affectedPolygons.map((z) => z.geometry);
    const extraPoints: { lat: number; lng: number }[] = [
      ...closedValves.map((v) => ({
        lat: v.properties.latitude,
        lng: v.properties.longitude
      })),
      ...connections.map((c) => ({
        lat: c.properties.latitude,
        lng: c.properties.longitude
      }))
    ];

    const bounds = this.computeBounds(geometries, extraPoints);

    return {
      affectedPolygons,
      contextPolygons,
      closedValves,
      bounds
    };
  }

  static computeZoneBounds(
    affectedPolygons: readonly ZoningGeoJsonFeature[],
    connections: readonly AffectedConnectionGeoJsonFeature[],
    zoneCode: string
  ): GeoBounds | null {
    const normalized = zoneCode.trim().toUpperCase();
    const matchingPolygons = affectedPolygons.filter(
      (p) => p.properties.code.trim().toUpperCase() === normalized
    );
    const matchingConnections = connections.filter(
      (c) => c.properties.zoneCode.trim().toUpperCase() === normalized
    );

    return this.computeBounds(
      matchingPolygons.map((p) => p.geometry),
      matchingConnections.map((c) => ({
        lat: c.properties.latitude,
        lng: c.properties.longitude
      }))
    );
  }

  static computeMetrics(params: {
    readonly allConnections: readonly AffectedConnectionGeoJsonFeature[];
    readonly filteredConnections: readonly AffectedConnectionGeoJsonFeature[];
    readonly summary: ValveAffectedConnectionsSummary | null;
    readonly affectedPolygons: readonly ZoningGeoJsonFeature[];
    readonly simulationImpact?: ValveClosureSimulationImpact | null;
  }): AffectedConnectionsMetrics {
    const {
      allConnections,
      filteredConnections,
      summary,
      affectedPolygons,
      simulationImpact
    } = params;

    let withMeterCount = 0;
    let filteredPeopleSum = 0;

    for (const conn of filteredConnections) {
      if (conn.properties.meterNumber?.trim()) {
        withMeterCount += 1;
      }
      if (
        typeof conn.properties.peopleCount === 'number' &&
        Number.isFinite(conn.properties.peopleCount) &&
        conn.properties.peopleCount > 0
      ) {
        filteredPeopleSum += conn.properties.peopleCount;
      }
    }

    const isFiltered = filteredConnections.length !== allConnections.length;
    const estimatedPeopleCount = isFiltered
      ? filteredPeopleSum
      : summary?.estimatedAffectedPeople ?? filteredPeopleSum;

    const polygonAreaSum = affectedPolygons.reduce(
      (acc, poly) => acc + (poly.properties.areaHectares ?? 0),
      0
    );

    const affectedAreaHectares =
      polygonAreaSum > 0
        ? Number(polygonAreaSum.toFixed(2))
        : (simulationImpact?.totalAffectedAreaHectares ?? 0);

    const affectedZonesCount =
      summary?.affectedZoneCodes.length ||
      affectedPolygons.length ||
      simulationImpact?.affectedZones.length ||
      0;

    const closedValvesCount =
      summary?.matchedValveCodes.length ||
      simulationImpact?.closedValves.length ||
      0;

    return {
      totalCount: summary?.totalAffectedConnections ?? allConnections.length,
      filteredCount: filteredConnections.length,
      affectedZonesCount,
      closedValvesCount,
      estimatedPeopleCount,
      affectedAreaHectares,
      withMeterCount
    };
  }
}
