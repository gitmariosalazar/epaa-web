import { useCallback, useState } from 'react';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import type {
  CurrentOwnerResponseDto,
  OwnerConnectionOptionDto,
} from '../../domain/dto/owner-process.dto';
import { useOwnerProcessContext } from '../context/OwnerProcessContext';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';

export interface UseOwnerConnectionLookupOptions {
  onOwnerResolved?: (owner: CurrentOwnerResponseDto) => void;
}

export interface UseOwnerConnectionLookupResult {
  connectionQuery: string;
  setConnectionQuery: (value: string) => void;
  matchedConnections: OwnerConnectionOptionDto[];
  currentOwner: CurrentOwnerResponseDto | null;
  isSearching: boolean;
  isLoadingSelectedOwner: boolean;
  searchConnections: () => Promise<void>;
  selectConnectionOption: (connectionId: string) => Promise<void>;
  refreshSelectedOwner: (
    connectionId: string,
  ) => Promise<CurrentOwnerResponseDto | null>;
}

/**
 * useOwnerConnectionLookup (SRP + DIP + OCP)
 * Orquesta la búsqueda de acometidas por cédula/RUC, clave catastral o código
 * y la resolución del titular vigente de la acometida seleccionada.
 */
export function useOwnerConnectionLookup(
  options: UseOwnerConnectionLookupOptions = {},
): UseOwnerConnectionLookupResult {
  const { onOwnerResolved } = options;
  const { findConnectionsByQueryUseCase, getCurrentOwnerUseCase } =
    useOwnerProcessContext();

  const [connectionQuery, setConnectionQuery] = useState('');
  const [matchedConnections, setMatchedConnections] = useState<
    OwnerConnectionOptionDto[]
  >([]);
  const [currentOwner, setCurrentOwner] =
    useState<CurrentOwnerResponseDto | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingSelectedOwner, setIsLoadingSelectedOwner] = useState(false);

  const selectConnectionOption = useCallback(
    async (connectionId: string) => {
      setIsLoadingSelectedOwner(true);
      try {
        const owner = await getCurrentOwnerUseCase.execute(connectionId);
        setCurrentOwner(owner);
        onOwnerResolved?.(owner);
        MessageToastCustom(
          'success',
          `Acometida ${owner.connectionId} encontrada. Titular actual: ${owner.currentClientName}.`,
          'Acometida localizada',
        );
      } catch (err: unknown) {
        setCurrentOwner(null);
        MessageToastCustom(
          'error',
          extractOwnerProcessErrorMessage(
            err,
            'No se pudo obtener el titular vigente de la acometida.',
          ),
          'Error al consultar acometida',
        );
      } finally {
        setIsLoadingSelectedOwner(false);
      }
    },
    [getCurrentOwnerUseCase, onOwnerResolved],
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
    setCurrentOwner(null);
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
      const owner = await getCurrentOwnerUseCase.execute(query);
      setCurrentOwner(owner);
      onOwnerResolved?.(owner);
      MessageToastCustom(
        'success',
        `Acometida ${owner.connectionId} encontrada. Titular actual: ${owner.currentClientName}.`,
        'Acometida localizada',
      );
    } catch (err: unknown) {
      setCurrentOwner(null);
      setMatchedConnections([]);
      MessageToastCustom(
        'error',
        extractOwnerProcessErrorMessage(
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
    getCurrentOwnerUseCase,
    onOwnerResolved,
    selectConnectionOption,
  ]);

  const refreshSelectedOwner = useCallback(
    async (connectionId: string): Promise<CurrentOwnerResponseDto | null> => {
      try {
        const owner = await getCurrentOwnerUseCase.execute(connectionId);
        setCurrentOwner(owner);
        return owner;
      } catch {
        return null;
      }
    },
    [getCurrentOwnerUseCase],
  );

  return {
    connectionQuery,
    setConnectionQuery,
    matchedConnections,
    currentOwner,
    isSearching,
    isLoadingSelectedOwner,
    searchConnections,
    selectConnectionOption,
    refreshSelectedOwner,
  };
}
