/**
 * Domain models for the Service Connections Map Legend and operational metrics.
 *
 * Clean Architecture: Pure domain types with zero UI/framework dependencies.
 * Follows `erasableSyntaxOnly` (as const objects + derived union types).
 */

export const ConnectionLegendSymbolType = {
  PIN: 'pin',
  PULSE_DOT: 'pulse-dot',
  RING: 'ring',
  DOT: 'dot'
} as const;

export type ConnectionLegendSymbolTypeValue =
  (typeof ConnectionLegendSymbolType)[keyof typeof ConnectionLegendSymbolType];

export const ConnectionLegendCategory = {
  MARKERS: 'MARKERS',
  STATUS_AND_SERVICES: 'STATUS_AND_SERVICES',
  ADVANCEMENT_STATUS: 'ADVANCEMENT_STATUS',
  FIELD_COVERAGE: 'FIELD_COVERAGE'
} as const;

export type ConnectionLegendCategoryValue =
  (typeof ConnectionLegendCategory)[keyof typeof ConnectionLegendCategory];

export interface ConnectionMapLegendItem {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly category: ConnectionLegendCategoryValue;
  readonly symbolType: ConnectionLegendSymbolTypeValue;
  readonly colorHex: string;
  readonly count?: number;
}

export interface ConnectionMapLegendGroup {
  readonly category: ConnectionLegendCategoryValue;
  readonly title: string;
  readonly items: readonly ConnectionMapLegendItem[];
}

export interface ConnectionMapMetricsSnapshot {
  readonly totalConnections: number;
  readonly georeferencedCount: number;
  readonly visibleInViewportCount: number;
  readonly activeCount: number;
  readonly restrictedOrInactiveCount: number;
  readonly withIncidentsCount: number;
  readonly withSewerageCount: number;
}
