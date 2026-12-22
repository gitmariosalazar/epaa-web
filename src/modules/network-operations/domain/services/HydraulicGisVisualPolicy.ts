import type { Geometry, Position } from 'geojson';
import type { GeoJsonFeature } from '../models/GeoJsonFeature';
import type {
  AffectedConnectionGeoJsonFeature,
  HydraulicMapFeature,
  ValveGeoJsonFeature,
  ZoningGeoJsonFeature
} from '../models/HydraulicGis';
import type { ValveClosureSimulationImpact } from '../models/HydraulicSimulation';

export type HydraulicRgbaColor = [number, number, number, number];

export interface HydraulicPolygonStyle {
  readonly fillColor: HydraulicRgbaColor;
  readonly lineColor: HydraulicRgbaColor;
  readonly lineWidth: number;
}

export interface HydraulicValveStyle {
  readonly fillColor: HydraulicRgbaColor;
  readonly lineColor: HydraulicRgbaColor;
  readonly radius: number;
  readonly lineWidth: number;
}

const DEFAULT_RGB: readonly [number, number, number] = [14, 165, 233];
const SELECTED_FILL: HydraulicRgbaColor = [250, 204, 21, 128]; // Luminous gold (~50%)
const SELECTED_LINE: HydraulicRgbaColor = [254, 240, 138, 255]; // High-contrast bright gold
const AFFECTED_FILL: HydraulicRgbaColor = [220, 38, 38, 118]; // Crimson translucent (~46%)
const AFFECTED_SELECTED_FILL: HydraulicRgbaColor = [220, 38, 38, 178]; // Deep vibrant crimson when focused
const AFFECTED_LINE: HydraulicRgbaColor = [239, 68, 68, 255]; // Vibrant red border
const AFFECTED_SELECTED_LINE: HydraulicRgbaColor = [250, 204, 21, 255]; // Bright gold border on selected cut zone
const CLOSED_VALVE_FILL: HydraulicRgbaColor = [185, 28, 28, 255]; // Deep crimson
const CLOSED_VALVE_LINE: HydraulicRgbaColor = [254, 240, 138, 255]; // High-contrast yellow/gold halo

// Distinct high-contrast palette reserved EXCLUSIVELY for tank coverage polygons
// (never collides with zoning sector colors or crimson simulation alert).
const TANK_POLYGON_NAMED_COLORS: Readonly<Record<string, string>> = {
  'COB-RANCHO': '#D946EF', // Electric Fuchsia
  'COB-GRAL-ENRIQUEZ': '#84CC16' // Vibrant Lime
};

const TANK_POLYGON_FALLBACK_PALETTE: readonly string[] = [
  '#D946EF', // Fuchsia
  '#84CC16', // Lime
  '#F97316', // Vivid Orange
  '#A855F7', // Bright Purple
  '#22D3EE', // Electric Cyan
  '#EAB308' // Bright Yellow
];

/**
 * Pure domain policy for classifying, styling, and formatting tooltips for
 * Hydraulic GIS features (zoning polygons, regulating valves, control valves).
 */
export class HydraulicGisVisualPolicy {
  static isZoningFeature(
    feature: unknown
  ): feature is ZoningGeoJsonFeature {
    if (!feature || typeof feature !== 'object') return false;
    const candidate = feature as Partial<ZoningGeoJsonFeature>;
    const nodeType = candidate.properties?.nodeType;
    return nodeType === 'ZONING_POLYGON' || nodeType === 'ZONING_LINE';
  }

  static isValveFeature(feature: unknown): feature is ValveGeoJsonFeature {
    if (!feature || typeof feature !== 'object') return false;
    const candidate = feature as Partial<ValveGeoJsonFeature>;
    const nodeType = candidate.properties?.nodeType;
    return nodeType === 'REGULATING_VALVE' || nodeType === 'CONTROL_VALVE';
  }

  static isHydraulicMapFeature(
    feature: unknown
  ): feature is HydraulicMapFeature {
    return this.isZoningFeature(feature) || this.isValveFeature(feature);
  }

  static isAffectedConnectionFeature(
    feature: unknown
  ): feature is AffectedConnectionGeoJsonFeature {
    if (!feature || typeof feature !== 'object') return false;
    const candidate = feature as Partial<AffectedConnectionGeoJsonFeature>;
    return candidate.properties?.nodeType === 'AFFECTED_CONNECTION';
  }

