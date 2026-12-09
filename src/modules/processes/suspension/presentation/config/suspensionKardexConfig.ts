import React from 'react';
import type { Column } from '@/shared/presentation/components/Table/DataList';
import type {
  SuspensionHistoryEntryResponseDto,
  SuspensionType
} from '../../domain/dto/suspension-process.dto';
import type {
  SuspensionKardexFilters,
  SuspensionKardexSortConfig
} from '../../domain/models/SuspensionKardexQuery';
import { SuspensionTypeBadge } from '../components/SuspensionStatusBadge';
import { formatSuspensionDate } from './suspensionProcessConfig';

/**
 * Pure presentation configuration, sorting strategies, and DataList column
 * descriptors for `SuspensionKardexPage`.
 *
 * SOLID:
 * - SRP: Centralizes filter catalogs, formatting, sorting, and column metadata.
 * - OCP: Extending columns or filter options requires no changes to page logic.
 */

export const SUSPENSION_KARDEX_PAGE_SIZE = 20;

export const DEFAULT_SUSPENSION_KARDEX_FILTERS: Readonly<SuspensionKardexFilters> =
  {
    connectionId: '',
    clientId: '',
    suspensionType: ''
  };

export const SUSPENSION_KARDEX_TYPE_OPTIONS: ReadonlyArray<{
  value: SuspensionType | '';
  label: string;
}> = [
  { value: '', label: 'Todas las modalidades' },
  { value: 'TEMPORAL', label: 'Temporales (SUSPENDIDA_VOLUNTARIA)' },
  { value: 'DEFINITIVA', label: 'Definitivas (RETIRADA / CLAUSURADA)' }
];

export function formatSuspensionStateTransition(
  entry: Pick<
    SuspensionHistoryEntryResponseDto,
    'previousStateName' | 'newStateName'
  >
): string {
  if (entry.previousStateName) {
    return `${entry.previousStateName} → ${entry.newStateName}`;
  }
  return entry.newStateName;
}

export function getSuspensionKardexSortableValue(
  entry: SuspensionHistoryEntryResponseDto,
  key: string
): string {
  switch (key) {
    case 'connectionId':
      return entry.connectionId ?? '';
    case 'clientName':
      return entry.clientName || entry.clientId || '';
    case 'suspensionType':
      return entry.suspensionType ?? '';
    case 'newStateName':
      return entry.newStateName ?? '';
    case 'effectiveDate':
      return entry.effectiveDate ?? '';
    case 'origin':
      return entry.origin ?? '';
    default:
      return '';
  }
}

export function sortSuspensionKardexEntries(
  entries: readonly SuspensionHistoryEntryResponseDto[],
  sortConfig: SuspensionKardexSortConfig | null
): SuspensionHistoryEntryResponseDto[] {
  if (!sortConfig) return [...entries];

  const directionFactor = sortConfig.direction === 'asc' ? 1 : -1;
  return [...entries].sort(
    (a, b) =>
      getSuspensionKardexSortableValue(a, String(sortConfig.key)).localeCompare(
        getSuspensionKardexSortableValue(b, String(sortConfig.key)),
        'es',
        { numeric: true, sensitivity: 'base' }
      ) * directionFactor
  );
}

export function hasCustomSuspensionKardexFilters(
  filters: SuspensionKardexFilters
): boolean {
  return (
    filters.suspensionType !== DEFAULT_SUSPENSION_KARDEX_FILTERS.suspensionType ||
    filters.connectionId.trim().length > 0 ||
    filters.clientId.trim().length > 0
  );
}

export function createSuspensionKardexColumns(): Column<SuspensionHistoryEntryResponseDto>[] {
  return [
    {
      id: 'connectionId',
      header: 'Acometida',
      accessor: 'connectionId',
      sortable: true,
      sortKey: 'connectionId',
      filterValueGetter: (item) =>
        `${item.connectionId} ${item.procedureNumber ?? ''}`.trim()
    },
    {
      id: 'clientName',
      header: 'Titular',
      accessor: (item) => item.clientName || item.clientId,
      sortable: true,
      sortKey: 'clientName',
      filterValueGetter: (item) =>
        `${item.clientName ?? ''} ${item.clientId}`.trim()
    },
    {
      id: 'suspensionType',
      header: 'Modalidad / Transición',
      accessor: (item) =>
        React.createElement(SuspensionTypeBadge, { type: item.suspensionType }),
      sortable: true,
      sortKey: 'suspensionType',
      filterValueGetter: (item) =>
        `${item.suspensionType} ${formatSuspensionStateTransition(item)}`
    },
    {
      id: 'reason',
      header: 'Motivo / Observaciones',
      accessor: (item) => item.reason,
      filterValueGetter: (item) =>
        `${item.reason} ${item.observations ?? ''}`.trim()
    },
    {
      id: 'effectiveDate',
      header: 'Fecha / Origen',
      accessor: (item) => formatSuspensionDate(item.effectiveDate),
      sortable: true,
      sortKey: 'effectiveDate',
      filterValueGetter: (item) =>
        `${formatSuspensionDate(item.effectiveDate)} ${item.operatorUsername ?? ''} ${item.origin}`.trim()
    },
    {
      id: 'document',
      header: 'Respaldo Digital',
      accessor: (item) => item.documentName || (item.documentId ? 'Disponible' : 'Sin respaldo'),
      filterValueGetter: (item) => item.documentName ?? ''
    }
  ];
}
