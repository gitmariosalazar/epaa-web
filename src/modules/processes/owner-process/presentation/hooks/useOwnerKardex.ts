import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import type {
  CurrentOwnerResponseDto,
  OwnerHistoryEntryResponseDto
} from '../../domain/dto/owner-process.dto';
import type {
  OwnerKardexReaders,
  OwnerKardexSearchMode,
  OwnerKardexSortConfig
} from '../../domain/models/OwnerKardexQuery';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';
import {
  OWNER_KARDEX_PAGE_SIZE,
  sortOwnerKardexEntries
} from '../config/ownerKardexConfig';
import { useOwnerProcessContext } from '../context/OwnerProcessContext';

interface ActiveSearchCriteria {
  mode: OwnerKardexSearchMode;
  query: string;
}

export interface UseOwnerKardexResult {
  mode: OwnerKardexSearchMode;
  query: string;
  hasSearched: boolean;
  isLoading: boolean;
  error: string | null;
  currentOwner: CurrentOwnerResponseDto | null;
  entries: OwnerHistoryEntryResponseDto[];
  total: number;
  page: number;
  pageSize: number;
  isServerSidePagination: boolean;
  sortConfig: OwnerKardexSortConfig | null;
  setMode: (nextMode: OwnerKardexSearchMode) => void;
  setQuery: (nextQuery: string) => void;
  submitSearch: () => void;
  clearSearch: () => void;
  refresh: () => void;
  setPage: (nextPage: number) => void;
  toggleSort: (key: string) => void;
  setSort: (key: string, direction: 'asc' | 'desc') => void;
}

/**
 * useOwnerKardex
 *
 * Layer: Presentation (Clean Architecture)
 * SOLID:
 * - SRP: Owns search mode, query state, CurrentOwner + Kardex history loading,
 *        client-mode server-side pagination, sorting, and request cancellation.
 * - DIP / ISP: Consumes only the segregated `OwnerKardexReaders` ports
 *              (defaulting to context use cases, overridable for testing).
 */
export function useOwnerKardex(
  readersOverride?: OwnerKardexReaders,
  pageSize: number = OWNER_KARDEX_PAGE_SIZE
): UseOwnerKardexResult {
  const {
    getCurrentOwnerUseCase,
    getHistoryByConnectionUseCase,
    getHistoryByClientUseCase
  } = useOwnerProcessContext();

  const readers = useMemo<OwnerKardexReaders>(
    () =>
      readersOverride ?? {
        getCurrentOwner: getCurrentOwnerUseCase,
        getHistoryByConnection: getHistoryByConnectionUseCase,
        getHistoryByClient: getHistoryByClientUseCase
      },
    [
      readersOverride,
      getCurrentOwnerUseCase,
      getHistoryByConnectionUseCase,
      getHistoryByClientUseCase
    ]
  );

  const [mode, setModeState] = useState<OwnerKardexSearchMode>('connection');
  const [query, setQuery] = useState('');
  const [activeSearch, setActiveSearch] =
    useState<ActiveSearchCriteria | null>(null);
  const [page, setPageState] = useState(1);
  const [refreshTick, setRefreshTick] = useState(0);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentOwner, setCurrentOwner] =
    useState<CurrentOwnerResponseDto | null>(null);
  const [entries, setEntries] = useState<OwnerHistoryEntryResponseDto[]>([]);
  const [total, setTotal] = useState(0);
  const [sortConfig, setSortConfig] = useState<OwnerKardexSortConfig | null>(
    null
  );

  const requestSeqRef = useRef(0);

  useEffect(() => {
    if (!activeSearch) return;

    const seq = requestSeqRef.current + 1;
    requestSeqRef.current = seq;
    let cancelled = false;

    const runQuery = async () => {
      if (activeSearch.mode === 'connection') {
        const [owner, history] = await Promise.all([
          readers.getCurrentOwner.execute(activeSearch.query),
          readers.getHistoryByConnection.execute(activeSearch.query)
        ]);
        if (cancelled || requestSeqRef.current !== seq) return;
        setCurrentOwner(owner);
        setEntries(history);
        setTotal(history.length);
        setError(null);
      } else {
        const offset = Math.max(0, (page - 1) * pageSize);
        const result = await readers.getHistoryByClient.execute(
          activeSearch.query,
          pageSize,
          offset
        );
        if (cancelled || requestSeqRef.current !== seq) return;
        setCurrentOwner(null);
        setEntries(result.items);
        setTotal(result.total);
        setError(null);
      }
    };

    runQuery()
      .catch((err: unknown) => {
        if (cancelled || requestSeqRef.current !== seq) return;
        const message = extractOwnerProcessErrorMessage(
          err,
          'No se encontraron registros para el criterio ingresado.'
        );
        setError(message);
        MessageToastCustom('error', message, 'Sin resultados');
      })
      .finally(() => {
        if (cancelled || requestSeqRef.current !== seq) return;
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [readers, activeSearch, page, pageSize, refreshTick]);

  const setMode = useCallback((nextMode: OwnerKardexSearchMode) => {
    requestSeqRef.current += 1;
    setModeState(nextMode);
    setActiveSearch(null);
    setCurrentOwner(null);
    setEntries([]);
    setTotal(0);
    setPageState(1);
    setError(null);
    setIsLoading(false);
  }, []);

  const submitSearch = useCallback(() => {
    const cleaned = query.trim();
    if (!cleaned) return;

    setIsLoading(true);
    setError(null);
    setCurrentOwner(null);
    setEntries([]);
    setTotal(0);
    setPageState(1);
    setActiveSearch({ mode, query: cleaned });
    setRefreshTick((tick) => tick + 1);
  }, [mode, query]);

  const clearSearch = useCallback(() => {
    requestSeqRef.current += 1;
    setQuery('');
    setActiveSearch(null);
    setCurrentOwner(null);
    setEntries([]);
    setTotal(0);
    setPageState(1);
    setError(null);
    setIsLoading(false);
  }, []);

  const refresh = useCallback(() => {
    if (!activeSearch) return;
    setIsLoading(true);
    setError(null);
    setRefreshTick((tick) => tick + 1);
  }, [activeSearch]);

  const setPage = useCallback(
    (nextPage: number) => {
      const normalized = Math.max(1, nextPage);
      if (activeSearch?.mode === 'client') {
        setIsLoading(true);
        setError(null);
      }
      setPageState(normalized);
    },
    [activeSearch]
  );

  const toggleSort = useCallback((key: string) => {
    setSortConfig((prev) =>
      prev && prev.key === key
        ? { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' }
    );
  }, []);

  const setSort = useCallback((key: string, direction: 'asc' | 'desc') => {
    setSortConfig({ key, direction });
  }, []);

  const sortedEntries = useMemo(
    () => sortOwnerKardexEntries(entries, sortConfig),
    [entries, sortConfig]
  );

  return {
    mode,
    query,
    hasSearched: activeSearch !== null,
    isLoading,
    error,
    currentOwner,
    entries: sortedEntries,
    total,
    page,
    pageSize,
    isServerSidePagination: activeSearch?.mode === 'client',
    sortConfig,
    setMode,
    setQuery,
    submitSearch,
    clearSearch,
    refresh,
    setPage,
    toggleSort,
    setSort
  };
}
