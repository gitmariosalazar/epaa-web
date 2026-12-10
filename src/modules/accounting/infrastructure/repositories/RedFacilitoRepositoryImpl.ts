import type { HttpClientInterface } from '@/shared/infrastructure/api/interfaces/HttpClientInterface';
import { apiClient } from '@/shared/infrastructure/api/client/ApiClient';
import type { ApiResponse } from '@/shared/infrastructure/api/response/ApiResponse';
import type { RedFacilitoRepository } from '../../domain/repositories/RedFacilitoRepository';
import type {
  FacilitoDailyCollectionDetail,
  FacilitoDailyGroupedReport
} from '../../domain/models/RedFacilito';

export class RedFacilitoRepositoryImpl implements RedFacilitoRepository {
  private readonly client: HttpClientInterface;

  constructor(client: HttpClientInterface = apiClient) {
    this.client = client;
  }

  async getGroupedReportByDate(
    date: string
  ): Promise<FacilitoDailyGroupedReport[]> {
    const encodedDate = encodeURIComponent(date);
    const response = await this.client.get<
      ApiResponse<FacilitoDailyGroupedReport[]>
    >(`/accounting/get-facilito-grouped-report-by-date/${encodedDate}`);
    return response.data.data;
  }

  async getDailyCollectionDetailByDate(
    date: string
  ): Promise<FacilitoDailyCollectionDetail[]> {
    const encodedDate = encodeURIComponent(date);
    const response = await this.client.get<
      ApiResponse<FacilitoDailyCollectionDetail[]>
    >(`/accounting/get-facilito-daily-collection-detail-by-date/${encodedDate}`);
    return response.data.data;
  }
}
