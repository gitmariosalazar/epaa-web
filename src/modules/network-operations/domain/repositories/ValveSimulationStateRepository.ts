import type { ValveSimulationState } from '../models/HydraulicSimulation';

/**
 * Domain repository port (Dependency Inversion Principle) for persisting
 * interactive valve open/close simulation state independently of storage mechanism.
 */
export interface ValveSimulationStateRepository {
  load(): ValveSimulationState;
  save(state: ValveSimulationState): void;
  clear(): void;
}