  static getAffectedConnectionStyle(isSelected: boolean): HydraulicValveStyle {
    return {
      fillColor: isSelected ? [250, 204, 21, 255] : [249, 115, 22, 245], // Vivid Orange-500 on crimson polygon
      lineColor: [255, 255, 255, 255],
      radius: isSelected ? 8.5 : 5.5,
      lineWidth: isSelected ? 2.8 : 1.4
    };
  }

  static buildAffectedConnectionTooltipHtml(
    feature: AffectedConnectionGeoJsonFeature
  ): string {
    const p = feature.properties;
    return [
      `<div style="background:#9a3412;color:#ffedd5;padding:3px 7px;border-radius:4px;font-size:11px;font-weight:700;margin-bottom:4px">🏠 ACOMETIDA AFECTADA POR CORTE</div>`,
      `<strong>Clave Catastral:</strong> ${p.cadastralKey}`,
      p.meterNumber
        ? `<div style="color:#38bdf8;font-size:11px;margin-top:2px">Medidor: ${p.meterNumber}</div>`
        : '',
      p.address
        ? `<div style="color:#cbd5e1;font-size:11px;margin-top:2px">${p.address}</div>`
        : '',
      `<div style="color:#fca5a5;font-size:11px;margin-top:2px">Zona: ${p.zoneCode} (${p.sector}) · Válvulas: ${p.closedValveCodes.join(', ')}</div>`,
      p.suppliedByTank
        ? `<div style="color:#c4b5fd;font-size:11px;margin-top:2px">Tanque: ${p.suppliedByTank}</div>`
        : ''
    ].join('');
  }

  static parseHexToRgba(hex: string | undefined, alpha: number): HydraulicRgbaColor {
    if (!hex) {
      return [DEFAULT_RGB[0], DEFAULT_RGB[1], DEFAULT_RGB[2], alpha];
    }
    const clean = hex.trim().replace(/^#/, '');
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
      return [DEFAULT_RGB[0], DEFAULT_RGB[1], DEFAULT_RGB[2], alpha];
    }
    return [
      Number.parseInt(clean.slice(0, 2), 16),
      Number.parseInt(clean.slice(2, 4), 16),
      Number.parseInt(clean.slice(4, 6), 16),
      alpha
    ];
  }

  static resolveTankPolygonHex(feature: GeoJsonFeature): string {
    const code = feature.properties.code?.trim().toUpperCase() ?? '';
    if (code && TANK_POLYGON_NAMED_COLORS[code]) {
      return TANK_POLYGON_NAMED_COLORS[code];
    }

    const seed = code || feature.properties.name || String(feature.id ?? 'tank');
    let hash = 0;
    for (let i = 0; i < seed.length; i += 1) {
      hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }
    return TANK_POLYGON_FALLBACK_PALETTE[
      hash % TANK_POLYGON_FALLBACK_PALETTE.length
    ];
  }

  static getTankPolygonStyle(
    feature: GeoJsonFeature,
    isSelected: boolean
  ): HydraulicPolygonStyle {
    const hex = this.resolveTankPolygonHex(feature);
    return {
      fillColor: this.parseHexToRgba(hex, isSelected ? 92 : 52),
      lineColor: isSelected
        ? [255, 255, 255, 255]
        : this.parseHexToRgba(hex, 255),
      lineWidth: isSelected ? 5 : 3.5
    };
  }

  static getTankPolygonBadgeBackground(
    feature: GeoJsonFeature
  ): HydraulicRgbaColor {
    const hex = this.resolveTankPolygonHex(feature);
    const [r, g, b] = this.parseHexToRgba(hex, 235);
    // Darken slightly for crisp white text contrast
    return [
      Math.round(r * 0.62),
      Math.round(g * 0.62),
      Math.round(b * 0.62),
      235
    ];
  }

