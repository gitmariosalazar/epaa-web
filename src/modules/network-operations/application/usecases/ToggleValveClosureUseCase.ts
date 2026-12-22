import type {
  ValveSimulationState,
  ValveSimulationStatus
} from '../../domain/models/HydraulicSimulation';
import type { ValveSimulationStateRepository } from '../../domain/repositories/ValveSimulationStateRepository';
import { HydraulicSimulationPolicy } from '../../domain/services/HydraulicSimulationPolicy';

export interface ToggleValveClosureInput {
  readonly currentState: ValveSimulationState;
  readonly valveCode: string;
  readonly targetStatus?: ValveSimulationStatus;
}

export class ToggleValveClosureUseCase {
  private readonly repository: ValveSimulationStateRepository;

  constructor(repository: ValveSimulationStateRepository) {
    this.repository = repository;
  }

  execute(input: ToggleValveClosureInput): ValveSimulationState {
    const { currentState, valveCode, targetStatus } = input;
    let nextClosedCodes: readonly string[];

    if (targetStatus === 'closed') {
      nextClosedCodes = HydraulicSimulationPolicy.closeValveCodes(
        currentState.closedValveCodes,
        [valveCode]
      );
    } else if (targetStatus === 'open') {
      nextClosedCodes = HydraulicSimulationPolicy.openValveCodes(
        currentState.closedValveCodes,
        [valveCode]
      );
    } else {
      nextClosedCodes = HydraulicSimulationPolicy.toggleValveCode(
        currentState.closedValveCodes,
        valveCode
      );
    }

    const nextState: ValveSimulationState = {
      ...currentState,
      closedValveCodes: nextClosedCodes,
      updatedAt: new Date().toISOString()
    };

    this.repository.save(nextState);
    return nextState;
  }
}
