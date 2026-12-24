import {
  ConnectionMapOverlayPolicy,
  type ConnectionMapOverlayState
} from '../../domain/models/ConnectionMapOverlay';
import type { ConnectionMapOverlayStateRepository } from '../../domain/repositories/ConnectionMapOverlayStateRepository';

/**
 * Application use case responsible for retrieving the initial expand/collapse
 * state of Service Connections Map overlay panels normalized against domain defaults.
 */
export class GetConnectionMapOverlayStateUseCase {
  private readonly repository: ConnectionMapOverlayStateRepository;

  constructor(repository: ConnectionMapOverlayStateRepository) {
    this.repository = repository;
  }

  execute(): ConnectionMapOverlayState {
    const persisted = this.repository.load();
    return ConnectionMapOverlayPolicy.mergeWithDefaults(persisted);
  }
}
