import { useCallback, useState } from 'react';
import type {
  TankAnalyticsFilter,
  TankMonthlySummary
} from '../../domain/models/TankAnalytics';
import { useNetworkOperationsContext } from '../context/NetworkOperationsContext';

export interface TankMonthlySummaryViewModel {
  readonly monthlySummary: TankMonthlySummary[];
  readonly loadingMonthlySummary: boolean;
  readonly errorMonthlySummary: string | null;
  readonly fetchMonthlySummary: (
    filter: TankAnalyticsFilter
  ) => Promise<TankMonthlySummary[]>;
  readonly resetMonthlySummary: () => void;
}

export function useTankMonthlySummaryViewModel(): TankMonthlySummaryViewModel {
  const { getTankMonthlySummaryUseCase } = useNetworkOperationsContext();

  const [monthlySummary, setMonthlySummary] = useState<TankMonthlySummary[]>(
    []
  );
  const [loadingMonthlySummary, setLoadingMonthlySummary] =
    useState<boolean>(false);
  const [errorMonthlySummary, setErrorMonthlySummary] = useState<string | null>(
    null
  );

  const fetchMonthlySummary = useCallback(
    async (filter: TankAnalyticsFilter): Promise<TankMonthlySummary[]> => {
      setLoadingMonthlySummary(true);
      setErrorMonthlySummary(null);
      try {
        const data = await getTankMonthlySummaryUseCase.execute(filter);
        setMonthlySummary(data);
        return data;
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'Error al obtener el resumen mensual del tanque.';
        setErrorMonthlySummary(message);
        setMonthlySummary([]);
        return [];
      } finally {
        setLoadingMonthlySummary(false);
      }
    },
    [getTankMonthlySummaryUseCase]
  );

  const resetMonthlySummary = useCallback((): void => {
    setMonthlySummary([]);
    setErrorMonthlySummary(null);
  }, []);

  return {
    monthlySummary,
    loadingMonthlySummary,
    errorMonthlySummary,
    fetchMonthlySummary,
    resetMonthlySummary
  };
}
