import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ConnectionMapOverlayPolicy,
  MAIN_CONNECTION_MAP_PANEL_IDS,
  type ConnectionMapOverlayPanelId,
  type ConnectionMapOverlayState
} from '../../domain/models/ConnectionMapOverlay';
import { ConnectionContext } from '../context/ConnectionContext';

export interface ConnectionMapOverlayViewModel {
  readonly overlayState: ConnectionMapOverlayState;
  readonly isFullMapMode: boolean;
  readonly togglePanel: (panelId: ConnectionMapOverlayPanelId) => void;
  readonly setPanelExpanded: (
    panelId: ConnectionMapOverlayPanelId,
    expanded: boolean
  ) => void;
  readonly toggleFullMapMode: () => void;
}

/**
 * Presentation ViewModel managing maximize/minimize state of Service Connections
 * Map floating overlay panels and "Mapa Total" full-map visibility mode.
 *
 * Clean Architecture: delegates persistence exclusively to application use cases
 * obtained via DI (ConnectionContext), falling back gracefully to domain defaults
 * when rendered standalone without ConnectionProvider.
 */
export function useConnectionMapOverlayViewModel(
  scopePanelIds: readonly ConnectionMapOverlayPanelId[] = MAIN_CONNECTION_MAP_PANEL_IDS
): ConnectionMapOverlayViewModel {
  const context = useContext(ConnectionContext);
  const getOverlayStateUseCase = context?.getConnectionMapOverlayStateUseCase;
  const saveOverlayStateUseCase = context?.saveConnectionMapOverlayStateUseCase;

  const [overlayState, setOverlayState] = useState<ConnectionMapOverlayState>(
    () =>
      getOverlayStateUseCase
        ? getOverlayStateUseCase.execute()
        : ConnectionMapOverlayPolicy.createDefaultState()
  );

  const lastExpandedSnapshotRef = useRef<ConnectionMapOverlayState | null>(null);

  useEffect(() => {
    saveOverlayStateUseCase?.execute(overlayState);
  }, [overlayState, saveOverlayStateUseCase]);

  const isFullMapMode = useMemo(
    () => ConnectionMapOverlayPolicy.areAllMinimized(overlayState, scopePanelIds),
    [overlayState, scopePanelIds]
  );

  const togglePanel = useCallback((panelId: ConnectionMapOverlayPanelId) => {
    setOverlayState((prev) =>
      ConnectionMapOverlayPolicy.togglePanel(prev, panelId)
    );
  }, []);

  const setPanelExpanded = useCallback(
    (panelId: ConnectionMapOverlayPanelId, expanded: boolean) => {
      setOverlayState((prev) =>
        ConnectionMapOverlayPolicy.setPanelExpanded(prev, panelId, expanded)
      );
    },
    []
  );

  const toggleFullMapMode = useCallback(() => {
    setOverlayState((prev) => {
      if (ConnectionMapOverlayPolicy.areAllMinimized(prev, scopePanelIds)) {
        const snapshot = lastExpandedSnapshotRef.current;
        if (
          snapshot &&
          !ConnectionMapOverlayPolicy.areAllMinimized(snapshot, scopePanelIds)
        ) {
          return snapshot;
        }
        return ConnectionMapOverlayPolicy.maximizePanels(prev, scopePanelIds);
      }
      lastExpandedSnapshotRef.current = prev;
      return ConnectionMapOverlayPolicy.minimizePanels(prev, scopePanelIds);
    });
  }, [scopePanelIds]);

  return {
    overlayState,
    isFullMapMode,
    togglePanel,
    setPanelExpanded,
    toggleFullMapMode
  };
}
