import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  OwnerChangeRequestResponseDto,
  OwnerChangeStatus,
} from '../../domain/dto/owner-process.dto';
import { useOwnerProcessContext } from '../context/OwnerProcessContext';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';

export interface OwnerProcessListFilters {
  status: OwnerChangeStatus | '';
  connectionId: string;
  clientId: string;
  search: string;
}

export const DEFAULT_OWNER_LIST_FILTERS: OwnerProcessListFilters = {
  status: '',
  connectionId: '',
  clientId: '',
  search: '',
};

export interface OwnerProcessListKpis {
  total: number;
  inReview: number;
  rejected: number;
  approvedOrPayment: number;
  completed: number;
}

/**
 * ViewModel SRP para la lista operativa de solicitudes de Cambio de Propietario.
 */
export function useOwnerProcessListViewModel(
  initialStatus: OwnerChangeStatus | '' = '',
) {
  const { listRequestsUseCase } = useOwnerProcessContext();

  const [items, setItems] = useState<OwnerChangeRequestResponseDto[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<OwnerProcessListFilters>({
    ...DEFAULT_OWNER_LIST_FILTERS,
    status: initialStatus,
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  const loadRequests = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const offset = (page - 1) * pageSize;
      const result = await listRequestsUseCase.execute({
        status: filters.status || undefined,
        connectionId: filters.connectionId.trim() || undefined,
        clientId: filters.clientId.trim() || undefined,
        limit: pageSize,
        offset,
      });
      setItems(result.items);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(
        extractOwnerProcessErrorMessage(
          err,
          'No se pudieron cargar las solicitudes de cambio de propietario.',
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [
    listRequestsUseCase,
    filters.status,
    filters.connectionId,
    filters.clientId,
    page,
    pageSize,
  ]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const updateFilters = useCallback(
    (patch: Partial<OwnerProcessListFilters>) => {
      setFilters((prev) => ({ ...prev, ...patch }));
      setPage(1);
    },
    [],
  );

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_OWNER_LIST_FILTERS);
    setPage(1);
  }, []);

  const filteredItems = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.requestNumber.toLowerCase().includes(q) ||
        (item.connectionId ?? '').toLowerCase().includes(q) ||
        item.newClientId.toLowerCase().includes(q) ||
        (item.newClientName ?? '').toLowerCase().includes(q) ||
        (item.previousClientId ?? '').toLowerCase().includes(q) ||
        (item.previousClientName ?? '').toLowerCase().includes(q) ||
        item.address.toLowerCase().includes(q),
    );
  }, [items, filters.search]);

  const kpis = useMemo<OwnerProcessListKpis>(() => {
    let inReview = 0;
    let rejected = 0;
    let approvedOrPayment = 0;
    let completed = 0;
    for (const item of items) {
      if (item.status === 'DOCS_SUBMITTED' || item.status === 'DRAFT') {
        inReview += 1;
      } else if (item.status === 'DOCS_REJECTED') {
        rejected += 1;
      } else if (
        item.status === 'DOCS_APPROVED' ||
        item.status === 'PAGO_PENDIENTE' ||
        item.status === 'PAGO_CONFIRMADO'
      ) {
        approvedOrPayment += 1;
      } else if (item.status === 'SUMINISTRO_ACTIVO') {
        completed += 1;
      }
    }
    return { total, inReview, rejected, approvedOrPayment, completed };
  }, [items, total]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return {
    items: filteredItems,
    total,
    totalPages,
    page,
    pageSize,
    setPage,
    setPageSize: (size: number) => {
      setPageSize(size);
      setPage(1);
    },
    filters,
    updateFilters,
    resetFilters,
    kpis,
    isLoading,
    error,
    refresh: loadRequests,
  };
}
