import type { ValveSimulationState } from '../../domain/models/HydraulicSimulation';
import type { ValveSimulationStateRepository } from '../../domain/repositories/ValveSimulationStateRepository';

export class ResetValveSimulationUseCase {
  private readonly repository: ValveSimulationStateRepository;

  constructor(repository: ValveSimulationStateRepository) {
    this.repository = repository;
  }

  execute(isSimulationMode = false): ValveSimulationState {
    const nextState: ValveSimulationState = {
      closedValveCodes: [],
      isSimulationMode,
      updatedAt: new Date().toISOString()
    };

    if (!isSimulationMode) {
      this.repository.clear();
    } else {
      this.repository.save(nextState);
    }

    return nextState;
  }

  setSimulationMode(
    currentState: ValveSimulationState,
    isSimulationMode: boolean
  ): ValveSimulationState {
    const nextState: ValveSimulationState = {
      ...currentState,
      isSimulationMode,
      updatedAt: new Date().toISOString()
    };
    this.repository.save(nextState);
    return nextState;
  }
}
