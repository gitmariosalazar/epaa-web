import type { ConnectionMapOverlayState } from '../../domain/models/ConnectionMapOverlay';
import type { ConnectionMapOverlayStateRepository } from '../../domain/repositories/ConnectionMapOverlayStateRepository';

const DEFAULT_STORAGE_KEY =
  'epaa.service-connections.map.overlay-panels.v1';

/**
 * Infrastructure adapter persisting Service Connections Map overlay panel states
 * in browser localStorage. Safely handles restricted storage environments without throwing.
 */
export class LocalStorageConnectionMapOverlayStateRepository
  implements ConnectionMapOverlayStateRepository
{
  private readonly storageKey: string;

  constructor(storageKey: string = DEFAULT_STORAGE_KEY) {
    this.storageKey = storageKey;
  }

  load(): Partial<ConnectionMapOverlayState> | null {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return null;
      }
      const raw = window.localStorage.getItem(this.storageKey);
      if (!raw) {
        return null;
      }
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') {
        return null;
      }
      return parsed as Partial<ConnectionMapOverlayState>;
    } catch {
      return null;
    }
  }

  save(state: ConnectionMapOverlayState): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return;
      }
      window.localStorage.setItem(this.storageKey, JSON.stringify(state));
    } catch {
      // Ignore quota or privacy mode errors gracefully
    }
  }
}
