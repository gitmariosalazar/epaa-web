import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AffectedConnectionGeoJsonFeature,
  HydraulicMapFeature,
  ValveAffectedConnectionsSummary,
  ZoningGeoJsonFeature
} from '../../domain/models/HydraulicGis';
import type { ValveClosureSimulationImpact } from '../../domain/models/HydraulicSimulation';
import {
  DEFAULT_AFFECTED_CONNECTIONS_FILTER,
  type AffectedConnectionsFilterCriteria,
  type AffectedConnectionsMetrics,
  type AffectedMapFocusAction,
  type AffectedPolygonContext
} from '../../domain/models/AffectedConnectionsExplorer';
import { AffectedConnectionsExplorerPolicy } from '../../domain/services/AffectedConnectionsExplorerPolicy';
import { useNetworkOperationsContext } from '../context/NetworkOperationsContext';

const DEFAULT_PAGE_SIZE = 100;

export type ExplorerMapTypeId = 'roadmap' | 'hybrid';

export interface UseAffectedConnectionsExplorerParams {
  readonly isOpen: boolean;
  readonly connections: readonly AffectedConnectionGeoJsonFeature[];
  readonly summary: ValveAffectedConnectionsSummary | null;
  readonly hydraulicMapFeatures?: readonly HydraulicMapFeature[];
  readonly simulationImpact?: ValveClosureSimulationImpact | null;
  readonly initialSelectedConnection?: AffectedConnectionGeoJsonFeature | null;
}

export interface AffectedConnectionsExplorerViewModel {
  readonly filterCriteria: AffectedConnectionsFilterCriteria;
  readonly availableZoneCodes: readonly string[];
  readonly filteredConnections: readonly AffectedConnectionGeoJsonFeature[];
  readonly visibleConnections: readonly AffectedConnectionGeoJsonFeature[];
  readonly hasMore: boolean;
  readonly remainingCount: number;
  readonly hasActiveFilter: boolean;
  readonly metrics: AffectedConnectionsMetrics;
  readonly polygonContext: AffectedPolygonContext;
  readonly loadingFallbackPolygons: boolean;
  readonly selectedConnection: AffectedConnectionGeoJsonFeature | null;
  readonly focusAction: AffectedMapFocusAction;
  readonly showClosedValves: boolean;
  readonly showContextZones: boolean;
  readonly showDmaPolygons: boolean;
  readonly mapType: ExplorerMapTypeId;
  readonly setSearchTerm: (value: string) => void;
  readonly setZoneCode: (zoneCode: string | null) => void;
  readonly toggleOnlyWithMeter: () => void;
  readonly resetFilters: () => void;
  readonly loadMore: () => void;
  readonly locateConnection: (
    connection: AffectedConnectionGeoJsonFeature
  ) => void;
  readonly clearSelectedConnection: () => void;
  readonly fitFullPolygon: () => void;
  readonly toggleShowClosedValves: () => void;
  readonly toggleShowContextZones: () => void;
  readonly toggleShowDmaPolygons: () => void;
  readonly setMapType: (mapType: ExplorerMapTypeId) => void;
  readonly resetExplorer: () => void;
}

/**
 * Presentation ViewModel (SRP / DIP) managing filter state, pagination,
 * in-modal geospatial selection, camera focus intents, and fallback polygon
 * hydration via GetHydraulicZoningGeoJsonUseCase.
 */
