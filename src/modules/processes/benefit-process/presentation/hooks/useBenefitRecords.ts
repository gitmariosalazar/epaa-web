import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  BenefitRecordResponseDto,
  BenefitRecordStatus,
  BenefitType
} from '../../domain/dto/benefit-process.dto';
import type {
  BenefitRecordsFilters,
  BenefitRecordsLister,
  BenefitRecordsSortConfig
} from '../../domain/models/BenefitRecordsQuery';
import { extractBenefitProcessErrorMessage } from '../../infrastructure/mappers/benefit-process-error.helper';
import {
  BENEFIT_RECORDS_PAGE_SIZE,
  DEFAULT_BENEFIT_RECORDS_FILTERS,
  hasCustomBenefitRecordsFilters,
  sortBenefitRecords
} from '../config/benefitRecordsConfig';
import { useBenefitProcessContext } from '../context/BenefitProcessContext';

export interface UseBenefitRecordsResult {
  records: BenefitRecordResponseDto[];
  total: number;
  page: number;
  pageSize: number;
  isLoading: boolean;
  error: string | null;
  draftFilters: BenefitRecordsFilters;
  hasCustomFilters: boolean;
  sortConfig: BenefitRecordsSortConfig | null;
  setBenefitTypeFilter: (value: BenefitType | '') => void;
  setStatusFilter: (value: BenefitRecordStatus | '') => void;
  setConnectionQueryDraft: (value: string) => void;
  setClientIdDraft: (value: string) => void;
  applyFilters: () => void;
  resetFilters: () => void;
  refresh: () => void;
  setPage: (nextPage: number) => void;
  toggleSort: (key: string) => void;
  setSort: (key: string, direction: 'asc' | 'desc') => void;
}

/**
 * useBenefitRecords
 *
 * Layer: Presentation (Clean Architecture)
 * SOLID:
 * - SRP: Owns Padrón records state, filters, server-side pagination, sorting,
 *        and race-condition-safe async loading.
 * - DIP / ISP: Depends strictly on the segregated `BenefitRecordsLister` port
 *              (injected via context or explicit override for testing).
 */
export function useBenefitRecords(
  listerOverride?: BenefitRecordsLister,
  pageSize: number = BENEFIT_RECORDS_PAGE_SIZE
): UseBenefitRecordsResult {
  const { listRecordsUseCase } = useBenefitProcessContext();
  const recordsLister = listerOverride ?? listRecordsUseCase;

  const [records, setRecords] = useState<BenefitRecordResponseDto[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [draftFilters, setDraftFilters] = useState<BenefitRecordsFilters>(
    DEFAULT_BENEFIT_RECORDS_FILTERS
  );
  const [appliedFilters, setAppliedFilters] = useState<BenefitRecordsFilters>(
    DEFAULT_BENEFIT_RECORDS_FILTERS
  );
  const [page, setPageState] = useState(1);
  const [refreshTick, setRefreshTick] = useState(0);
  const [sortConfig, setSortConfig] = useState<BenefitRecordsSortConfig | null>(
    null
  );

  const requestSeqRef = useRef(0);

  useEffect(() => {
    const seq = requestSeqRef.current + 1;
    requestSeqRef.current = seq;
    let cancelled = false;

    const offset = Math.max(0, (page - 1) * pageSize);

    recordsLister
      .execute({
        benefitType: appliedFilters.benefitType || undefined,
        status: appliedFilters.status || undefined,
        connectionId: appliedFilters.connectionId.trim() || undefined,
        clientId: appliedFilters.clientId.trim() || undefined,
        limit: pageSize,
        offset
      })
      .then((res) => {
        if (cancelled || requestSeqRef.current !== seq) return;
        setRecords(res.items);
        setTotal(res.total);
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled || requestSeqRef.current !== seq) return;
        setError(
          extractBenefitProcessErrorMessage(
            err,
            'No se pudo cargar el padrón de beneficios sociales.'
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
  }, [recordsLister, appliedFilters, page, pageSize, refreshTick]);

  const setBenefitTypeFilter = useCallback((value: BenefitType | '') => {
    setIsLoading(true);
    setError(null);
    setDraftFilters((prev) => ({ ...prev, benefitType: value }));
    setAppliedFilters((prev) => ({ ...prev, benefitType: value }));
    setPageState(1);
  }, []);

  const setStatusFilter = useCallback((value: BenefitRecordStatus | '') => {
    setIsLoading(true);
    setError(null);
    setDraftFilters((prev) => ({ ...prev, status: value }));
    setAppliedFilters((prev) => ({ ...prev, status: value }));
    setPageState(1);
  }, []);

  const setConnectionQueryDraft = useCallback((value: string) => {
    setDraftFilters((prev) => ({ ...prev, connectionId: value }));
  }, []);

  const setClientIdDraft = useCallback((value: string) => {
    setDraftFilters((prev) => ({ ...prev, clientId: value }));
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
    setDraftFilters(DEFAULT_BENEFIT_RECORDS_FILTERS);
    setAppliedFilters(DEFAULT_BENEFIT_RECORDS_FILTERS);
    setPageState(1);
    setRefreshTick((tick) => tick + 1);
  }, []);

  const refresh = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setRefreshTick((tick) => tick + 1);
  }, []);

  const setPage = useCallback((nextPage: number) => {
    const normalized = Math.max(1, nextPage);
    setIsLoading(true);
    setError(null);
    setPageState(normalized);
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

  const sortedRecords = useMemo(
    () => sortBenefitRecords(records, sortConfig),
    [records, sortConfig]
  );

  const hasCustomFilters = useMemo(
    () =>
      hasCustomBenefitRecordsFilters(draftFilters) ||
      hasCustomBenefitRecordsFilters(appliedFilters),
    [draftFilters, appliedFilters]
  );

  return {
    records: sortedRecords,
    total,
    page,
    pageSize,
    isLoading,
    error,
    draftFilters,
    hasCustomFilters,
    sortConfig,
    setBenefitTypeFilter,
    setStatusFilter,
    setConnectionQueryDraft,
    setClientIdDraft,
    applyFilters,
    resetFilters,
    refresh,
    setPage,
    toggleSort,
    setSort
  };
}
