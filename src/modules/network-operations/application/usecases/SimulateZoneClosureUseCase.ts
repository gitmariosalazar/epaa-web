import type { HydraulicMapFeature } from '../../domain/models/HydraulicGis';
import type {
  ValveSimulationState,
  ValveSimulationStatus
} from '../../domain/models/HydraulicSimulation';
import type { ValveSimulationStateRepository } from '../../domain/repositories/ValveSimulationStateRepository';
import { HydraulicSimulationPolicy } from '../../domain/services/HydraulicSimulationPolicy';

export interface SimulateZoneClosureInput {
  readonly currentState: ValveSimulationState;
  readonly features: readonly HydraulicMapFeature[];
  readonly zoneId: number;
  readonly targetStatus: ValveSimulationStatus;
}

export class SimulateZoneClosureUseCase {
  private readonly repository: ValveSimulationStateRepository;

  constructor(repository: ValveSimulationStateRepository) {
    this.repository = repository;
  }

  execute(input: SimulateZoneClosureInput): ValveSimulationState {
    const { currentState, features, zoneId, targetStatus } = input;
    const zoneValves = HydraulicSimulationPolicy.extractValvesInZone(
      features,
      zoneId
    );
    const zoneValveCodes = zoneValves.map((v) => v.properties.code);

    if (zoneValveCodes.length === 0) {
      return currentState;
    }

    const nextClosedCodes =
      targetStatus === 'closed'
        ? HydraulicSimulationPolicy.closeValveCodes(
            currentState.closedValveCodes,
            zoneValveCodes
          )
        : HydraulicSimulationPolicy.openValveCodes(
            currentState.closedValveCodes,
            zoneValveCodes
          );

    const nextState: ValveSimulationState = {
      ...currentState,
      closedValveCodes: nextClosedCodes,
      updatedAt: new Date().toISOString()
    };

    this.repository.save(nextState);
    return nextState;
  }
}