export function useAffectedConnectionsExplorerViewModel(
  params: UseAffectedConnectionsExplorerParams
): AffectedConnectionsExplorerViewModel {
  const {
    isOpen,
    connections,
    summary,
    hydraulicMapFeatures = [],
    simulationImpact = null,
    initialSelectedConnection = null
  } = params;

  const { getHydraulicZoningGeoJsonUseCase } = useNetworkOperationsContext();

  const [filterCriteria, setFilterCriteria] =
    useState<AffectedConnectionsFilterCriteria>(
      DEFAULT_AFFECTED_CONNECTIONS_FILTER
    );
  const [visibleLimit, setVisibleLimit] = useState<number>(DEFAULT_PAGE_SIZE);
  // undefined = inherit initialSelectedConnection; null = explicitly cleared; feature = user-selected
  const [userSelectedConnection, setUserSelectedConnection] = useState<
    AffectedConnectionGeoJsonFeature | null | undefined
  >(undefined);
  const [showClosedValves, setShowClosedValves] = useState<boolean>(true);
  const [showContextZones, setShowContextZones] = useState<boolean>(true);
  const [showDmaPolygons, setShowDmaPolygons] = useState<boolean>(false);
  const [mapType, setMapType] = useState<ExplorerMapTypeId>('roadmap');
  const [fallbackZoningFeatures, setFallbackZoningFeatures] = useState<
    readonly ZoningGeoJsonFeature[]
  >([]);
  const [fallbackHydrationCompleted, setFallbackHydrationCompleted] =
    useState<boolean>(false);

  const tokenRef = useRef<number>(1);
  const [manualFocusAction, setManualFocusAction] =
    useState<AffectedMapFocusAction | null>(null);

  const nextToken = useCallback((): number => {
    tokenRef.current += 1;
    return tokenRef.current;
  }, []);

  const selectedConnection =
    userSelectedConnection === undefined
      ? initialSelectedConnection
      : userSelectedConnection;

  const focusAction = useMemo<AffectedMapFocusAction>(() => {
    if (manualFocusAction) {
      return manualFocusAction;
    }
    if (initialSelectedConnection) {
      return {
        type: 'focus_connection',
        token: 0,
        connection: initialSelectedConnection
      };
    }
    return {
      type: 'fit_polygon',
      token: 0
    };
  }, [initialSelectedConnection, manualFocusAction]);

  // Resolve full polygon context from provided hydraulicMapFeatures + optional fallback
  const polygonContext = useMemo<AffectedPolygonContext>(
    () =>
      AffectedConnectionsExplorerPolicy.resolvePolygonContext({
        hydraulicMapFeatures,
        fallbackZoningFeatures,
        connections,
        summary,
        simulationImpact
      }),
    [
      hydraulicMapFeatures,
      fallbackZoningFeatures,
      connections,
      summary,
      simulationImpact
    ]
  );

  const requiredZoneIdsCount = useMemo(
    () =>
      AffectedConnectionsExplorerPolicy.resolveAffectedZoneIds(
        connections,
        summary,
        simulationImpact
      ).size,
    [connections, summary, simulationImpact]
  );

  // Hydrate missing zoning polygons via Clean Architecture UseCase if main map hid/filtered them
  const needsFallbackPolygons =
    isOpen &&
    requiredZoneIdsCount > 0 &&
    polygonContext.affectedPolygons.length < requiredZoneIdsCount &&
    !fallbackHydrationCompleted;

  useEffect(() => {
    if (!needsFallbackPolygons) {
      return;
    }

    let cancelled = false;

    getHydraulicZoningGeoJsonUseCase
      .execute({ onlyPolygons: true })
      .then((response) => {
        if (!cancelled) {
          setFallbackZoningFeatures(response.features ?? []);
          setFallbackHydrationCompleted(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFallbackHydrationCompleted(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [getHydraulicZoningGeoJsonUseCase, needsFallbackPolygons]);

  const loadingFallbackPolygons = needsFallbackPolygons;

  const availableZoneCodes = useMemo(
    () =>
      AffectedConnectionsExplorerPolicy.extractAvailableZoneCodes(
        connections,
        summary
      ),
    [connections, summary]
  );

  const filteredConnections = useMemo(
    () =>
      AffectedConnectionsExplorerPolicy.filterConnections(
        connections,
        filterCriteria
      ),
    [connections, filterCriteria]
  );

  const visibleConnections = useMemo(
    () => filteredConnections.slice(0, visibleLimit),
    [filteredConnections, visibleLimit]
  );

  const hasMore = filteredConnections.length > visibleLimit;
  const remainingCount = Math.max(0, filteredConnections.length - visibleLimit);

  const hasActiveFilter =
    filterCriteria.searchTerm.trim().length > 0 ||
    filterCriteria.zoneCode !== null ||
    filterCriteria.onlyWithMeter;

  const metrics = useMemo(
    () =>
      AffectedConnectionsExplorerPolicy.computeMetrics({
        allConnections: connections,
        filteredConnections,
        summary,
        affectedPolygons: polygonContext.affectedPolygons,
        simulationImpact
      }),
    [
      connections,
      filteredConnections,
      summary,
      polygonContext.affectedPolygons,
      simulationImpact
    ]
  );

  const setSearchTerm = useCallback((value: string) => {
    setFilterCriteria((prev) => ({ ...prev, searchTerm: value }));
    setVisibleLimit(DEFAULT_PAGE_SIZE);
  }, []);

  const setZoneCode = useCallback(
    (zoneCode: string | null) => {
      setFilterCriteria((prev) => ({ ...prev, zoneCode }));
      setVisibleLimit(DEFAULT_PAGE_SIZE);
      if (zoneCode) {
        setManualFocusAction({
          type: 'focus_zone',
          token: nextToken(),
          zoneCode
        });
      } else {
        setManualFocusAction({
          type: 'fit_polygon',
          token: nextToken()
        });
      }
    },
    [nextToken]
  );

  const toggleOnlyWithMeter = useCallback(() => {
    setFilterCriteria((prev) => ({
      ...prev,
      onlyWithMeter: !prev.onlyWithMeter
    }));
    setVisibleLimit(DEFAULT_PAGE_SIZE);
  }, []);

  const resetFilters = useCallback(() => {
    setFilterCriteria(DEFAULT_AFFECTED_CONNECTIONS_FILTER);
    setVisibleLimit(DEFAULT_PAGE_SIZE);
    setManualFocusAction({
      type: 'fit_polygon',
      token: nextToken()
    });
  }, [nextToken]);

  const loadMore = useCallback(() => {
    setVisibleLimit((prev) => prev + DEFAULT_PAGE_SIZE);
  }, []);

  const locateConnection = useCallback(
    (connection: AffectedConnectionGeoJsonFeature) => {
      setUserSelectedConnection(connection);
      setManualFocusAction({
        type: 'focus_connection',
        token: nextToken(),
        connection
      });

      // Ensure the selected connection is visible in the left table if it exists in filteredConnections
      const selectedKey =
        AffectedConnectionsExplorerPolicy.getConnectionKey(connection);
      const matchIndex = filteredConnections.findIndex(
        (item) =>
          AffectedConnectionsExplorerPolicy.getConnectionKey(item) ===
          selectedKey
      );
      if (matchIndex >= visibleLimit) {
        setVisibleLimit(matchIndex + 25);
      }
    },
    [filteredConnections, nextToken, visibleLimit]
  );

  const clearSelectedConnection = useCallback(() => {
    setUserSelectedConnection(null);
  }, []);

  const fitFullPolygon = useCallback(() => {
    setManualFocusAction({
      type: 'fit_polygon',
      token: nextToken()
    });
  }, [nextToken]);

  const resetExplorer = useCallback(() => {
    setFilterCriteria(DEFAULT_AFFECTED_CONNECTIONS_FILTER);
    setVisibleLimit(DEFAULT_PAGE_SIZE);
    setUserSelectedConnection(undefined);
    setManualFocusAction(null);
    setShowClosedValves(true);
    setShowContextZones(true);
    setShowDmaPolygons(false);
    setMapType('roadmap');
  }, []);

  return {
    filterCriteria,
    availableZoneCodes,
    filteredConnections,
    visibleConnections,
    hasMore,
    remainingCount,
    hasActiveFilter,
    metrics,
    polygonContext,
    loadingFallbackPolygons,
    selectedConnection,
    focusAction,
    showClosedValves,
    showContextZones,
    showDmaPolygons,
    mapType,
    setSearchTerm,
    setZoneCode,
    toggleOnlyWithMeter,
    resetFilters,
    loadMore,
    locateConnection,
    clearSelectedConnection,
    fitFullPolygon,
    toggleShowClosedValves: () => setShowClosedValves((prev) => !prev),
    toggleShowContextZones: () => setShowContextZones((prev) => !prev),
    toggleShowDmaPolygons: () => setShowDmaPolygons((prev) => !prev),
    setMapType,
    resetExplorer
  };
}
