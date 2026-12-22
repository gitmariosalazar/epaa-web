import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_HYDRAULIC_LAYERS_VISIBILITY,
  type HydraulicLayersVisibility,
  type HydraulicMapGeoJsonResponse,
  type HydraulicMapLayer,
  type SectorValvesSummaryResponse
} from '../../domain/models/HydraulicGis';
import { useNetworkOperationsContext } from '../context/NetworkOperationsContext';

export interface HydraulicGisMapViewModelState {
  readonly hydraulicMapData: HydraulicMapGeoJsonResponse | null;
  readonly sectorSummaries: readonly SectorValvesSummaryResponse[];
  readonly visibility: HydraulicLayersVisibility;
  readonly selectedSector: string | null;
  readonly selectedDiameterMm: number | null;
  readonly loadingHydraulic: boolean;
  readonly errorHydraulic: string | null;
  readonly availableSectors: readonly string[];
  readonly availableDiametersMm: readonly number[];
  readonly toggleLayer: (layerKey: keyof HydraulicLayersVisibility) => void;
  readonly setSelectedSector: (sector: string | null) => void;
  readonly setSelectedDiameterMm: (diameterMm: number | null) => void;
  readonly resetFilters: () => void;
  readonly fetchHydraulicData: () => Promise<void>;
}

const EMPTY_HYDRAULIC_MAP: HydraulicMapGeoJsonResponse = {
  type: 'FeatureCollection',
  metadata: {
    totalFeatures: 0,
    activeLayers: [],
    countsByLayer: {
      zoning: 0,
      regulatingValves: 0,
      controlValves: 0
    },
    availableSectors: [],
    availableDiametersMm: [],
    bbox: null
  },
  features: []
};

