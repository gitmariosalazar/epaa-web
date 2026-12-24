import type { HttpClientInterface } from '@/shared/infrastructure/api/interfaces/HttpClientInterface';
import type {
  Connection,
  ConnectionAndPropertyResponse,
  ConnectionWithoutProperty,
  ConnectionWithProperty,
  Rate
} from '../../domain/models/Connection';
import type {
  ConnectionRepository,
  CreateConnectionRequest,
  UpdateConnectionRequest
} from '../../domain/repositories/ConnectionRepository';
import type {
  AdvanceDashboardStatsFilter,
  DashboardAdvanceResponse,
  DashboardUpdatedRecordsFilter,
  DashboardUpdatedRecordsResponse,
  LiveMapConnectionResponse
} from '../../domain/models/DashboardStats';
import type { ApiResponse } from '@/shared/infrastructure/api/response/ApiResponse';
import { apiClient } from '@/shared/infrastructure/api/client/ApiClient';
import type { ChangeMeterRequest } from '../../domain/models/MeterChange';
import type { UpdateConnectionBasicRequest } from '../../domain/models/UpdateConnectionBasic';

export class ConnectionRepositoryImpl implements ConnectionRepository {
  private readonly client: HttpClientInterface;
  constructor(client: HttpClientInterface = apiClient) {
    this.client = client;
  }

  async getAdvanceDashboardStats(
    filter?: AdvanceDashboardStatsFilter
  ): Promise<DashboardAdvanceResponse> {
    const params = {
      ...(filter?.date ? { date: filter.date } : {}),
      ...(filter?.startDate ? { startDate: filter.startDate } : {}),
      ...(filter?.endDate ? { endDate: filter.endDate } : {}),
      ...(filter?.sector !== undefined ? { sector: filter.sector } : {}),
      ...(filter?.zoneId !== undefined ? { zoneId: filter.zoneId } : {})
    };
    const response = await this.client.get<
      ApiResponse<DashboardAdvanceResponse>
    >('/connections/dashboard/advancement-stats', {
      params
    });
    return response.data.data;
  }

  async getDashboardUpdatedRecords(
    filter?: DashboardUpdatedRecordsFilter
  ): Promise<DashboardUpdatedRecordsResponse> {
    const params = {
      ...(filter?.date ? { date: filter.date } : {}),
      ...(filter?.startDate ? { startDate: filter.startDate } : {}),
      ...(filter?.endDate ? { endDate: filter.endDate } : {}),
      ...(filter?.entity ? { entity: filter.entity } : {}),
      ...(filter?.sector !== undefined ? { sector: filter.sector } : {}),
      ...(filter?.hasFacade ? { hasFacade: filter.hasFacade } : {}),
      ...(filter?.search?.trim() ? { search: filter.search.trim() } : {}),
      ...(filter?.limit !== undefined ? { limit: filter.limit } : {}),
      ...(filter?.offset !== undefined ? { offset: filter.offset } : {})
    };
    const response = await this.client.get<
      ApiResponse<DashboardUpdatedRecordsResponse>
    >('/connections/dashboard/updated-records', {
      params
    });
    return response.data.data;
  }

  async getLiveUpdateMapConnections(): Promise<LiveMapConnectionResponse[]> {
    const response = await this.client.get<
      ApiResponse<LiveMapConnectionResponse[]>
    >('/connections/live-update-map-connections');
    return response.data.data;
  }

  async getConnections(
    limit: number,
    offset: number,
    query?: string,
    hasIncidents?: 'yes' | 'no',
    status?: string,
    sewerage?: 'yes' | 'no',
    hasCoordinates?: 'yes' | 'no',
    searchField?: string
  ): Promise<Connection[]> {
    const response = await this.client.get<ApiResponse<Connection[]>>(
      `/connections/get-connections-paginated`,
      {
        params: {
          limit,
          offset,
          ...(query ? { query } : {}),
          ...(hasIncidents ? { hasIncidents } : {}),
          ...(status ? { status } : {}),
          ...(sewerage ? { sewerage } : {}),
          ...(hasCoordinates ? { hasCoordinates } : {}),
          ...(searchField ? { searchField } : {})
        }
      }
    );
    return response.data.data;
  }

  async createConnection(
    connection: CreateConnectionRequest
  ): Promise<Connection> {
    const response = await this.client.post<ApiResponse<Connection>>(
      '/connections/create-connection',
      connection
    );
    return response.data.data;
  }

