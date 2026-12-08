import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MapOverlayPanelPolicy,
  type MapOverlayPanelId,
  type MapOverlayPanelsState
} from '../../domain/models/MapOverlayPanel';
import { useNetworkOperationsContext } from '../context/NetworkOperationsContext';

export interface MapOverlayPanelsViewModel {
  readonly panelsState: MapOverlayPanelsState;
  readonly isFullMapMode: boolean;
  readonly togglePanel: (panelId: MapOverlayPanelId) => void;
  readonly setPanelExpanded: (
    panelId: MapOverlayPanelId,
    expanded: boolean
  ) => void;
  readonly minimizeAllPanels: () => void;
  readonly maximizeAllPanels: () => void;
  readonly toggleFullMapMode: () => void;
}

/**
 * Presentation ViewModel managing maximize/minimize state of SCADA dashboard
 * floating overlay panels and full-map visibility mode.
 */
export function useMapOverlayPanelsViewModel(): MapOverlayPanelsViewModel {
  const { getMapOverlayStateUseCase, saveMapOverlayStateUseCase } =
    useNetworkOperationsContext();

  const [panelsState, setPanelsState] = useState<MapOverlayPanelsState>(() =>
    getMapOverlayStateUseCase.execute()
  );

  const lastExpandedSnapshotRef = useRef<MapOverlayPanelsState | null>(null);

  useEffect(() => {
    saveMapOverlayStateUseCase.execute(panelsState);
  }, [panelsState, saveMapOverlayStateUseCase]);

  const isFullMapMode = useMemo(
    () => MapOverlayPanelPolicy.areAllMinimized(panelsState),
    [panelsState]
  );

  const togglePanel = useCallback((panelId: MapOverlayPanelId) => {
    setPanelsState((prev) => MapOverlayPanelPolicy.togglePanel(prev, panelId));
  }, []);

  const setPanelExpanded = useCallback(
    (panelId: MapOverlayPanelId, expanded: boolean) => {
      setPanelsState((prev) =>
        MapOverlayPanelPolicy.setPanelExpanded(prev, panelId, expanded)
      );
    },
    []
  );

  const minimizeAllPanels = useCallback(() => {
    setPanelsState((prev) => {
      if (!MapOverlayPanelPolicy.areAllMinimized(prev)) {
        lastExpandedSnapshotRef.current = prev;
      }
      return MapOverlayPanelPolicy.minimizeAll();
    });
  }, []);

  const maximizeAllPanels = useCallback(() => {
    setPanelsState(MapOverlayPanelPolicy.maximizeAll());
  }, []);

  const toggleFullMapMode = useCallback(() => {
    setPanelsState((prev) => {
      if (MapOverlayPanelPolicy.areAllMinimized(prev)) {
        const snapshot = lastExpandedSnapshotRef.current;
        if (snapshot && !MapOverlayPanelPolicy.areAllMinimized(snapshot)) {
          return snapshot;
        }
        return MapOverlayPanelPolicy.maximizeAll();
      }
      lastExpandedSnapshotRef.current = prev;
      return MapOverlayPanelPolicy.minimizeAll();
    });
  }, []);

  return {
    panelsState,
    isFullMapMode,
    togglePanel,
    setPanelExpanded,
    minimizeAllPanels,
    maximizeAllPanels,
    toggleFullMapMode
  };
}