  static computeGeometryCentroidLngLat(
    geometry: Geometry
  ): [number, number] | null {
    const pts: Position[] = [];
    if (geometry.type === 'Point') {
      if (geometry.coordinates.length >= 2) {
        return [geometry.coordinates[0], geometry.coordinates[1]];
      }
      return null;
    }
    if (geometry.type === 'Polygon') {
      for (const ring of geometry.coordinates) pts.push(...ring);
    } else if (geometry.type === 'MultiPolygon') {
      for (const poly of geometry.coordinates) {
        for (const ring of poly) pts.push(...ring);
      }
    } else if (geometry.type === 'LineString') {
      pts.push(...geometry.coordinates);
    } else if (geometry.type === 'MultiLineString') {
      for (const line of geometry.coordinates) pts.push(...line);
    }

    if (pts.length === 0) return null;

    let minLng = Infinity;
    let maxLng = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;
    for (const pos of pts) {
      if (pos.length < 2) continue;
      if (pos[0] < minLng) minLng = pos[0];
      if (pos[0] > maxLng) maxLng = pos[0];
      if (pos[1] < minLat) minLat = pos[1];
      if (pos[1] > maxLat) maxLat = pos[1];
    }
    if (!Number.isFinite(minLng)) return null;
    return [(minLng + maxLng) / 2, (minLat + maxLat) / 2];
  }

  static getZoningStyle(
    feature: ZoningGeoJsonFeature,
    isSelected: boolean,
    isSectorFiltered: boolean,
    isAffectedByClosure = false,
    hasAnySelectedZone = false
  ): HydraulicPolygonStyle {
    if (isAffectedByClosure) {
      return {
        fillColor: isSelected
          ? AFFECTED_SELECTED_FILL
          : hasAnySelectedZone
            ? [220, 38, 38, 72]
            : AFFECTED_FILL,
        lineColor: isSelected ? AFFECTED_SELECTED_LINE : AFFECTED_LINE,
        lineWidth: isSelected ? 6 : 3.5
      };
    }

    if (isSelected) {
      return {
        fillColor: SELECTED_FILL,
        lineColor: SELECTED_LINE,
        lineWidth: 5.5
      };
    }

    const fillAlpha = hasAnySelectedZone ? 16 : isSectorFiltered ? 52 : 34;
    const lineAlpha = hasAnySelectedZone ? 115 : isSectorFiltered ? 235 : 195;

    return {
      fillColor: this.parseHexToRgba(feature.properties.colorMarker, fillAlpha),
      lineColor: this.parseHexToRgba(feature.properties.colorMarker, lineAlpha),
      lineWidth: hasAnySelectedZone ? 1.2 : isSectorFiltered ? 2.4 : 1.75
    };
  }

  static getValveStyle(
    feature: ValveGeoJsonFeature,
    isSelected: boolean,
    isClosed = false,
    isSimulationMode = false
  ): HydraulicValveStyle {
    const props = feature.properties;
    const isRegulating = props.valveType === 'regulating';

    const baseRadius = isRegulating
      ? this.resolveRegulatingRadius(props.diameterMm)
      : 6.5;

    if (isClosed) {
      return {
        fillColor: CLOSED_VALVE_FILL,
        lineColor: CLOSED_VALVE_LINE,
        radius: isSelected ? baseRadius + 4.5 : baseRadius + 3.5,
        lineWidth: isSelected ? 4 : 3.2
      };
    }

    const modeBoost = isSimulationMode ? 2 : 0;

    return {
      fillColor: this.parseHexToRgba(props.colorMarker, 245),
      lineColor: isSelected
        ? [250, 204, 21, 255]
        : isSimulationMode
          ? [254, 226, 226, 255]
          : props.onZoneBoundary
            ? [254, 202, 202, 255]
            : [255, 255, 255, 255],
      radius: (isSelected ? baseRadius + 3 : baseRadius) + modeBoost,
      lineWidth: isSelected
        ? 3.5
        : isSimulationMode
          ? 2.8
          : isRegulating
            ? 2.2
            : 1.8
    };
  }

  private static resolveRegulatingRadius(diameterMm: number | null): number {
    if (diameterMm === null) return 8;
    if (diameterMm >= 90) return 11;
    if (diameterMm >= 50) return 9.5;
    if (diameterMm >= 40) return 8.5;
    return 7.5;
  }

