/**
 * Domain models, query contracts, validation invariants, and pure policies
 * for Connection Reading Detail History.
 *
 * Clean Architecture: Domain layer — zero React, router, or HTTP dependencies.
 * SOLID:
 * - SRP: Encapsulates domain entities, query validation, KPI aggregation,
 *        filtering, and sorting strategies for a connection's reading history.
 * - OCP: Adding sort keys, presets, or filters extends pure policies without
 *        touching infrastructure or presentation orchestration.
 */

export const YEAR_MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

// ── Domain Entities ──────────────────────────────────────────────────────────

export interface ReadingLocation {
  lat: number;
  lng: number;
}

export interface ReadingUser {
  userId: string;
  username: string;
  fullName: string;
}

export interface ReadingUpdater extends ReadingUser {
  updatedAt: string | Date | null;
}

export interface ReadingPhoto {
  photoId: number;
  url: string;
  description: string | null;
  createdAt: string | Date | null;
}

export interface ReadingObservation {
  observationId: number;
  title: string;
  description: string | null;
  createdAt: string | Date | null;
}

export interface ReadingConceptDetail {
  code: string;
  name: string;
  order: number;
  amount: number;
  formula: string;
  conceptId: number;
  description: string;
  defaultValue: unknown;
  tariffVersion: string;
  calculationBase: number;
  calculationType: string;
  isCompanyService: boolean;
  percentageApplied: number | null;
}

export type ConceptDetailResponse = ReadingConceptDetail;

export interface ConnectionReadingDetail {
  readingId: number;
  connectionId: string;
  address: string | null;
  readingCode: string | null;
  cardId: string | null;
  clientName: string | null;
  meterNumber: string | null;
  readingYear: number;
  readingMonthName: string;
  readingMonth: string;
  readingDate: string | Date;
  readingTime: string | null;
  previousReading: number;
  currentReading: number;
  consumption: number;
  observation: string | null;
  readingValue: number;
  locationReading: ReadingLocation | null;
  createdBy: ReadingUser | null;
  updatedBy: ReadingUpdater[];
  photos: ReadingPhoto[];
  observations: ReadingObservation[];
  conceptDetails?: ConceptDetailResponse[] | null;
}

// ── Query & Validation Contracts ─────────────────────────────────────────────

export interface ConnectionReadingDetailHistoryQuery {
  cadastralKey: string;
  fromMonth: string;
  toMonth: string;
}

export type QueryValidationResult =
  | {
      isValid: true;
      error: null;
      normalized: ConnectionReadingDetailHistoryQuery;
    }
  | {
      isValid: false;
      error: string;
      normalized: ConnectionReadingDetailHistoryQuery;
    };

export function validateConnectionReadingDetailHistoryQuery(
  query: ConnectionReadingDetailHistoryQuery
): QueryValidationResult {
  const normalized: ConnectionReadingDetailHistoryQuery = {
    cadastralKey: query.cadastralKey?.trim() ?? '',
    fromMonth: query.fromMonth?.trim() ?? '',
    toMonth: query.toMonth?.trim() ?? ''
  };

  if (!normalized.cadastralKey) {
    return {
      isValid: false,
      error: 'Ingresa una clave catastral para consultar el historial.',
      normalized
    };
  }

  if (!YEAR_MONTH_PATTERN.test(normalized.fromMonth)) {
    return {
      isValid: false,
      error: 'El mes inicial debe tener formato válido (AAAA-MM).',
      normalized
    };
  }

  if (!YEAR_MONTH_PATTERN.test(normalized.toMonth)) {
    return {
      isValid: false,
      error: 'El mes final debe tener formato válido (AAAA-MM).',
      normalized
    };
  }

  if (normalized.fromMonth > normalized.toMonth) {
    return {
      isValid: false,
      error: `El mes inicial (${normalized.fromMonth}) no puede ser mayor al mes final (${normalized.toMonth}).`,
      normalized
    };
  }

  return { isValid: true, error: null, normalized };
}

