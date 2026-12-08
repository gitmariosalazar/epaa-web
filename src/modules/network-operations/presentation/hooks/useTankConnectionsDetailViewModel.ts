import { useCallback, useState } from 'react';
import type {
  TankAnalyticsFilter,
  TankConnectionDetail
} from '../../domain/models/TankAnalytics';
import { useNetworkOperationsContext } from '../context/NetworkOperationsContext';

export interface TankConnectionsDetailViewModel {
  readonly connectionsDetail: TankConnectionDetail[];
  readonly loadingConnectionsDetail: boolean;
  readonly errorConnectionsDetail: string | null;
  readonly fetchConnectionsDetail: (
    filter: TankAnalyticsFilter
  ) => Promise<TankConnectionDetail[]>;
  readonly resetConnectionsDetail: () => void;
}

export function useTankConnectionsDetailViewModel(): TankConnectionsDetailViewModel {
  const { getTankConnectionsDetailUseCase } = useNetworkOperationsContext();

  const [connectionsDetail, setConnectionsDetail] = useState<
    TankConnectionDetail[]
  >([]);
  const [loadingConnectionsDetail, setLoadingConnectionsDetail] =
    useState<boolean>(false);
  const [errorConnectionsDetail, setErrorConnectionsDetail] = useState<
    string | null
  >(null);

  const fetchConnectionsDetail = useCallback(
    async (filter: TankAnalyticsFilter): Promise<TankConnectionDetail[]> => {
      setLoadingConnectionsDetail(true);
      setErrorConnectionsDetail(null);
      try {
        const data = await getTankConnectionsDetailUseCase.execute(filter);
        setConnectionsDetail(data);
        return data;
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'Error al obtener el detalle de acometidas del tanque.';
        setErrorConnectionsDetail(message);
        setConnectionsDetail([]);
        return [];
      } finally {
        setLoadingConnectionsDetail(false);
      }
    },
    [getTankConnectionsDetailUseCase]
  );

  const resetConnectionsDetail = useCallback((): void => {
    setConnectionsDetail([]);
    setErrorConnectionsDetail(null);
  }, []);

  return {
    connectionsDetail,
    loadingConnectionsDetail,
    errorConnectionsDetail,
    fetchConnectionsDetail,
    resetConnectionsDetail
  };
}
