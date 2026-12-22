import { useEffect, useMemo, useState } from 'react';
import type { ValveAffectedConnectionsResponse } from '../../domain/models/HydraulicGis';
import { useNetworkOperationsContext } from '../context/NetworkOperationsContext';

export interface AffectedConnectionsViewModelState {
  readonly affectedConnectionsData: ValveAffectedConnectionsResponse | null;
  readonly loadingAffectedConnections: boolean;
  readonly errorAffectedConnections: string | null;
  readonly showAffectedConnectionsOnMap: boolean;
  readonly toggleShowAffectedConnectionsOnMap: () => void;
}

export function useAffectedConnectionsViewModel(
  closedValveCodes: ReadonlySet<string>
): AffectedConnectionsViewModelState {
  const { getValveAffectedConnectionsUseCase } = useNetworkOperationsContext();

  const [fetchedForKey, setFetchedForKey] = useState<string>('');
  const [data, setData] = useState<ValveAffectedConnectionsResponse | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [showAffectedConnectionsOnMap, setShowAffectedConnectionsOnMap] =
    useState<boolean>(true);

  const sortedCodes = useMemo<readonly string[]>(
    () => Array.from(closedValveCodes).sort((a, b) => a.localeCompare(b)),
    [closedValveCodes]
  );
  const codesKey = sortedCodes.join(',');

  useEffect(() => {
    if (sortedCodes.length === 0) {
      return;
    }

    let cancelled = false;

    getValveAffectedConnectionsUseCase
      .execute({
        valveCodes: sortedCodes,
        onlyActive: true
      })
      .then((response) => {
        if (!cancelled) {
          setData(response);
          setError(null);
          setFetchedForKey(codesKey);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message =
            err instanceof Error
              ? err.message
              : 'Error al consultar acometidas afectadas por cierre de válvulas';
          setError(message);
          setFetchedForKey(codesKey);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [codesKey, getValveAffectedConnectionsUseCase, sortedCodes]);

  const affectedConnectionsData =
    sortedCodes.length === 0 ? null : fetchedForKey === codesKey ? data : data;

  const loadingAffectedConnections =
    sortedCodes.length > 0 && fetchedForKey !== codesKey;

  const errorAffectedConnections = sortedCodes.length === 0 ? null : error;

  return {
    affectedConnectionsData,
    loadingAffectedConnections,
    errorAffectedConnections,
    showAffectedConnectionsOnMap,
    toggleShowAffectedConnectionsOnMap: () =>
      setShowAffectedConnectionsOnMap((prev) => !prev)
  };
}