export function useHydraulicGisMapViewModel(): HydraulicGisMapViewModelState {
  const {
    getHydraulicMapGeoJsonUseCase,
    getHydraulicSectorValvesSummaryUseCase
  } = useNetworkOperationsContext();

  const [hydraulicMapData, setHydraulicMapData] =
    useState<HydraulicMapGeoJsonResponse | null>(null);
  const [sectorSummaries, setSectorSummaries] = useState<
    readonly SectorValvesSummaryResponse[]
  >([]);
  const [visibility, setVisibility] = useState<HydraulicLayersVisibility>(
    DEFAULT_HYDRAULIC_LAYERS_VISIBILITY
  );
  const [selectedSector, setSelectedSector] = useState<string | null>(null);
  const [selectedDiameterMm, setSelectedDiameterMm] = useState<number | null>(
    null
  );
  const [loadingHydraulic, setLoadingHydraulic] = useState<boolean>(false);
  const [errorHydraulic, setErrorHydraulic] = useState<string | null>(null);

  const activeLayers = useMemo<readonly HydraulicMapLayer[]>(() => {
    const layers: HydraulicMapLayer[] = [];
    if (visibility.zoning) layers.push('zoning');
    if (visibility.regulatingValves) layers.push('regulating_valves');
    if (visibility.controlValves) layers.push('control_valves');
    return layers;
  }, [
    visibility.zoning,
    visibility.regulatingValves,
    visibility.controlValves
  ]);

  const loadSummaries = useCallback(async (): Promise<void> => {
    try {
      const summaries = await getHydraulicSectorValvesSummaryUseCase.execute();
      setSectorSummaries(summaries);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Error al cargar resumen hidráulico por sector';
      setErrorHydraulic(message);
    }
  }, [getHydraulicSectorValvesSummaryUseCase]);

  const loadMapLayers = useCallback(async (): Promise<void> => {
    if (activeLayers.length === 0) {
      setHydraulicMapData(EMPTY_HYDRAULIC_MAP);
      return;
    }

    setLoadingHydraulic(true);
    setErrorHydraulic(null);

    try {
      const mapResponse = await getHydraulicMapGeoJsonUseCase.execute({
        layers: activeLayers,
        sector: selectedSector ?? undefined,
        diameterMm: selectedDiameterMm ?? undefined,
        onlyPolygons: visibility.onlyPolygons
      });
      setHydraulicMapData(mapResponse);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Error al cargar capas GIS de zonificación y válvulas';
      setErrorHydraulic(message);
    } finally {
      setLoadingHydraulic(false);
    }
  }, [
    activeLayers,
    getHydraulicMapGeoJsonUseCase,
    selectedDiameterMm,
    selectedSector,
    visibility.onlyPolygons
  ]);

  useEffect(() => {
    let cancelled = false;

    getHydraulicSectorValvesSummaryUseCase
      .execute()
      .then((summaries) => {
        if (!cancelled) {
          setSectorSummaries(summaries);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message =
            err instanceof Error
              ? err.message
              : 'Error al cargar resumen hidráulico por sector';
          setErrorHydraulic(message);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [getHydraulicSectorValvesSummaryUseCase]);

  useEffect(() => {
    let cancelled = false;

    const mapPromise =
      activeLayers.length === 0
        ? Promise.resolve(EMPTY_HYDRAULIC_MAP)
        : getHydraulicMapGeoJsonUseCase.execute({
            layers: activeLayers,
            sector: selectedSector ?? undefined,
            diameterMm: selectedDiameterMm ?? undefined,
            onlyPolygons: visibility.onlyPolygons
          });

    mapPromise
      .then((mapResponse) => {
        if (!cancelled) {
          setHydraulicMapData(mapResponse);
          setErrorHydraulic(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message =
            err instanceof Error
              ? err.message
              : 'Error al cargar capas GIS de zonificación y válvulas';
          setErrorHydraulic(message);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    activeLayers,
    getHydraulicMapGeoJsonUseCase,
    selectedDiameterMm,
    selectedSector,
    visibility.onlyPolygons
  ]);

  const fetchHydraulicData = useCallback(async () => {
    await Promise.all([loadSummaries(), loadMapLayers()]);
  }, [loadSummaries, loadMapLayers]);

  const toggleLayer = useCallback(
    (layerKey: keyof HydraulicLayersVisibility) => {
      setVisibility((prev) => ({
        ...prev,
        [layerKey]: !prev[layerKey]
      }));
    },
    []
  );

  const resetFilters = useCallback(() => {
    setSelectedSector(null);
    setSelectedDiameterMm(null);
    setVisibility(DEFAULT_HYDRAULIC_LAYERS_VISIBILITY);
  }, []);

  const availableSectors = useMemo<readonly string[]>(() => {
    if (sectorSummaries.length > 0) {
      return sectorSummaries.map((item) => item.sector);
    }
    return hydraulicMapData?.metadata.availableSectors ?? [];
  }, [sectorSummaries, hydraulicMapData]);

  const availableDiametersMm = useMemo<readonly number[]>(() => {
    const diameterSet = new Set<number>();
    for (const summary of sectorSummaries) {
      for (const key of Object.keys(summary.regulatingByDiameter)) {
        const parsed = Number.parseInt(key.replace(/[^0-9]/g, ''), 10);
        if (Number.isFinite(parsed) && parsed > 0) {
          diameterSet.add(parsed);
        }
      }
    }
    if (diameterSet.size > 0) {
      return Array.from(diameterSet).sort((a, b) => a - b);
    }
    return hydraulicMapData?.metadata.availableDiametersMm ?? [];
  }, [sectorSummaries, hydraulicMapData]);

  return {
    hydraulicMapData,
    sectorSummaries,
    visibility,
    selectedSector,
    selectedDiameterMm,
    loadingHydraulic,
    errorHydraulic,
    availableSectors,
    availableDiametersMm,
    toggleLayer,
    setSelectedSector,
    setSelectedDiameterMm,
    resetFilters,
    fetchHydraulicData
  };
}
