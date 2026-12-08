import type {
  TankAnalyticsFilter,
  TankConnectionDetail
} from '../../domain/models/TankAnalytics';
import type { TankConnectionsDetailRepository } from '../../domain/repositories/TankAnalyticsRepository';
import { TankAnalyticsFilterValidator } from '../../domain/services/TankAnalyticsFilterValidator';

export class GetTankConnectionsDetailUseCase {
  private readonly tankConnectionsDetailRepository: TankConnectionsDetailRepository;

  constructor(
    tankConnectionsDetailRepository: TankConnectionsDetailRepository
  ) {
    this.tankConnectionsDetailRepository = tankConnectionsDetailRepository;
  }

  async execute(filter: TankAnalyticsFilter): Promise<TankConnectionDetail[]> {
    const normalizedFilter = TankAnalyticsFilterValidator.normalize({
      year: filter.year,
      tankCode: filter.tankCode
    });
    return this.tankConnectionsDetailRepository.getConnectionsDetail(
      normalizedFilter
    );
  }
}
