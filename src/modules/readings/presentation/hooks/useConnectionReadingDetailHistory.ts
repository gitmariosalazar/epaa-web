import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  DEFAULT_DETAIL_HISTORY_SORT,
  DEFAULT_LOCAL_FILTERS,
  YEAR_MONTH_PATTERN,
  buildDefaultMonthRange,
  computeConnectionReadingDetailSummary,
  filterConnectionReadingDetails,
  sortConnectionReadingDetails,
  validateConnectionReadingDetailHistoryQuery,
  type ConnectionReadingDetail,
  type ConnectionReadingDetailHistoryQuery,
  type ConnectionReadingDetailLocalFilters,
  type ConnectionReadingDetailSortConfig,
  type ConnectionReadingDetailSortKey,
  type ConnectionReadingDetailSummary
} from '../../domain/models/ConnectionReadingDetailHistory';
import type { GetConnectionReadingDetailHistoryUseCase } from '../../application/usecases/GetConnectionReadingDetailHistoryUseCase';
import { useReadingsContext } from '../context/ReadingsContext';
import { extractReadingHistoryErrorMessage } from '../config/connectionReadingDetailHistoryConfig';

export interface UseConnectionReadingDetailHistoryReturn {
  // Query inputs
  query: ConnectionReadingDetailHistoryQuery;
  lastExecutedQuery: ConnectionReadingDetailHistoryQuery | null;
  setCadastralKey: (value: string) => void;
  setFromMonth: (value: string) => void;
  setToMonth: (value: string) => void;
  applyMonthRange: (range: { fromMonth: string; toMonth: string }) => void;
  // Data & states
  rawRecords: ConnectionReadingDetail[];
  records: ConnectionReadingDetail[];
  summary: ConnectionReadingDetailSummary | null;
  isLoading: boolean;
  hasSearched: boolean;
  error: string | null;
  validationError: string | null;
  clearError: () => void;
  // Local refinement & sorting
  localFilters: ConnectionReadingDetailLocalFilters;
  setLocalSearch: (value: string) => void;
  toggleOnlyWithPhotos: () => void;
  toggleOnlyWithObservations: () => void;
  toggleOnlyWithUpdates: () => void;
  hasLocalFilters: boolean;
  clearLocalFilters: () => void;
  sortConfig: ConnectionReadingDetailSortConfig;
  setSort: (key: string, direction: 'asc' | 'desc') => void;
  toggleSort: (key: ConnectionReadingDetailSortKey) => void;
  // Actions
  executeSearch: (overrideQuery?: ConnectionReadingDetailHistoryQuery) => Promise<void>;
  refresh: () => Promise<void>;
  resetAll: () => void;
}

/**
 * useConnectionReadingDetailHistory — Presentation ViewModel Hook
 *
 * Clean Architecture & SOLID:
 * - SRP: Coordinates query form state, async fetch lifecycle (with stale-request
 *        guard), URL deep-link hydration, client-side refinement, and sorting.
 * - DIP: Depends on `GetConnectionReadingDetailHistoryUseCase` from context
 *        (or injected via optional parameter for isolated testing).
 */
