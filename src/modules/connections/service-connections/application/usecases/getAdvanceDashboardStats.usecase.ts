import type {
  AdvanceDashboardStatsFilter,
  DashboardAdvanceResponse
} from '../../domain/models/DashboardStats';
import type { ConnectionRepository } from '../../domain/repositories/ConnectionRepository';
import {
  buildCleanDashboardFilter,
  validateDashboardDateFilter
} from '../../domain/utils/dashboardDateFilter.utils';

export class GetAdvanceDashboardStatsUseCase {
  private readonly repository: ConnectionRepository;

  constructor(repository: ConnectionRepository) {
    this.repository = repository;
  }

  async execute(
    filter?: AdvanceDashboardStatsFilter
  ): Promise<DashboardAdvanceResponse> {
    const cleanFilter = buildCleanDashboardFilter(filter);
    const validationError = validateDashboardDateFilter(cleanFilter);
    if (validationError) {
      throw new Error(validationError);
    }

    return await this.repository.getAdvanceDashboardStats(cleanFilter);
  }
}
