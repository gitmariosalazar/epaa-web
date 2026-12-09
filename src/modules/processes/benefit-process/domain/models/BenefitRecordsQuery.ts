import type {
  BenefitRecordStatus,
  BenefitType,
  ListBenefitRecordsQueryDto,
  PaginatedBenefitRecordsResponseDto
} from '../dto/benefit-process.dto';

/**
 * Domain contracts for listing, filtering, and sorting official benefit records
 * (`public.acometida_beneficio`).
 *
 * Clean Architecture: Domain layer — zero React, router, or HTTP dependencies.
 * SOLID:
 * - ISP: `BenefitRecordsLister` exposes solely the listing capability required
 *        by the Padrón view instead of the entire repository/context surface.
 */

export interface BenefitRecordsFilters {
  benefitType: BenefitType | '';
  status: BenefitRecordStatus | '';
  connectionId: string;
  clientId: string;
}

export type BenefitRecordSortKey =
  | 'connectionId'
  | 'clientName'
  | 'benefitTypeCode'
  | 'resolutionNumber'
  | 'startDate'
  | 'status';

export interface BenefitRecordsSortConfig {
  key: BenefitRecordSortKey | string;
  direction: 'asc' | 'desc';
}

export interface BenefitRecordsLister {
  execute(
    query?: ListBenefitRecordsQueryDto
  ): Promise<PaginatedBenefitRecordsResponseDto>;
}
