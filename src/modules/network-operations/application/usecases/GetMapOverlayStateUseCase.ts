import {
  MapOverlayPanelPolicy,
  type MapOverlayPanelsState
} from '../../domain/models/MapOverlayPanel';
import type { MapOverlayStateRepository } from '../../domain/repositories/MapOverlayStateRepository';

/**
 * Use case responsible for retrieving the initial expand/collapse state
 * of SCADA map overlay panels, normalized against domain defaults.
 */
export class GetMapOverlayStateUseCase {
  private readonly repository: MapOverlayStateRepository;

  constructor(repository: MapOverlayStateRepository) {
    this.repository = repository;
  }

  execute(): MapOverlayPanelsState {
    const persisted = this.repository.load();
    return MapOverlayPanelPolicy.mergeWithDefaults(persisted);
  }
}
