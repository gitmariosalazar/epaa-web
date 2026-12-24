import type {
  DashboardUpdatedRecordsFilter,
  DashboardUpdatedRecordsResponse
} from '../../domain/models/DashboardStats';
import type { ConnectionRepository } from '../../domain/repositories/ConnectionRepository';
import { validateDashboardDateFilter } from '../../domain/utils/dashboardDateFilter.utils';

export class GetDashboardUpdatedRecordsUseCase {
  private readonly repository: ConnectionRepository;

  constructor(repository: ConnectionRepository) {
    this.repository = repository;
  }

  async execute(
    filter?: DashboardUpdatedRecordsFilter
  ): Promise<DashboardUpdatedRecordsResponse> {
    const validationError = validateDashboardDateFilter({
      date: filter?.date,
      startDate: filter?.startDate,
      endDate: filter?.endDate
    });
    if (validationError) {
      throw new Error(validationError);
    }

    return await this.repository.getDashboardUpdatedRecords(filter);
  }
}
