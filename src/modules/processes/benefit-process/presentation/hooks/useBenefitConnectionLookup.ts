import { useCallback, useState } from 'react';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import type {
  BenefitConnectionOptionDto,
  BenefitConnectionStatusResponseDto,
} from '../../domain/dto/benefit-process.dto';
import { useBenefitProcessContext } from '../context/BenefitProcessContext';
import { extractBenefitProcessErrorMessage } from '../../infrastructure/mappers/benefit-process-error.helper';

export interface UseBenefitConnectionLookupOptions {
  onConnectionResolved?: (status: BenefitConnectionStatusResponseDto) => void;
}

export interface UseBenefitConnectionLookupResult {
  connectionQuery: string;
  setConnectionQuery: (value: string) => void;
  matchedConnections: BenefitConnectionOptionDto[];
  connectionStatus: BenefitConnectionStatusResponseDto | null;
  isSearching: boolean;
  isLoadingSelectedStatus: boolean;
  searchConnections: () => Promise<void>;
  selectConnectionOption: (connectionId: string) => Promise<void>;
  resetConnectionLookup: () => void;
}

/**
 * useBenefitConnectionLookup (SRP + DIP + OCP)
 * Orquesta la búsqueda de acometidas por cédula/RUC, clave catastral o código
 * y la consulta del estado de beneficio vigente de la acometida seleccionada.
 */
export function useBenefitConnectionLookup(
  options: UseBenefitConnectionLookupOptions = {},
): UseBenefitConnectionLookupResult {
  const { onConnectionResolved } = options;
  const { findConnectionsByQueryUseCase, getConnectionStatusUseCase } =
    useBenefitProcessContext();

  const [connectionQuery, setConnectionQuery] = useState('');
  const [matchedConnections, setMatchedConnections] = useState<
    BenefitConnectionOptionDto[]
  >([]);
  const [connectionStatus, setConnectionStatus] =
    useState<BenefitConnectionStatusResponseDto | null>(null);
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
          extractBenefitProcessErrorMessage(
            err,
            'No se pudo obtener el estado de beneficio de la acometida.',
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
        extractBenefitProcessErrorMessage(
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
