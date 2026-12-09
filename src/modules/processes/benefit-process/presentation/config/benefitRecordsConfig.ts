import React from 'react';
import type { Column } from '@/shared/presentation/components/Table/DataList';
import type {
  BenefitRecordResponseDto,
  BenefitRecordStatus,
  BenefitType
} from '../../domain/dto/benefit-process.dto';
import type {
  BenefitRecordsFilters,
  BenefitRecordsSortConfig
} from '../../domain/models/BenefitRecordsQuery';
import {
  BenefitRecordStatusBadge,
  BenefitTypeBadge
} from '../components/BenefitStatusBadge';
import { formatBenefitOnlyDate } from './benefitProcessConfig';

/**
 * Pure presentation configuration, sorting strategies, and DataList column
 * descriptors for the Padrón e Historial de Beneficios view.
 *
 * SOLID:
 * - SRP: Centralizes filter catalogs, formatting, sorting, and column metadata.
 * - OCP: Adding columns, filter options, or sort keys requires extending these
 *        declarative definitions without modifying page/list orchestration.
 */

export const BENEFIT_RECORDS_PAGE_SIZE = 20;

export const DEFAULT_BENEFIT_RECORDS_FILTERS: Readonly<BenefitRecordsFilters> =
  {
    benefitType: '',
    status: 'ACTIVO',
    connectionId: '',
    clientId: ''
  };

export const BENEFIT_RECORD_TYPE_OPTIONS: ReadonlyArray<{
  value: BenefitType | '';
  label: string;
}> = [
  { value: '', label: 'Todos los beneficios' },
  { value: 'TERCERA_EDAD', label: 'Tercera Edad' },
  { value: 'DISCAPACIDAD', label: 'Discapacidad' }
];

export const BENEFIT_RECORD_STATUS_OPTIONS: ReadonlyArray<{
  value: BenefitRecordStatus | '';
  label: string;
}> = [
  { value: '', label: 'Todos los estados' },
  { value: 'ACTIVO', label: 'ACTIVO' },
  { value: 'REVOCADO', label: 'REVOCADO' },
  { value: 'VENCIDO', label: 'VENCIDO' }
];

export function isBenefitRecordActive(
  record: Pick<BenefitRecordResponseDto, 'status'>
): boolean {
  return record.status.toUpperCase() === 'ACTIVO';
}

export function formatBenefitConadisSummary(
  record: Pick<
    BenefitRecordResponseDto,
    'benefitTypeCode' | 'conadisCard' | 'disabilityPercentage'
  >
): string {
  if (record.benefitTypeCode !== 'DISCAPACIDAD') {
    return 'N/A (65+)';
  }
  const card = record.conadisCard?.trim() || '—';
  const pct =
    record.disabilityPercentage !== null
      ? ` (${record.disabilityPercentage}%)`
      : '';
  return `${card}${pct}`;
}

export function getBenefitRecordResolutionLabel(
  record: Pick<
    BenefitRecordResponseDto,
    'resolutionNumber' | 'requestNumber' | 'requestId'
  >
): string {
  if (record.resolutionNumber?.trim()) return record.resolutionNumber.trim();
  if (record.requestNumber?.trim()) return record.requestNumber.trim();
  return record.requestId ? 'Ver solicitud' : 'Aplicación directa';
}

export function getBenefitRecordSortableValue(
  record: BenefitRecordResponseDto,
  key: string
): string {
  switch (key) {
    case 'connectionId':
      return record.connectionId ?? '';
    case 'clientName':
      return record.clientName || record.clientId || '';
    case 'benefitTypeCode':
      return record.benefitTypeCode ?? '';
    case 'resolutionNumber':
      return getBenefitRecordResolutionLabel(record);
    case 'startDate':
      return record.startDate ?? '';
    case 'status':
      return record.status ?? '';
    default:
      return '';
  }
}

export function sortBenefitRecords(
  records: readonly BenefitRecordResponseDto[],
  sortConfig: BenefitRecordsSortConfig | null
): BenefitRecordResponseDto[] {
  if (!sortConfig) return [...records];

  const directionFactor = sortConfig.direction === 'asc' ? 1 : -1;
  return [...records].sort(
    (a, b) =>
      getBenefitRecordSortableValue(a, String(sortConfig.key)).localeCompare(
        getBenefitRecordSortableValue(b, String(sortConfig.key)),
        'es',
        { numeric: true, sensitivity: 'base' }
      ) * directionFactor
  );
}

export function hasCustomBenefitRecordsFilters(
  filters: BenefitRecordsFilters
): boolean {
  return (
    filters.benefitType !== DEFAULT_BENEFIT_RECORDS_FILTERS.benefitType ||
    filters.status !== DEFAULT_BENEFIT_RECORDS_FILTERS.status ||
    filters.connectionId.trim().length > 0 ||
    filters.clientId.trim().length > 0
  );
}

export function createBenefitRecordColumns(): Column<BenefitRecordResponseDto>[] {
  return [
    {
      id: 'connectionId',
      header: 'Acometida',
      accessor: 'connectionId',
      sortable: true,
      sortKey: 'connectionId',
      filterValueGetter: (item) => item.connectionId ?? ''
    },
    {
      id: 'beneficiary',
      header: 'Beneficiario',
      accessor: (item) => item.clientName || item.clientId,
      sortable: true,
      sortKey: 'clientName',
      filterValueGetter: (item) =>
        `${item.clientName ?? ''} ${item.clientId}`.trim()
    },
    {
      id: 'benefitTypeCode',
      header: 'Beneficio',
      accessor: (item) =>
        React.createElement(BenefitTypeBadge, { type: item.benefitTypeCode }),
      sortable: true,
      sortKey: 'benefitTypeCode',
      filterValueGetter: (item) => item.benefitTypeCode
    },
    {
      id: 'resolutionNumber',
      header: 'Resolución / Trámite',
      accessor: (item) => getBenefitRecordResolutionLabel(item),
      sortable: true,
      sortKey: 'resolutionNumber',
      filterValueGetter: (item) =>
        `${item.resolutionNumber ?? ''} ${item.requestNumber ?? ''}`.trim()
    },
    {
      id: 'conadis',
      header: 'CONADIS / Grado',
      accessor: (item) => formatBenefitConadisSummary(item),
      filterValueGetter: (item) => formatBenefitConadisSummary(item)
    },
    {
      id: 'startDate',
      header: 'Vigencia',
      accessor: (item) => formatBenefitOnlyDate(item.startDate),
      sortable: true,
      sortKey: 'startDate',
      filterValueGetter: (item) =>
        [
          formatBenefitOnlyDate(item.startDate),
          item.expirationDate ? formatBenefitOnlyDate(item.expirationDate) : '',
          item.endDate ? formatBenefitOnlyDate(item.endDate) : ''
        ]
          .filter(Boolean)
          .join(' ')
    },
    {
      id: 'status',
      header: 'Estado',
      accessor: (item) =>
        React.createElement(BenefitRecordStatusBadge, { status: item.status }),
      sortable: true,
      sortKey: 'status',
      filterValueGetter: (item) => item.status
    }
  ];
}
