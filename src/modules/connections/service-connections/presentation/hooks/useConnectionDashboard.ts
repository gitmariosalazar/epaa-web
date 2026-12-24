import { useState, useCallback, useRef } from 'react';
import type {
  AdvanceDashboardStatsFilter,
  DashboardAdvanceResponse,
  DashboardUpdatedRecordsFilter,
  DashboardUpdatedRecordsResponse,
  LiveMapConnectionResponse
} from '../../domain/models/DashboardStats';
import { useConnectionsContext } from '../context/ConnectionContext';

export const useConnectionDashboard = () => {
  const {
    getAdvanceDashboardStatsUseCase,
    getDashboardUpdatedRecordsUseCase,
    getLiveUpdateMapConnectionsUseCase
  } = useConnectionsContext();

  const [data, setData] = useState<DashboardAdvanceResponse | null>(null);
  const [liveData, setLiveData] = useState<LiveMapConnectionResponse[]>([]);
  const [updatedRecords, setUpdatedRecords] =
    useState<DashboardUpdatedRecordsResponse | null>(null);
  const [appliedFilter, setAppliedFilter] =
    useState<AdvanceDashboardStatsFilter>({});
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isLoadingLive, setIsLoadingLive] = useState<boolean>(false);
  const [isLoadingRecords, setIsLoadingRecords] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [recordsError, setRecordsError] = useState<string | null>(null);

  const hasLoadedStatsRef = useRef<boolean>(false);

  const fetchStats = useCallback(
    async (filter?: AdvanceDashboardStatsFilter) => {
      const nextFilter = filter ?? {};
      setError(null);
      if (!hasLoadedStatsRef.current) {
        setIsLoading(true);
      }
      setIsRefreshing(true);

      try {
        const stats = await getAdvanceDashboardStatsUseCase.execute(nextFilter);
        hasLoadedStatsRef.current = true;
        setData(stats);
        setAppliedFilter(nextFilter);
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Error al cargar las estadísticas';
        setError(msg);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [getAdvanceDashboardStatsUseCase]
  );

  const fetchUpdatedRecords = useCallback(
    async (filter?: DashboardUpdatedRecordsFilter) => {
      setIsLoadingRecords(true);
      setRecordsError(null);
      try {
        const records =
          await getDashboardUpdatedRecordsUseCase.execute(filter);
        setUpdatedRecords(records);
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Error al cargar el listado de registros actualizados';
        setRecordsError(msg);
      } finally {
        setIsLoadingRecords(false);
      }
    },
    [getDashboardUpdatedRecordsUseCase]
  );

  const fetchLiveData = useCallback(async () => {
    setIsLoadingLive(true);
    setError(null);
    try {
      const stats = await getLiveUpdateMapConnectionsUseCase.execute();
      setLiveData(stats);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Error al cargar las estadísticas';
      setError(msg);
    } finally {
      setIsLoadingLive(false);
    }
  }, [getLiveUpdateMapConnectionsUseCase]);

  return {
    data,
    liveData,
    updatedRecords,
    appliedFilter,
    isLoading,
    isRefreshing,
    isLoadingLive,
    isLoadingRecords,
    error,
    recordsError,
    fetchStats,
    fetchUpdatedRecords,
    fetchLiveData
  };
};
