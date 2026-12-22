import type { ValveCategory } from './HydraulicGis';

export type MapDisplayMode = 'all' | 'network_only' | 'zoning_only';

export type ValveSimulationStatus = 'open' | 'closed';

export interface ValveSimulationState {
  readonly closedValveCodes: readonly string[];
  readonly isSimulationMode: boolean;
  readonly updatedAt: string;
}

export interface ClosedValveSnapshot {
  readonly code: string;
  readonly name: string;
  readonly valveType: ValveCategory;
  readonly diameter: string | null;
  readonly sector: string | null;
  readonly zoneId: number | null;
  readonly zoneCode: string | null;
  readonly latitude: number;
  readonly longitude: number;
}

export interface AffectedZoneSummary {
  readonly zoneId: number;
  readonly code: string;
  readonly sector: string;
  readonly areaHectares: number | null;
  readonly closedValveCodes: readonly string[];
  readonly totalValvesInZone: number;
  readonly centroidLatitude: number | null;
  readonly centroidLongitude: number | null;
}

export interface ValveClosureSimulationImpact {
  readonly isActive: boolean;
  readonly closedValveCodes: ReadonlySet<string>;
  readonly closedValves: readonly ClosedValveSnapshot[];
  readonly affectedZoneIds: ReadonlySet<number>;
  readonly affectedZones: readonly AffectedZoneSummary[];
  readonly affectedSectors: readonly string[];
  readonly totalAffectedAreaHectares: number;
}

export const DEFAULT_VALVE_SIMULATION_STATE: Readonly<ValveSimulationState> = {
  closedValveCodes: [],
  isSimulationMode: false,
  updatedAt: ''
};
