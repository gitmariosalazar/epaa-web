import type { ConnectionMapOverlayState } from '../../domain/models/ConnectionMapOverlay';
import type { ConnectionMapOverlayStateRepository } from '../../domain/repositories/ConnectionMapOverlayStateRepository';

/**
 * Application use case responsible for persisting the user's Service Connections
 * Map overlay panel expand/collapse preferences.
 */
export class SaveConnectionMapOverlayStateUseCase {
  private readonly repository: ConnectionMapOverlayStateRepository;

  constructor(repository: ConnectionMapOverlayStateRepository) {
    this.repository = repository;
  }

  execute(state: ConnectionMapOverlayState): void {
    this.repository.save(state);
  }
}
