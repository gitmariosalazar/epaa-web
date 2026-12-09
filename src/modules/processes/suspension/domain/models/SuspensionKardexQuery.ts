import type {
  ListSuspensionHistoryQueryDto,
  PaginatedSuspensionHistoryResponseDto,
  SuspensionType
} from '../dto/suspension-process.dto';

/**
 * Domain contracts for querying, filtering, and sorting the Suspension Kardex
 * (`acometidas.acometida_estado_historial`).
 *
 * Clean Architecture: Domain layer — zero React, router, or HTTP dependencies.
 * SOLID:
 * - ISP: `SuspensionKardexLister` exposes solely the listing capability needed
 *        by the Kardex view instead of the entire repository/context surface.
 */

export interface SuspensionKardexFilters {
  connectionId: string;
  clientId: string;
  suspensionType: SuspensionType | '';
}

export type SuspensionKardexSortKey =
  | 'connectionId'
  | 'clientName'
  | 'suspensionType'
  | 'newStateName'
  | 'effectiveDate'
  | 'origin';

export interface SuspensionKardexSortConfig {
  key: SuspensionKardexSortKey | string;
  direction: 'asc' | 'desc';
}

export interface SuspensionKardexLister {
  execute(
    query?: ListSuspensionHistoryQueryDto
  ): Promise<PaginatedSuspensionHistoryResponseDto>;
}
