import type { MapOverlayPanelsState } from '../models/MapOverlayPanel';

/**
 * Repository Port (Dependency Inversion Principle) for persisting
 * the user's SCADA dashboard overlay panel expand/collapse state.
 */
export interface MapOverlayStateRepository {
  load(): Partial<MapOverlayPanelsState> | null;
  save(state: MapOverlayPanelsState): void;
}
