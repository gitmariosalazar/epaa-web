import type { ValveSimulationState } from '../../domain/models/HydraulicSimulation';
import type { ValveSimulationStateRepository } from '../../domain/repositories/ValveSimulationStateRepository';

export class GetValveSimulationStateUseCase {
  private readonly repository: ValveSimulationStateRepository;

  constructor(repository: ValveSimulationStateRepository) {
    this.repository = repository;
  }

  execute(): ValveSimulationState {
    return this.repository.load();
  }
}
