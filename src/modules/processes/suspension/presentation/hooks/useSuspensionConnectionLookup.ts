import { useCallback, useState } from 'react';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import type {
  SuspensionConnectionOptionDto,
  SuspensionConnectionStatusResponseDto,
} from '../../domain/dto/suspension-process.dto';
import { useSuspensionProcessContext } from '../context/SuspensionProcessContext';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';

export interface UseSuspensionConnectionLookupOptions {
  onConnectionResolved?: (status: SuspensionConnectionStatusResponseDto) => void;
}

export interface UseSuspensionConnectionLookupResult {
  connectionQuery: string;
  setConnectionQuery: (value: string) => void;
  matchedConnections: SuspensionConnectionOptionDto[];
  connectionStatus: SuspensionConnectionStatusResponseDto | null;
  isSearching: boolean;
  isLoadingSelectedStatus: boolean;
  searchConnections: () => Promise<void>;
  selectConnectionOption: (connectionId: string) => Promise<void>;
  resetConnectionLookup: () => void;
}

/**
 * useSuspensionConnectionLookup (SRP + DIP + OCP)
 * Orquesta la búsqueda de acometidas por cédula/RUC, clave catastral o código
 * y la resolución del estado de elegibilidad de suspensión de la acometida seleccionada.
 */
export function useSuspensionConnectionLookup(
  options: UseSuspensionConnectionLookupOptions = {},
): UseSuspensionConnectionLookupResult {
  const { onConnectionResolved } = options;
  const { findConnectionsByQueryUseCase, getConnectionStatusUseCase } =
    useSuspensionProcessContext();

  const [connectionQuery, setConnectionQuery] = useState('');
  const [matchedConnections, setMatchedConnections] = useState<
    SuspensionConnectionOptionDto[]
  >([]);
  const [connectionStatus, setConnectionStatus] =
    useState<SuspensionConnectionStatusResponseDto | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingSelectedStatus, setIsLoadingSelectedStatus] = useState(false);

  const selectConnectionOption = useCallback(
    async (connectionId: string) => {
      setIsLoadingSelectedStatus(true);
      try {
        const status = await getConnectionStatusUseCase.execute(connectionId);
        setConnectionStatus(status);
        onConnectionResolved?.(status);
        MessageToastCustom(
          'success',
          `Acometida ${status.connectionId} localizada (${status.currentStateName}).`,
          'Acometida seleccionada',
        );
      } catch (err: unknown) {
        setConnectionStatus(null);
        MessageToastCustom(
          'error',
          extractSuspensionProcessErrorMessage(
            err,
            'No se pudo obtener el estado de suspensión de la acometida.',
          ),
          'Error al consultar acometida',
        );
      } finally {
        setIsLoadingSelectedStatus(false);
      }
    },
    [getConnectionStatusUseCase, onConnectionResolved],
  );

  const searchConnections = useCallback(async () => {
    const query = connectionQuery.trim();
    if (!query) {
      MessageToastCustom(
        'warning',
        'Ingrese la cédula/RUC del cliente, código de acometida o clave catastral.',
        'Dato requerido',
      );
      return;
    }

    setIsSearching(true);
    setConnectionStatus(null);
    setMatchedConnections([]);
    try {
      const list = await findConnectionsByQueryUseCase.execute(query);
      if (list.length > 0) {
        setMatchedConnections(list);
        if (list.length === 1) {
          await selectConnectionOption(list[0].connectionId);
        }
        return;
      }

      // Fallback directo por acometida_id (ej. 14-293)
      const status = await getConnectionStatusUseCase.execute(query);
      setConnectionStatus(status);
      onConnectionResolved?.(status);
      MessageToastCustom(
        'success',
        `Acometida ${status.connectionId} localizada (${status.currentStateName}).`,
        'Acometida encontrada',
      );
    } catch (err: unknown) {
      setConnectionStatus(null);
      setMatchedConnections([]);
      MessageToastCustom(
        'error',
        extractSuspensionProcessErrorMessage(
          err,
          'No se encontraron acometidas para la cédula, clave catastral o código ingresado.',
        ),
        'Sin resultados',
      );
    } finally {
      setIsSearching(false);
    }
  }, [
    connectionQuery,
    findConnectionsByQueryUseCase,
    getConnectionStatusUseCase,
    onConnectionResolved,
    selectConnectionOption,
  ]);

  const resetConnectionLookup = useCallback(() => {
    setConnectionQuery('');
    setMatchedConnections([]);
    setConnectionStatus(null);
  }, []);

  return {
    connectionQuery,
    setConnectionQuery,
    matchedConnections,
    connectionStatus,
    isSearching,
    isLoadingSelectedStatus,
    searchConnections,
    selectConnectionOption,
    resetConnectionLookup,
  };
}
