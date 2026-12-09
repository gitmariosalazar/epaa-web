import type { Column } from '@/shared/presentation/components/Table/DataList';
import type { OwnerHistoryEntryResponseDto } from '../../domain/dto/owner-process.dto';
import type { OwnerDocumentPreviewRequest } from '../../domain/models/OwnerDocumentPreview';
import type { OwnerKardexSortConfig } from '../../domain/models/OwnerKardexQuery';
import { formatOwnerDate } from './ownerProcessConfig';

/**
 * Pure presentation configuration, sorting strategies, mappers, and DataList
 * column descriptors for `OwnerKardexPage`.
 *
 * SOLID:
 * - SRP: Centralizes Kardex formatting, sorting, preview request mapping, and
 *        table column metadata.
 * - OCP: Extending columns or sort keys requires no changes to page logic.
 */

export const OWNER_KARDEX_PAGE_SIZE = 20;

export function buildOwnerKardexPreviewRequest(
  entry: OwnerHistoryEntryResponseDto
): OwnerDocumentPreviewRequest | null {
  const documentId = entry.documentId?.trim();
  if (!documentId) return null;

  const descriptionParts = [
    `Acometida ${entry.connectionId}`,
    `Titular: ${entry.currentClientName}`,
    entry.procedureNumber ? `Trámite ${entry.procedureNumber}` : null
  ].filter((part): part is string => Boolean(part));

  return {
    documentId,
    fallbackFileName:
      entry.documentOriginalName ?? `respaldo-${entry.connectionId}.pdf`,
    title: entry.documentOriginalName || 'Respaldo digital de titularidad',
    description: descriptionParts.join(' · ')
  };
}

export function getOwnerKardexSortableValue(
  entry: OwnerHistoryEntryResponseDto,
  key: string
): string {
  switch (key) {
    case 'connectionId':
      return entry.connectionId ?? '';
    case 'currentClientName':
      return entry.currentClientName || entry.currentClientId || '';
    case 'startDate':
      return entry.startDate ?? '';
    case 'validityStatus':
      return entry.validityStatus ?? '';
    case 'procedureNumber':
      return entry.procedureNumber ?? '';
    default:
      return '';
  }
}

export function sortOwnerKardexEntries(
  entries: readonly OwnerHistoryEntryResponseDto[],
  sortConfig: OwnerKardexSortConfig | null
): OwnerHistoryEntryResponseDto[] {
  if (!sortConfig) return [...entries];

  const directionFactor = sortConfig.direction === 'asc' ? 1 : -1;
  return [...entries].sort(
    (a, b) =>
      getOwnerKardexSortableValue(a, String(sortConfig.key)).localeCompare(
        getOwnerKardexSortableValue(b, String(sortConfig.key)),
        'es',
        { numeric: true, sensitivity: 'base' }
      ) * directionFactor
  );
}

export function createOwnerKardexColumns(): Column<OwnerHistoryEntryResponseDto>[] {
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
      id: 'owners',
      header: 'Transferencia / Titular',
      accessor: (item) => item.currentClientName || item.currentClientId,
      sortable: true,
      sortKey: 'currentClientName',
      filterValueGetter: (item) =>
        `${item.previousClientName ?? ''} ${item.previousClientId ?? ''} ${item.currentClientName} ${item.currentClientId}`.trim()
    },
    {
      id: 'startDate',
      header: 'Vigencia',
      accessor: (item) => formatOwnerDate(item.startDate),
      sortable: true,
      sortKey: 'startDate',
      filterValueGetter: (item) =>
        `${formatOwnerDate(item.startDate)} ${item.endDate ? formatOwnerDate(item.endDate) : 'Vigente'}`
    },
    {
      id: 'meter',
      header: 'Medidor / Lectura',
      accessor: (item) =>
        item.meterNumber
          ? `${item.meterNumber}${item.cutoffReading !== null ? ` (${item.cutoffReading} m³)` : ''}`
          : item.cutoffReading !== null
            ? `${item.cutoffReading} m³`
            : '—',
      filterValueGetter: (item) =>
        `${item.meterNumber ?? ''} ${item.cutoffReading ?? ''}`.trim()
    },
    {
      id: 'notes',
      header: 'Respaldo / Observación',
      accessor: (item) =>
        item.supportDocument || item.observation || item.procedureNumber || '—',
      filterValueGetter: (item) =>
        `${item.supportDocument ?? ''} ${item.observation ?? ''} ${item.procedureNumber ?? ''}`.trim()
    },
    {
      id: 'validityStatus',
      header: 'Estado',
      accessor: 'validityStatus',
      sortable: true,
      sortKey: 'validityStatus',
      filterValueGetter: (item) => item.validityStatus
    }
  ];
}
