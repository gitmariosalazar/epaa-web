import type {
  TankAnalyticsFilter,
  TankMonthlySummary
} from '../../domain/models/TankAnalytics';
import type { TankMonthlySummaryRepository } from '../../domain/repositories/TankAnalyticsRepository';
import { TankAnalyticsFilterValidator } from '../../domain/services/TankAnalyticsFilterValidator';

export class GetTankMonthlySummaryUseCase {
  private readonly tankMonthlySummaryRepository: TankMonthlySummaryRepository;

  constructor(tankMonthlySummaryRepository: TankMonthlySummaryRepository) {
    this.tankMonthlySummaryRepository = tankMonthlySummaryRepository;
  }

  async execute(filter: TankAnalyticsFilter): Promise<TankMonthlySummary[]> {
    const normalizedFilter = TankAnalyticsFilterValidator.normalize(filter);
    return this.tankMonthlySummaryRepository.getMonthlySummary(normalizedFilter);
  }
}
