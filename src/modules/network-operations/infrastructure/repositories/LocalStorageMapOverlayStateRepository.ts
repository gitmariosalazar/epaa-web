import type { MapOverlayPanelsState } from '../../domain/models/MapOverlayPanel';
import type { MapOverlayStateRepository } from '../../domain/repositories/MapOverlayStateRepository';

const DEFAULT_STORAGE_KEY = 'epaa.network-operations.scada.overlay-panels.v1';

/**
 * Infrastructure adapter persisting SCADA map overlay panel states in localStorage.
 * Safely handles restricted browser storage contexts without throwing.
 */
export class LocalStorageMapOverlayStateRepository
  implements MapOverlayStateRepository
{
  private readonly storageKey: string;

  constructor(storageKey: string = DEFAULT_STORAGE_KEY) {
    this.storageKey = storageKey;
  }

  load(): Partial<MapOverlayPanelsState> | null {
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
      return parsed as Partial<MapOverlayPanelsState>;
    } catch {
      return null;
    }
  }

  save(state: MapOverlayPanelsState): void {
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
