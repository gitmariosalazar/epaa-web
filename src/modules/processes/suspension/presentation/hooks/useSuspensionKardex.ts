import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  SuspensionHistoryEntryResponseDto,
  SuspensionType
} from '../../domain/dto/suspension-process.dto';
import type {
  SuspensionKardexFilters,
  SuspensionKardexLister,
  SuspensionKardexSortConfig
} from '../../domain/models/SuspensionKardexQuery';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';
import {
  DEFAULT_SUSPENSION_KARDEX_FILTERS,
  hasCustomSuspensionKardexFilters,
  sortSuspensionKardexEntries,
  SUSPENSION_KARDEX_PAGE_SIZE
} from '../config/suspensionKardexConfig';
import { useSuspensionProcessContext } from '../context/SuspensionProcessContext';

export interface UseSuspensionKardexResult {
  entries: SuspensionHistoryEntryResponseDto[];
  total: number;
  page: number;
  pageSize: number;
  isLoading: boolean;
  error: string | null;
  draftFilters: SuspensionKardexFilters;
  hasCustomFilters: boolean;
  sortConfig: SuspensionKardexSortConfig | null;
  setConnectionFilterDraft: (value: string) => void;
  setClientFilterDraft: (value: string) => void;
  setTypeFilter: (value: SuspensionType | '') => void;
  applyFilters: () => void;
  resetFilters: () => void;
  refresh: () => void;
  setPage: (nextPage: number) => void;
  toggleSort: (key: string) => void;
  setSort: (key: string, direction: 'asc' | 'desc') => void;
}

/**
 * useSuspensionKardex
 *
 * Layer: Presentation (Clean Architecture)
 * SOLID:
 * - SRP: Manages Kardex query filters, server-side pagination, sorting, and
 *        race-condition-safe loading.
 * - DIP / ISP: Consumes only the segregated `SuspensionKardexLister` port
 *              (injected via context or explicit override for testing).
 */
export function useSuspensionKardex(
  listerOverride?: SuspensionKardexLister,
  pageSize: number = SUSPENSION_KARDEX_PAGE_SIZE
): UseSuspensionKardexResult {
  const { getSuspensionHistoryUseCase } = useSuspensionProcessContext();
  const kardexLister = listerOverride ?? getSuspensionHistoryUseCase;

  const [entries, setEntries] = useState<SuspensionHistoryEntryResponseDto[]>(
    []
  );
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [draftFilters, setDraftFilters] = useState<SuspensionKardexFilters>(
    DEFAULT_SUSPENSION_KARDEX_FILTERS
  );
  const [appliedFilters, setAppliedFilters] = useState<SuspensionKardexFilters>(
    DEFAULT_SUSPENSION_KARDEX_FILTERS
  );
  const [page, setPageState] = useState(1);
  const [refreshTick, setRefreshTick] = useState(0);
  const [sortConfig, setSortConfig] =
    useState<SuspensionKardexSortConfig | null>(null);

  const requestSeqRef = useRef(0);

  useEffect(() => {
    const seq = requestSeqRef.current + 1;
    requestSeqRef.current = seq;
    let cancelled = false;

    const offset = Math.max(0, (page - 1) * pageSize);

    kardexLister
      .execute({
        connectionId: appliedFilters.connectionId.trim() || undefined,
        clientId: appliedFilters.clientId.trim() || undefined,
        suspensionType: appliedFilters.suspensionType,
        limit: pageSize,
        offset
      })
      .then((res) => {
        if (cancelled || requestSeqRef.current !== seq) return;
        setEntries(res.items);
        setTotal(res.total);
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled || requestSeqRef.current !== seq) return;
        setError(
          extractSuspensionProcessErrorMessage(
            err,
            'No se pudo cargar el Kardex de suspensiones.'
          )
        );
      })
      .finally(() => {
        if (cancelled || requestSeqRef.current !== seq) return;
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [kardexLister, appliedFilters, page, pageSize, refreshTick]);

  const setConnectionFilterDraft = useCallback((value: string) => {
    setDraftFilters((prev) => ({ ...prev, connectionId: value }));
  }, []);

  const setClientFilterDraft = useCallback((value: string) => {
    setDraftFilters((prev) => ({ ...prev, clientId: value }));
  }, []);

  const setTypeFilter = useCallback((value: SuspensionType | '') => {
    setIsLoading(true);
    setError(null);
    setDraftFilters((prev) => ({ ...prev, suspensionType: value }));
    setAppliedFilters((prev) => ({ ...prev, suspensionType: value }));
    setPageState(1);
  }, []);

  const applyFilters = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setAppliedFilters({ ...draftFilters });
    setPageState(1);
    setRefreshTick((tick) => tick + 1);
  }, [draftFilters]);

  const resetFilters = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setDraftFilters(DEFAULT_SUSPENSION_KARDEX_FILTERS);
    setAppliedFilters(DEFAULT_SUSPENSION_KARDEX_FILTERS);
    setPageState(1);
    setRefreshTick((tick) => tick + 1);
  }, []);

  const refresh = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setRefreshTick((tick) => tick + 1);
  }, []);

  const setPage = useCallback((nextPage: number) => {
    setIsLoading(true);
    setError(null);
    setPageState(Math.max(1, nextPage));
  }, []);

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
    () => sortSuspensionKardexEntries(entries, sortConfig),
    [entries, sortConfig]
  );

  const hasCustomFilters = useMemo(
    () =>
      hasCustomSuspensionKardexFilters(draftFilters) ||
      hasCustomSuspensionKardexFilters(appliedFilters),
    [draftFilters, appliedFilters]
  );

  return {
    entries: sortedEntries,
    total,
    page,
    pageSize,
    isLoading,
    error,
    draftFilters,
    hasCustomFilters,
    sortConfig,
    setConnectionFilterDraft,
    setClientFilterDraft,
    setTypeFilter,
    applyFilters,
    resetFilters,
    refresh,
    setPage,
    toggleSort,
    setSort
  };
}
