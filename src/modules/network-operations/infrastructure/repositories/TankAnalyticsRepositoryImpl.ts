import { apiClient } from '@/shared/infrastructure/api/client/ApiClient';
import type { HttpClientInterface } from '@/shared/infrastructure/api/interfaces/HttpClientInterface';
import type { ApiResponse } from '@/shared/infrastructure/api/response/ApiResponse';
import type {
  TankAnalyticsFilter,
  TankConnectionDetail,
  TankMonthlySummary
} from '../../domain/models/TankAnalytics';
import type { TankAnalyticsRepository } from '../../domain/repositories/TankAnalyticsRepository';
import type {
  TankConnectionDetailApiDto,
  TankMonthlySummaryApiDto
} from '../dto/TankAnalyticsApiDto';
import { TankAnalyticsMapper } from '../mappers/TankAnalyticsMapper';

const TANK_ANALYTICS_ENDPOINTS = {
  MONTHLY_SUMMARY: '/tank-analytics-legacy/monthly-summary',
  CONNECTIONS_DETAIL: '/tank-analytics-legacy/connections-detail'
} as const;

export class TankAnalyticsRepositoryImpl implements TankAnalyticsRepository {
  private readonly client: HttpClientInterface;

  constructor(client: HttpClientInterface = apiClient) {
    this.client = client;
  }

  async getMonthlySummary(
    filter: TankAnalyticsFilter
  ): Promise<TankMonthlySummary[]> {
    const params: Record<string, number | string | boolean> = {
      year: filter.year,
      tankCode: filter.tankCode
    };

    if (filter.excludeDecember !== undefined) {
      params.excludeDecember = filter.excludeDecember;
    }

    const response = await this.client.get<
      ApiResponse<TankMonthlySummaryApiDto[]>
    >(TANK_ANALYTICS_ENDPOINTS.MONTHLY_SUMMARY, { params });

    const payload = Array.isArray(response.data?.data)
      ? response.data.data
      : [];

    return TankAnalyticsMapper.toMonthlySummaryList(payload);
  }

  async getConnectionsDetail(
    filter: TankAnalyticsFilter
  ): Promise<TankConnectionDetail[]> {
    const params: Record<string, number | string> = {
      year: filter.year,
      tankCode: filter.tankCode
    };

    const response = await this.client.get<
      ApiResponse<TankConnectionDetailApiDto[]>
    >(TANK_ANALYTICS_ENDPOINTS.CONNECTIONS_DETAIL, { params });

    const payload = Array.isArray(response.data?.data)
      ? response.data.data
      : [];

    return TankAnalyticsMapper.toConnectionDetailList(payload);
  }
}
