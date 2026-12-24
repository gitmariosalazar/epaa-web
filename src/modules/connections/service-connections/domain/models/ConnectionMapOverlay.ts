/**
 * Domain model and pure transition policy for floating overlay panels
 * displayed on top of Service Connections Maps (main map & advancement dashboard map).
 *
 * Clean Architecture: zero React or browser dependencies.
 * Single Responsibility Principle: owns only overlay panel state transitions.
 */

export const CONNECTION_MAP_OVERLAY_PANEL_IDS = [
  'legend',
  'summary',
  'dashboardLegend'
] as const;

export type ConnectionMapOverlayPanelId =
  (typeof CONNECTION_MAP_OVERLAY_PANEL_IDS)[number];

export type ConnectionMapOverlayState = Record<
  ConnectionMapOverlayPanelId,
  boolean
>;

export const MAIN_CONNECTION_MAP_PANEL_IDS: readonly ConnectionMapOverlayPanelId[] =
  ['legend', 'summary'] as const;

export const DASHBOARD_CONNECTION_MAP_PANEL_IDS: readonly ConnectionMapOverlayPanelId[] =
  ['dashboardLegend'] as const;

export const DEFAULT_CONNECTION_MAP_OVERLAY_STATE: Readonly<ConnectionMapOverlayState> =
  {
    legend: true,
    summary: true,
    dashboardLegend: true
  };

export class ConnectionMapOverlayPolicy {
  static createDefaultState(): ConnectionMapOverlayState {
    return { ...DEFAULT_CONNECTION_MAP_OVERLAY_STATE };
  }

  static mergeWithDefaults(
    partial?: Partial<Record<string, unknown>> | null
  ): ConnectionMapOverlayState {
    const base = this.createDefaultState();
    if (!partial || typeof partial !== 'object') {
      return base;
    }

    for (const id of CONNECTION_MAP_OVERLAY_PANEL_IDS) {
      if (typeof partial[id] === 'boolean') {
        base[id] = partial[id];
      }
    }
    return base;
  }

  static areAllMinimized(
    state: ConnectionMapOverlayState,
    panelIds: readonly ConnectionMapOverlayPanelId[] = MAIN_CONNECTION_MAP_PANEL_IDS
  ): boolean {
    return panelIds.every((id) => !state[id]);
  }

  static togglePanel(
    state: ConnectionMapOverlayState,
    panelId: ConnectionMapOverlayPanelId
  ): ConnectionMapOverlayState {
    return {
      ...state,
      [panelId]: !state[panelId]
    };
  }

  static setPanelExpanded(
    state: ConnectionMapOverlayState,
    panelId: ConnectionMapOverlayPanelId,
    expanded: boolean
  ): ConnectionMapOverlayState {
    if (state[panelId] === expanded) {
      return state;
    }
    return {
      ...state,
      [panelId]: expanded
    };
  }

  static minimizePanels(
    state: ConnectionMapOverlayState,
    panelIds: readonly ConnectionMapOverlayPanelId[] = MAIN_CONNECTION_MAP_PANEL_IDS
  ): ConnectionMapOverlayState {
    const next = { ...state };
    for (const id of panelIds) {
      next[id] = false;
    }
    return next;
  }

  static maximizePanels(
    state: ConnectionMapOverlayState,
    panelIds: readonly ConnectionMapOverlayPanelId[] = MAIN_CONNECTION_MAP_PANEL_IDS
  ): ConnectionMapOverlayState {
    const next = { ...state };
    for (const id of panelIds) {
      next[id] = true;
    }
    return next;
  }
}
