import type { MapOverlayPanelsState } from '../../domain/models/MapOverlayPanel';
import type { MapOverlayStateRepository } from '../../domain/repositories/MapOverlayStateRepository';

/**
 * Use case responsible for persisting the user's SCADA map overlay panel preferences.
 */
export class SaveMapOverlayStateUseCase {
  private readonly repository: MapOverlayStateRepository;

  constructor(repository: MapOverlayStateRepository) {
    this.repository = repository;
  }

  execute(state: MapOverlayPanelsState): void {
    this.repository.save(state);
  }
}
