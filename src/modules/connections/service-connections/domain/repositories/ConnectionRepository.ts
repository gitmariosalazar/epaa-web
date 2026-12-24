import type {
  Connection,
  ConnectionAndPropertyResponse,
  ConnectionWithoutProperty,
  ConnectionWithProperty,
  Rate
} from '../models/Connection';
import type {
  AdvanceDashboardStatsFilter,
  DashboardAdvanceResponse,
  DashboardUpdatedRecordsFilter,
  DashboardUpdatedRecordsResponse,
  LiveMapConnectionResponse
} from '../models/DashboardStats';
import type { ChangeMeterRequest } from '../models/MeterChange';
import type { UpdateConnectionBasicRequest } from '../models/UpdateConnectionBasic';

export interface ConnectionRepository {
  getAdvanceDashboardStats(
    filter?: AdvanceDashboardStatsFilter
  ): Promise<DashboardAdvanceResponse>;
  getDashboardUpdatedRecords(
    filter?: DashboardUpdatedRecordsFilter
  ): Promise<DashboardUpdatedRecordsResponse>;

  getLiveUpdateMapConnections(): Promise<LiveMapConnectionResponse[]>;
  getConnections(
    limit: number,
    offset: number,
    query?: string,
    hasIncidents?: 'yes' | 'no',
    status?: string,
    sewerage?: 'yes' | 'no',
    hasCoordinates?: 'yes' | 'no',
    searchField?: string
  ): Promise<Connection[]>;
  createConnection(connection: CreateConnectionRequest): Promise<Connection>;
  updateConnection(
    id: string,
    connection: UpdateConnectionRequest
  ): Promise<Connection>;
  deleteConnection(id: string): Promise<void>;
  getRates(): Promise<Rate[]>;
  findConnectionWithPropertyByCadastralKey(
    cadastralKey: string
  ): Promise<ConnectionWithProperty | null>;
  findConnectionsBySector(
    sector: string,
    limit: number,
    offset: number
  ): Promise<Connection[]>;
  findAllConnectionsByClientId(
    clientId: string,
    limit: number,
    offset: number
  ): Promise<Connection[]>;
  findConnectionAndPropertyByCadastralKeyOrCardId(
    searchValue: string
  ): Promise<ConnectionAndPropertyResponse[]>;
  findAllConnectionsWithProperty(params: {
    limit: number;
    offset: number;
    query?: string;
  }): Promise<ConnectionWithoutProperty[]>;
  changeMeter(request: ChangeMeterRequest): Promise<void>;
  updateConnectionBasic(request: UpdateConnectionBasicRequest): Promise<void>;
}

export interface CreateConnectionRequest {
  connectionId: string;
  clientId: string;
  connectionRateId: number;
  connectionRateName: string;
  connectionMeterNumber: string;
  connectionContractNumber: string;
  connectionSewerage: boolean;
  connectionStatus: boolean;
  connectionAddress: string;
  connectionInstallationDate: Date;
  connectionPeopleNumber: number;
  connectionZone: number;
  longitude: number;
  latitude: number;
  connectionReference: string;
  ConnectionMetaData: { [key: string]: any };
  connectionAltitude: number;
  connectionPrecision: number;
  connectionGeolocationDate: Date;
  connectionGeometricZone: string;
  propertyCadastralKey: string;
  zoneId: number;
}

export interface UpdateConnectionRequest {
  connectionId: string;
  clientId: string;
  connectionRateId: number;
  connectionRateName: string;
  connectionMeterNumber: string;
  connectionContractNumber: string;
  connectionSewerage: boolean;
  connectionStatus: boolean;
  connectionAddress: string;
  connectionInstallationDate: Date;
  connectionPeopleNumber: number;
  connectionZone: number;
  longitude: number;
  latitude: number;
  connectionReference: string;
  ConnectionMetaData: { [key: string]: any };
  connectionAltitude: number;
  connectionPrecision: number;
  connectionGeolocationDate: Date;
  connectionGeometricZone: {
    type: 'Polygon';
    coordinates: number[][][];
  };
  propertyCadastralKey: string;
  zoneId: number;
}
