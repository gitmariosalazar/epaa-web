import { useCallback, useEffect, useState } from 'react';
import type {
  OwnerChangeRequestResponseDto,
  OwnerHistoryEntryResponseDto,
} from '../../domain/dto/owner-process.dto';
import { useOwnerProcessContext } from '../context/OwnerProcessContext';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';

/**
 * ViewModel SRP para el detalle operativo de una solicitud de Cambio de Propietario.
 */
export function useOwnerProcessDetailViewModel(requestId: string) {
  const { getRequestDetailUseCase, getHistoryByConnectionUseCase } =
    useOwnerProcessContext();

  const [request, setRequest] = useState<OwnerChangeRequestResponseDto | null>(
    null,
  );
  const [connectionHistory, setConnectionHistory] = useState<
    OwnerHistoryEntryResponseDto[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!requestId.trim()) {
      setError('Identificador de solicitud inválido.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const detail = await getRequestDetailUseCase.execute(requestId);
      setRequest(detail);

      if (detail.connectionId) {
        try {
          const history = await getHistoryByConnectionUseCase.execute(
            detail.connectionId,
          );
          setConnectionHistory(history);
        } catch {
          setConnectionHistory([]);
        }
      }
    } catch (err: unknown) {
      setError(
        extractOwnerProcessErrorMessage(
          err,
          'No se pudo cargar el detalle de la solicitud de cambio de propietario.',
        ),
      );
      setRequest(null);
    } finally {
      setIsLoading(false);
    }
  }, [requestId, getRequestDetailUseCase, getHistoryByConnectionUseCase]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  return {
    request,
    connectionHistory,
    isLoading,
    error,
    refresh: loadDetail,
  };
}
