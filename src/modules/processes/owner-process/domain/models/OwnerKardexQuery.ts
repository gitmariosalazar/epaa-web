import type {
  CurrentOwnerResponseDto,
  OwnerHistoryEntryResponseDto,
  PaginatedOwnerHistoryResponseDto
} from '../dto/owner-process.dto';

/**
 * Domain contracts and segregated ports for the Owner Kardex view
 * (`public.propietario_acometida`).
 *
 * Clean Architecture: Domain layer — zero React, router, or HTTP dependencies.
 * SOLID:
 * - ISP: Minimal read ports exposing only the operations needed by the Kardex.
 */

export type OwnerKardexSearchMode = 'connection' | 'client';

export type OwnerKardexSortKey =
  | 'connectionId'
  | 'currentClientName'
  | 'startDate'
  | 'validityStatus'
  | 'procedureNumber';

export interface OwnerKardexSortConfig {
  key: OwnerKardexSortKey | string;
  direction: 'asc' | 'desc';
}

export interface OwnerCurrentOwnerReader {
  execute(connectionId: string): Promise<CurrentOwnerResponseDto>;
}

export interface OwnerConnectionHistoryReader {
  execute(connectionId: string): Promise<OwnerHistoryEntryResponseDto[]>;
}

export interface OwnerClientHistoryReader {
  execute(
    clientId: string,
    limit?: number,
    offset?: number
  ): Promise<PaginatedOwnerHistoryResponseDto>;
}

export interface OwnerKardexReaders {
  getCurrentOwner: OwnerCurrentOwnerReader;
  getHistoryByConnection: OwnerConnectionHistoryReader;
  getHistoryByClient: OwnerClientHistoryReader;
}
