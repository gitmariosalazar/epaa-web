import { useCallback, useState } from 'react';
import type {
  HydraulicMapFeature,
  NearbyValveResponse,
  ValveCategory,
  ValveDetailResponse,
  ValveGeoJsonFeature,
  ZoningZoneDetailResponse
} from '../../domain/models/HydraulicGis';
import { HydraulicGisVisualPolicy } from '../../domain/services/HydraulicGisVisualPolicy';
import { useNetworkOperationsContext } from '../context/NetworkOperationsContext';

export interface HydraulicGisSelectionViewModelState {
  readonly selectedFeature: HydraulicMapFeature | null;
  readonly zoneDetail: ZoningZoneDetailResponse | null;
  readonly valveDetail: ValveDetailResponse | null;
  readonly nearbyValves: readonly NearbyValveResponse[];
  readonly loadingDetail: boolean;
  readonly loadingNearby: boolean;
  readonly errorDetail: string | null;
  readonly selectFeature: (feature: HydraulicMapFeature | null) => Promise<void>;
  readonly searchValveByCode: (
    code: string
  ) => Promise<ValveGeoJsonFeature | null>;
  readonly findNearbyValves: (
    latitude: number,
    longitude: number,
    radiusMeters?: number,
    valveType?: ValveCategory
  ) => Promise<void>;
  readonly clearSelection: () => void;
}

function toValveFeature(detail: ValveDetailResponse): ValveGeoJsonFeature {
  const prefix =
    detail.valveType === 'regulating' ? 'valve_reg' : 'valve_ctrl';
  return {
    type: 'Feature',
    id: `${prefix}_${detail.valveId}`,
    geometry: detail.geometry,
    properties: {
      nodeType: detail.nodeType,
      valveType: detail.valveType,
      valveId: detail.valveId,
      code: detail.code,
      name: detail.name,
      diameter: detail.diameter,
      diameterMm: detail.diameterMm,
      sector: detail.sector,
      zoneId: detail.zoneId,
      zoneCode: detail.zoneCode,
      latitude: detail.latitude,
      longitude: detail.longitude,
      onZoneBoundary: detail.onZoneBoundary,
      distanceToZoneMeters: detail.distanceToZoneMeters,
      colorMarker: detail.colorMarker,
      sourceFile: detail.sourceFile
    }
  };
}

export function useHydraulicGisSelectionViewModel(): HydraulicGisSelectionViewModelState {
  const {
    getHydraulicZoningByIdUseCase,
    getHydraulicValveByCodeUseCase,
    getNearbyHydraulicValvesUseCase
  } = useNetworkOperationsContext();

  const [selectedFeature, setSelectedFeature] =
    useState<HydraulicMapFeature | null>(null);
  const [zoneDetail, setZoneDetail] =
    useState<ZoningZoneDetailResponse | null>(null);
  const [valveDetail, setValveDetail] = useState<ValveDetailResponse | null>(
    null
  );
  const [nearbyValves, setNearbyValves] = useState<
    readonly NearbyValveResponse[]
  >([]);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);
  const [loadingNearby, setLoadingNearby] = useState<boolean>(false);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);

  const clearSelection = useCallback(() => {
    setSelectedFeature(null);
    setZoneDetail(null);
    setValveDetail(null);
    setNearbyValves([]);
    setErrorDetail(null);
  }, []);

  const selectFeature = useCallback(
    async (feature: HydraulicMapFeature | null) => {
      if (!feature) {
        clearSelection();
        return;
      }

      setSelectedFeature(feature);
      setZoneDetail(null);
      setValveDetail(null);
      setNearbyValves([]);
      setErrorDetail(null);
      setLoadingDetail(true);

      try {
        if (HydraulicGisVisualPolicy.isZoningFeature(feature)) {
          const detail = await getHydraulicZoningByIdUseCase.execute(
            feature.properties.zoneId
          );
          setZoneDetail(detail);
        } else if (HydraulicGisVisualPolicy.isValveFeature(feature)) {
          const detail = await getHydraulicValveByCodeUseCase.execute(
            feature.properties.code
          );
          setValveDetail(detail);
        }
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'No se pudo cargar el detalle GIS seleccionado';
        setErrorDetail(message);
      } finally {
        setLoadingDetail(false);
      }
    },
    [
      clearSelection,
      getHydraulicValveByCodeUseCase,
      getHydraulicZoningByIdUseCase
    ]
  );

  const searchValveByCode = useCallback(
    async (code: string): Promise<ValveGeoJsonFeature | null> => {
      const normalized = code.trim().toUpperCase();
      if (!normalized) return null;

      setLoadingDetail(true);
      setErrorDetail(null);
      setZoneDetail(null);
      setNearbyValves([]);

      try {
        const detail = await getHydraulicValveByCodeUseCase.execute(normalized);
        const feature = toValveFeature(detail);
        setSelectedFeature(feature);
        setValveDetail(detail);
        return feature;
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : `No se encontró la válvula "${normalized}"`;
        setErrorDetail(message);
        return null;
      } finally {
        setLoadingDetail(false);
      }
    },
    [getHydraulicValveByCodeUseCase]
  );

  const findNearbyValves = useCallback(
    async (
      latitude: number,
      longitude: number,
      radiusMeters = 500,
      valveType?: ValveCategory
    ) => {
      setLoadingNearby(true);
      setErrorDetail(null);
      try {
        const results = await getNearbyHydraulicValvesUseCase.execute({
          latitude,
          longitude,
          radiusMeters,
          limit: 15,
          valveType
        });
        setNearbyValves(results);
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'Error al buscar válvulas cercanas';
        setErrorDetail(message);
      } finally {
        setLoadingNearby(false);
      }
    },
    [getNearbyHydraulicValvesUseCase]
  );

  return {
    selectedFeature,
    zoneDetail,
    valveDetail,
    nearbyValves,
    loadingDetail,
    loadingNearby,
    errorDetail,
    selectFeature,
    searchValveByCode,
    findNearbyValves,
    clearSelection
  };
}
