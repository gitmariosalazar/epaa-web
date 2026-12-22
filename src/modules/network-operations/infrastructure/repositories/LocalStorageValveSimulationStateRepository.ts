import {
  DEFAULT_VALVE_SIMULATION_STATE,
  type ValveSimulationState
} from '../../domain/models/HydraulicSimulation';
import type { ValveSimulationStateRepository } from '../../domain/repositories/ValveSimulationStateRepository';
import { HydraulicSimulationPolicy } from '../../domain/services/HydraulicSimulationPolicy';

const STORAGE_KEY = 'epaa.network-operations.valve-simulation.v1';

interface RawStoredSimulationState {
  closedValveCodes?: unknown;
  isSimulationMode?: unknown;
  updatedAt?: unknown;
}

export class LocalStorageValveSimulationStateRepository
  implements ValveSimulationStateRepository
{
  load(): ValveSimulationState {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_VALVE_SIMULATION_STATE };
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { ...DEFAULT_VALVE_SIMULATION_STATE };
      }

      const parsed = JSON.parse(raw) as RawStoredSimulationState;
      const closedValveCodes = Array.isArray(parsed.closedValveCodes)
        ? Array.from(
            new Set(
              parsed.closedValveCodes
                .filter((item): item is string => typeof item === 'string')
                .map((code) => HydraulicSimulationPolicy.normalizeCode(code))
                .filter(Boolean)
            )
          )
        : [];

      const isSimulationMode =
        typeof parsed.isSimulationMode === 'boolean'
          ? parsed.isSimulationMode
          : false;

      const updatedAt =
        typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '';

      return {
        closedValveCodes,
        isSimulationMode,
        updatedAt
      };
    } catch {
      return { ...DEFAULT_VALVE_SIMULATION_STATE };
    }
  }

  save(state: ValveSimulationState): void {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Non-fatal: ignore quota or private-mode storage failures
    }
  }

  clear(): void {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }

    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Non-fatal
    }
  }
}
