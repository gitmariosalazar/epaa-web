import type {
  TankAnalyticsFilter,
  TankConnectionDetail,
  TankMonthlySummary
} from '../models/TankAnalytics';

export interface TankMonthlySummaryRepository {
  getMonthlySummary(filter: TankAnalyticsFilter): Promise<TankMonthlySummary[]>;
}

export interface TankConnectionsDetailRepository {
  getConnectionsDetail(
    filter: TankAnalyticsFilter
  ): Promise<TankConnectionDetail[]>;
}

export interface TankAnalyticsRepository
  extends TankMonthlySummaryRepository,
    TankConnectionsDetailRepository {}
