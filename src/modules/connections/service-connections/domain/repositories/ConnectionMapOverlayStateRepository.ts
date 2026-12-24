import type { ConnectionMapOverlayState } from '../models/ConnectionMapOverlay';

/**
 * Domain repository port for persisting Service Connections Map overlay panel preferences.
 * Dependency Inversion Principle: application use cases depend on this abstraction,
 * never directly on browser storage APIs.
 */
export interface ConnectionMapOverlayStateRepository {
  load(): Partial<ConnectionMapOverlayState> | null;
  save(state: ConnectionMapOverlayState): void;
}