  static buildTooltipHtml(
    feature: HydraulicMapFeature,
    simulationImpact?: ValveClosureSimulationImpact,
    isSimulationMode = false
  ): string {
    if (this.isZoningFeature(feature)) {
      const p = feature.properties;
      const areaLabel =
        p.areaHectares !== null
          ? `${p.areaHectares.toFixed(2)} ha`
          : 'Línea aux.';
      const affectedZone = simulationImpact?.affectedZones.find(
        (z) => z.zoneId === p.zoneId
      );
      const affectedBanner = affectedZone
        ? `<div style="background:#b91c1c;color:#fef2f2;padding:4px 7px;border-radius:4px;font-size:11px;font-weight:700;margin-bottom:5px">⛔ ZONA AFECTADA POR CORTE (${affectedZone.closedValveCodes.join(', ')})</div>`
        : '';
      const closedNote = p.autoClosed
        ? `<div style="color:#fbbf24;font-size:11px;margin-top:2px">Polígono autocerrado (brecha CAD: ${p.closureGapMeters} m)</div>`
        : '';
      const simActionHint = isSimulationMode
        ? affectedZone
          ? `<div style="margin-top:6px;padding:4px 7px;border-radius:5px;background:#065f46;color:#d1fae5;font-size:11px;font-weight:700">🔓 Clic en zona para RESTAURAR servicio</div>`
          : p.totalValvesCount > 0
            ? `<div style="margin-top:6px;padding:4px 7px;border-radius:5px;background:#991b1b;color:#fee2e2;font-size:11px;font-weight:700">🔒 Clic en zona para SIMULAR CORTE (${p.totalValvesCount} válvulas)</div>`
            : `<div style="margin-top:6px;color:#94a3b8;font-size:11px">ℹ️ Zona sin válvulas asociadas para corte</div>`
        : '';

      return [
        affectedBanner,
        `<strong>🗺️ Zonificación:</strong> ${p.sector}`,
        `<div style="color:#38bdf8;font-size:11px;margin-top:2px">Código: ${p.code} | Área: ${areaLabel}</div>`,
        `<div style="color:#cbd5e1;font-size:11px;margin-top:2px">Válvulas: ${p.regulatingValvesCount} reguladoras · ${p.controlValvesCount} control (${p.totalValvesCount} total)</div>`,
        closedNote,
        simActionHint
      ].join('');
    }

    const p = feature.properties;
    const isReg = p.valveType === 'regulating';
    const isClosed =
      simulationImpact?.closedValveCodes.has(p.code.toUpperCase()) ?? false;
    const title = isReg
      ? `⚙️ Válvula Reguladora ${p.diameter ?? ''}`.trim()
      : '🔵 Válvula de Control';
    const statusBadge = isClosed
      ? `<div style="background:#b91c1c;color:#fef2f2;padding:3px 7px;border-radius:4px;font-size:11px;font-weight:700;margin-bottom:5px">🔒 SIMULACIÓN: VÁLVULA CERRADA (CORTE ACTIVO)</div>`
      : `<div style="color:#4ade80;font-size:11px;font-weight:600;margin-top:2px">🟢 Estado simulado: Abierta</div>`;
    const boundaryNote = p.onZoneBoundary
      ? `<div style="color:#fca5a5;font-size:11px;margin-top:2px">En borde de zona (${p.distanceToZoneMeters} m)</div>`
      : '';
    const simActionHint = isSimulationMode
      ? isClosed
        ? `<div style="margin-top:6px;padding:4px 7px;border-radius:5px;background:#065f46;color:#d1fae5;font-size:11px;font-weight:700">🔓 Clic para ABRIR válvula (restaurar flujo)</div>`
        : `<div style="margin-top:6px;padding:4px 7px;border-radius:5px;background:#991b1b;color:#fee2e2;font-size:11px;font-weight:700">🔒 Clic para CERRAR válvula (simular corte)</div>`
      : '';

    return [
      isClosed ? statusBadge : '',
      `<strong>${title}</strong>`,
      `<div style="color:#38bdf8;font-size:11px;margin-top:2px">Código: ${p.code}${p.zoneCode ? ` · Zona: ${p.zoneCode}` : ''}</div>`,
      `<div style="color:#cbd5e1;font-size:11px;margin-top:2px">Sector: ${p.sector ?? 'Sin asignar'}</div>`,
      `<div style="color:#94a3b8;font-size:11px;margin-top:2px">Coord.: ${p.latitude.toFixed(6)}, ${p.longitude.toFixed(6)}</div>`,
      !isClosed ? statusBadge : '',
      boundaryNote,
      simActionHint
    ].join('');
  }
}