  async updateConnection(
    id: string,
    connection: UpdateConnectionRequest
  ): Promise<Connection> {
    const response = await this.client.put<ApiResponse<Connection>>(
      `/connections/update-connection/${id}`,
      connection
    );
    return response.data.data;
  }

  async deleteConnection(id: string): Promise<void> {
    await this.client.delete<ApiResponse<void>>(
      `/connections/delete-connection/${id}`
    );
  }
  async getRates(): Promise<Rate[]> {
    const response = await this.client.get<ApiResponse<Rate[]>>(
      '/connection-gateway/get-all-rates'
    );
    return response.data.data;
  }

  async findConnectionWithPropertyByCadastralKey(
    cadastralKey: string
  ): Promise<ConnectionWithProperty | null> {
    const response = await this.client.get<ApiResponse<ConnectionWithProperty>>(
      `/connections/find-connection-with-property-by-cadastral-key/${cadastralKey}`
    );
    return response.data.data;
  }

  async findConnectionsBySector(
    sector: string,
    limit: number,
    offset: number
  ): Promise<Connection[]> {
    const response = await this.client.get<ApiResponse<Connection[]>>(
      `/connections/find-connections-by-sector/${sector}`,
      {
        params: {
          limit,
          offset
        }
      }
    );
    return response.data.data;
  }

  async findAllConnectionsByClientId(
    clientId: string,
    limit: number,
    offset: number
  ): Promise<Connection[]> {
    const response = await this.client.get<ApiResponse<Connection[]>>(
      `/connections/find-connections-by-client-id/${clientId}`,
      {
        params: {
          limit,
          offset
        }
      }
    );
    return response.data.data;
  }

  async findConnectionAndPropertyByCadastralKeyOrCardId(
    searchValue: string
  ): Promise<ConnectionAndPropertyResponse[]> {
    const response = await this.client.get<
      ApiResponse<ConnectionAndPropertyResponse[]>
    >(
      `/connections/find-connection-by-cadastral-key-or-card-id/${searchValue}`
    );
    return response.data.data;
  }

  async findAllConnectionsWithProperty(params: {
    limit: number;
    offset: number;
    query?: string;
  }): Promise<ConnectionWithoutProperty[]> {
    const response = await this.client.get<
      ApiResponse<ConnectionWithoutProperty[]>
    >('/connections/get-all-connections-with-property', {
      params: {
        limit: params.limit,
        offset: params.offset,
        ...(params.query ? { query: params.query } : {})
      }
    });
    return response.data.data;
  }

  async changeMeter(request: ChangeMeterRequest): Promise<void> {
    const formData = new FormData();
    formData.append('changeDetail', JSON.stringify(request.changeDetail));

    if (request.imageDescriptions) {
      formData.append(
        'imageDescriptions',
        JSON.stringify(request.imageDescriptions)
      );
    }

    if (request.images) {
      request.images.forEach((file) => {
        formData.append('images', file);
      });
    }

    await this.client.post<ApiResponse<void>>(
      `/connections/change-meter/${request.connectionId}`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      }
    );
  }

  async updateConnectionBasic(
    request: UpdateConnectionBasicRequest
  ): Promise<void> {
    const formData = new FormData();

    if (request.meterNumber && request.meterNumber.trim().length > 0) {
      formData.append('meterNumber', request.meterNumber.trim());
    }

    if (
      request.photosFacadeDescriptions &&
      request.photosFacadeDescriptions.length > 0
    ) {
      formData.append(
        'photosFacadeDescriptions',
        JSON.stringify(request.photosFacadeDescriptions)
      );
    }

    if (
      request.photosMeterDescriptions &&
      request.photosMeterDescriptions.length > 0
    ) {
      formData.append(
        'photosMeterDescriptions',
        JSON.stringify(request.photosMeterDescriptions)
      );
    }

    if (request.photosFacade && request.photosFacade.length > 0) {
      request.photosFacade.forEach((file) => {
        formData.append('photosFacade', file);
      });
    }

    if (request.photosMeter && request.photosMeter.length > 0) {
      request.photosMeter.forEach((file) => {
        formData.append('photosMeter', file);
      });
    }

    await this.client.put<ApiResponse<void>>(
      `/connections/update-connection-basic/${request.connectionId}`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      }
    );
  }
}
