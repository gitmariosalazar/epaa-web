export type MapOverlayPanelId = 'legend' | 'telemetry' | 'nodeDetail' | 'filter';

export type MapOverlayPanelsState = Record<MapOverlayPanelId, boolean>;

export const MAP_OVERLAY_PANEL_IDS: readonly MapOverlayPanelId[] = [
  'legend',
  'telemetry',
  'nodeDetail',
  'filter'
] as const;

export const DEFAULT_MAP_OVERLAY_PANELS_STATE: Readonly<MapOverlayPanelsState> = {
  legend: true,
  telemetry: true,
  nodeDetail: true,
  filter: true
};

/**
 * Pure domain policy encapsulating state transition rules for
 * SCADA dashboard floating map overlay panels.
 */
export class MapOverlayPanelPolicy {
  static createDefaultState(): MapOverlayPanelsState {
    return { ...DEFAULT_MAP_OVERLAY_PANELS_STATE };
  }

  static mergeWithDefaults(
    partial?: Partial<Record<string, unknown>> | null
  ): MapOverlayPanelsState {
    const base = this.createDefaultState();
    if (!partial || typeof partial !== 'object') {
      return base;
    }

    for (const id of MAP_OVERLAY_PANEL_IDS) {
      if (typeof partial[id] === 'boolean') {
        base[id] = partial[id];
      }
    }
    return base;
  }

  static areAllMinimized(state: MapOverlayPanelsState): boolean {
    return MAP_OVERLAY_PANEL_IDS.every((id) => !state[id]);
  }

  static togglePanel(
    state: MapOverlayPanelsState,
    panelId: MapOverlayPanelId
  ): MapOverlayPanelsState {
    return {
      ...state,
      [panelId]: !state[panelId]
    };
  }

  static setPanelExpanded(
    state: MapOverlayPanelsState,
    panelId: MapOverlayPanelId,
    expanded: boolean
  ): MapOverlayPanelsState {
    if (state[panelId] === expanded) {
      return state;
    }
    return {
      ...state,
      [panelId]: expanded
    };
  }

  static minimizeAll(): MapOverlayPanelsState {
    return {
      legend: false,
      telemetry: false,
      nodeDetail: false,
      filter: false
    };
  }

  static maximizeAll(): MapOverlayPanelsState {
    return {
      legend: true,
      telemetry: true,
      nodeDetail: true,
      filter: true
    };
  }
}