export function formatYearMonth(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function buildDefaultMonthRange(monthsBack = 5): {
  fromMonth: string;
  toMonth: string;
} {
  const now = new Date();
  const to = new Date(now.getFullYear(), now.getMonth(), 1);
  const from = new Date(now.getFullYear(), now.getMonth() - monthsBack, 1);
  return {
    fromMonth: formatYearMonth(from),
    toMonth: formatYearMonth(to)
  };
}

export function buildCurrentYearMonthRange(): {
  fromMonth: string;
  toMonth: string;
} {
  const now = new Date();
  return {
    fromMonth: `${now.getFullYear()}-01`,
    toMonth: formatYearMonth(now)
  };
}

// ── Client Refinement Filters, Sorting & Summary Policies ────────────────────

export interface ConnectionReadingDetailLocalFilters {
  search: string;
  onlyWithPhotos: boolean;
  onlyWithObservations: boolean;
  onlyWithUpdates: boolean;
}

export const DEFAULT_LOCAL_FILTERS: Readonly<ConnectionReadingDetailLocalFilters> =
  {
    search: '',
    onlyWithPhotos: false,
    onlyWithObservations: false,
    onlyWithUpdates: false
  };

export type ConnectionReadingDetailSortKey =
  | 'readingMonth'
  | 'readingDate'
  | 'consumption'
  | 'readingValue'
  | 'observation'
  | 'photos'
  | 'updatedBy';

export interface ConnectionReadingDetailSortConfig {
  key: ConnectionReadingDetailSortKey | string;
  direction: 'asc' | 'desc';
}

export const DEFAULT_DETAIL_HISTORY_SORT: Readonly<ConnectionReadingDetailSortConfig> =
  {
    key: 'readingMonth',
    direction: 'desc'
  };

export interface ConnectionReadingDetailSummary {
  connectionId: string;
  clientName: string | null;
  cardId: string | null;
  meterNumber: string | null;
  address: string | null;
  totalReadings: number;
  totalConsumption: number;
  averageConsumption: number;
  totalValue: number;
  totalPhotos: number;
  totalObservations: number;
  totalUpdates: number;
  geolocatedCount: number;
}

export function computeConnectionReadingDetailSummary(
  records: readonly ConnectionReadingDetail[]
): ConnectionReadingDetailSummary | null {
  if (records.length === 0) return null;

  const latest = records[0];
  let totalConsumption = 0;
  let totalValue = 0;
  let totalPhotos = 0;
  let totalObservations = 0;
  let totalUpdates = 0;
  let geolocatedCount = 0;

  for (const r of records) {
    totalConsumption += Number(r.consumption || 0);
    totalValue += Number(r.readingValue || 0);
    totalPhotos += r.photos.length;
    totalObservations += r.observations.length;
    totalUpdates += r.updatedBy.length;
    if (r.locationReading) geolocatedCount += 1;
  }

  return {
    connectionId: latest.connectionId,
    clientName: latest.clientName,
    cardId: latest.cardId,
    meterNumber: latest.meterNumber,
    address: latest.address,
    totalReadings: records.length,
    totalConsumption,
    averageConsumption: totalConsumption / records.length,
    totalValue,
    totalPhotos,
    totalObservations,
    totalUpdates,
    geolocatedCount
  };
}

export function filterConnectionReadingDetails(
  records: readonly ConnectionReadingDetail[],
  filters: ConnectionReadingDetailLocalFilters
): ConnectionReadingDetail[] {
  const query = filters.search.trim().toLowerCase();

  return records.filter((item) => {
    if (filters.onlyWithPhotos && item.photos.length === 0) return false;
    if (filters.onlyWithObservations && item.observations.length === 0) {
      return false;
    }
    if (filters.onlyWithUpdates && item.updatedBy.length === 0) return false;

    if (query) {
      const haystack = [
        item.readingCode ?? '',
        item.readingMonth,
        item.readingMonthName,
        String(item.readingYear),
        item.observation ?? '',
        item.createdBy?.fullName ?? '',
        item.createdBy?.username ?? '',
        ...item.observations.map((o) => `${o.title} ${o.description ?? ''}`),
        ...item.updatedBy.map((u) => `${u.fullName} ${u.username}`),
        ...(item.conceptDetails ?? []).map((c) => `${c.name} ${c.code}`)
      ]
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

type DetailComparator = (
  a: ConnectionReadingDetail,
  b: ConnectionReadingDetail
) => number;

const SORT_STRATEGIES: Record<
  ConnectionReadingDetailSortKey,
  DetailComparator
> = {
  readingMonth: (a, b) => a.readingMonth.localeCompare(b.readingMonth),
  readingDate: (a, b) =>
    new Date(a.readingDate).getTime() - new Date(b.readingDate).getTime(),
  consumption: (a, b) => Number(a.consumption) - Number(b.consumption),
  readingValue: (a, b) => Number(a.readingValue) - Number(b.readingValue),
  observation: (a, b) =>
    (a.observation ?? '').localeCompare(b.observation ?? '', 'es', {
      sensitivity: 'base'
    }),
  photos: (a, b) => a.photos.length - b.photos.length,
  updatedBy: (a, b) => a.updatedBy.length - b.updatedBy.length
};

export function sortConnectionReadingDetails(
  records: readonly ConnectionReadingDetail[],
  sortConfig: ConnectionReadingDetailSortConfig | null
): ConnectionReadingDetail[] {
  const active = sortConfig ?? DEFAULT_DETAIL_HISTORY_SORT;
  const comparator =
    SORT_STRATEGIES[active.key as ConnectionReadingDetailSortKey] ??
    SORT_STRATEGIES.readingMonth;
  const factor = active.direction === 'asc' ? 1 : -1;

  return [...records].sort((a, b) => {
    const primary = comparator(a, b) * factor;
    if (primary !== 0) return primary;
    return b.readingMonth.localeCompare(a.readingMonth);
  });
}