export const useConnectionReadingDetailHistory = (
  injectedUseCase?: GetConnectionReadingDetailHistoryUseCase
): UseConnectionReadingDetailHistoryReturn => {
  const { getConnectionReadingDetailHistoryUseCase } = useReadingsContext();
  const useCase = injectedUseCase ?? getConnectionReadingDetailHistoryUseCase;

  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = useMemo<ConnectionReadingDetailHistoryQuery>(() => {
    const defaultRange = buildDefaultMonthRange(5);
    const paramKey = searchParams.get('cadastralKey')?.trim() ?? '';
    const paramFrom = searchParams.get('fromMonth')?.trim() ?? '';
    const paramTo = searchParams.get('toMonth')?.trim() ?? '';

    return {
      cadastralKey: paramKey,
      fromMonth: YEAR_MONTH_PATTERN.test(paramFrom)
        ? paramFrom
        : defaultRange.fromMonth,
      toMonth: YEAR_MONTH_PATTERN.test(paramTo)
        ? paramTo
        : defaultRange.toMonth
    };
  }, [searchParams]);

  const [query, setQuery] =
    useState<ConnectionReadingDetailHistoryQuery>(initialQuery);
  const [lastExecutedQuery, setLastExecutedQuery] =
    useState<ConnectionReadingDetailHistoryQuery | null>(null);
  const [rawRecords, setRawRecords] = useState<ConnectionReadingDetail[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [localFilters, setLocalFilters] =
    useState<ConnectionReadingDetailLocalFilters>({ ...DEFAULT_LOCAL_FILTERS });
  const [sortConfig, setSortConfig] =
    useState<ConnectionReadingDetailSortConfig>({
      ...DEFAULT_DETAIL_HISTORY_SORT
    });

  // Race-condition protection for overlapping async queries
  const requestSeqRef = useRef(0);
  const didAutoHydrateRef = useRef(false);

  const executeSearch = useCallback(
    async (overrideQuery?: ConnectionReadingDetailHistoryQuery) => {
      const target = overrideQuery ?? query;
      const validation = validateConnectionReadingDetailHistoryQuery(target);

      if (!validation.isValid) {
        setValidationError(validation.error);
        return;
      }

      setValidationError(null);
      setError(null);
      setIsLoading(true);
      setHasSearched(true);

      const requestId = ++requestSeqRef.current;

      try {
        const result = await useCase.execute(validation.normalized);
        if (requestId !== requestSeqRef.current) return;

        setRawRecords(result);
        setLastExecutedQuery(validation.normalized);
        setSearchParams(
          {
            cadastralKey: validation.normalized.cadastralKey,
            fromMonth: validation.normalized.fromMonth,
            toMonth: validation.normalized.toMonth
          },
          { replace: true }
        );
      } catch (err: unknown) {
        if (requestId !== requestSeqRef.current) return;
        const parsed = extractReadingHistoryErrorMessage(err);
        if (parsed.isNotFound) {
          // 404 from gateway means empty range — display clean empty state
          setRawRecords([]);
          setLastExecutedQuery(validation.normalized);
          setError(null);
        } else {
          setRawRecords([]);
          setError(parsed.message);
        }
      } finally {
        if (requestId === requestSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    [query, useCase, setSearchParams]
  );

  // Auto-run search once if deep-linked with ?cadastralKey=...
  useEffect(() => {
    if (didAutoHydrateRef.current) return;
    didAutoHydrateRef.current = true;
    if (!initialQuery.cadastralKey) return;

    let cancelled = false;
    const hydrate = async () => {
      await Promise.resolve();
      if (!cancelled) {
        await executeSearch(initialQuery);
      }
    };
    void hydrate();

    return () => {
      cancelled = true;
    };
  }, [initialQuery, executeSearch]);

  const setCadastralKey = useCallback((cadastralKey: string) => {
    setValidationError(null);
    setQuery((prev) => ({ ...prev, cadastralKey }));
  }, []);

  const setFromMonth = useCallback((fromMonth: string) => {
    setValidationError(null);
    setQuery((prev) => ({ ...prev, fromMonth }));
  }, []);

  const setToMonth = useCallback((toMonth: string) => {
    setValidationError(null);
    setQuery((prev) => ({ ...prev, toMonth }));
  }, []);

  const applyMonthRange = useCallback(
    (range: { fromMonth: string; toMonth: string }) => {
      setValidationError(null);
      setQuery((prev) => {
        const next = {
          ...prev,
          fromMonth: range.fromMonth,
          toMonth: range.toMonth
        };
        if (next.cadastralKey.trim()) {
          void executeSearch(next);
        }
        return next;
      });
    },
    [executeSearch]
  );

  const refresh = useCallback(async () => {
    if (lastExecutedQuery) {
      await executeSearch(lastExecutedQuery);
    } else if (query.cadastralKey.trim()) {
      await executeSearch(query);
    }
  }, [lastExecutedQuery, query, executeSearch]);

  const resetAll = useCallback(() => {
    requestSeqRef.current += 1;
    const defaultRange = buildDefaultMonthRange(5);
    setQuery({
      cadastralKey: '',
      fromMonth: defaultRange.fromMonth,
      toMonth: defaultRange.toMonth
    });
    setLastExecutedQuery(null);
    setRawRecords([]);
    setHasSearched(false);
    setError(null);
    setValidationError(null);
    setLocalFilters({ ...DEFAULT_LOCAL_FILTERS });
    setSortConfig({ ...DEFAULT_DETAIL_HISTORY_SORT });
    setSearchParams({}, { replace: true });
  }, [setSearchParams]);

  const clearError = useCallback(() => {
    setError(null);
    setValidationError(null);
  }, []);

  const setLocalSearch = useCallback((search: string) => {
    setLocalFilters((prev) => ({ ...prev, search }));
  }, []);

  const toggleOnlyWithPhotos = useCallback(() => {
    setLocalFilters((prev) => ({
      ...prev,
      onlyWithPhotos: !prev.onlyWithPhotos
    }));
  }, []);

  const toggleOnlyWithObservations = useCallback(() => {
    setLocalFilters((prev) => ({
      ...prev,
      onlyWithObservations: !prev.onlyWithObservations
    }));
  }, []);

  const toggleOnlyWithUpdates = useCallback(() => {
    setLocalFilters((prev) => ({
      ...prev,
      onlyWithUpdates: !prev.onlyWithUpdates
    }));
  }, []);

  const clearLocalFilters = useCallback(() => {
    setLocalFilters({ ...DEFAULT_LOCAL_FILTERS });
  }, []);

  const hasLocalFilters =
    localFilters.search.trim().length > 0 ||
    localFilters.onlyWithPhotos ||
    localFilters.onlyWithObservations ||
    localFilters.onlyWithUpdates;

  const setSort = useCallback((key: string, direction: 'asc' | 'desc') => {
    setSortConfig({ key, direction });
  }, []);

  const toggleSort = useCallback((key: ConnectionReadingDetailSortKey) => {
    setSortConfig((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === 'desc' ? 'asc' : 'desc' };
      }
      return { key, direction: key === 'observation' ? 'asc' : 'desc' };
    });
  }, []);

  const summary = useMemo(
    () => computeConnectionReadingDetailSummary(rawRecords),
    [rawRecords]
  );

  const records = useMemo(() => {
    const filtered = filterConnectionReadingDetails(rawRecords, localFilters);
    return sortConnectionReadingDetails(filtered, sortConfig);
  }, [rawRecords, localFilters, sortConfig]);

  return {
    query,
    lastExecutedQuery,
    setCadastralKey,
    setFromMonth,
    setToMonth,
    applyMonthRange,
    rawRecords,
    records,
    summary,
    isLoading,
    hasSearched,
    error,
    validationError,
    clearError,
    localFilters,
    setLocalSearch,
    toggleOnlyWithPhotos,
    toggleOnlyWithObservations,
    toggleOnlyWithUpdates,
    hasLocalFilters,
    clearLocalFilters,
    sortConfig,
    setSort,
    toggleSort,
    executeSearch,
    refresh,
    resetAll
  };
};
