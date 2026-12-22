import { useState, useMemo, useCallback, useEffect } from 'react';
import type { Connection, Rate } from '../../domain/models/Connection';
import type { UpdateConnectionBasicRequest } from '../../domain/models/UpdateConnectionBasic';
import { ACTIVE_STATES } from '../../domain/models/ConnectionState';

import { useConnectionsContext } from '../context/ConnectionContext';
import type {
  UpdateCustomerRequest,
  CreateCustomerRequest
} from '@/modules/customers/domain/repositories/CustomerRepository';
import type {
  UpdateCompanyRequest,
  CreateCompanyRequest
} from '@/modules/customers/domain/repositories/CompanyRepository';
import type { Customer } from '@/modules/customers/domain/models/Customer';
import type { Company } from '@/modules/customers/domain/models/Company';
import { decodeEWKBPoint, type Coordinate } from '@/shared/utils/geoUtils';
import type { Property } from '@/modules/properties/domain/models/Property';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';

// ── Coordinate extraction helper ──────────────────────────────────────────────
function extractCoordinates(
  latCandidate: unknown,
  lngCandidate: unknown,
  coordsCandidate: unknown,
  properties?: Property[]
): { lat: number; lng: number } | null {
  const numLat = Number(latCandidate);
  const numLng = Number(lngCandidate);
  if (!isNaN(numLat) && !isNaN(numLng) && !(numLat === 0 && numLng === 0)) {
    return { lat: numLat, lng: numLng };
  }

  if (coordsCandidate) {
    const decoded = decodeEWKBPoint(coordsCandidate);
    if (decoded) return decoded;
    if (typeof coordsCandidate === 'string' && coordsCandidate.includes(',')) {
      const parts = coordsCandidate.split(',').map((p) => Number(p.trim()));
      if (
        !isNaN(parts[0]) &&
        !isNaN(parts[1]) &&
        !(parts[0] === 0 && parts[1] === 0)
      ) {
        return { lat: parts[0], lng: parts[1] };
      }
    }
  }

  if (properties && properties.length > 0) {
    for (const prop of properties) {
      if (prop.propertyCoordinates) {
        const decoded = decodeEWKBPoint(prop.propertyCoordinates);
        if (decoded) return decoded;
        if (
          typeof prop.propertyCoordinates === 'string' &&
          prop.propertyCoordinates.includes(',')
        ) {
          const parts = prop.propertyCoordinates
            .split(',')
            .map((p) => Number(p.trim()));
          if (
            !isNaN(parts[0]) &&
            !isNaN(parts[1]) &&
            !(parts[0] === 0 && parts[1] === 0)
          ) {
            return { lat: parts[0], lng: parts[1] };
          }
        }
      }
    }
  }

  return null;
}

// -- Derived Client Types --
export type ClientData = Customer | Company;
export type ClientMutationRequest =
  | CreateCustomerRequest
  | UpdateCustomerRequest
  | CreateCompanyRequest
  | UpdateCompanyRequest;

// ── Tab type (Open/Closed: add tabs here without touching logic) ─────────────
export type ConnectionTab = 'all' | 'sector' | 'client' | 'cadastral';

export type SortDirection = 'asc' | 'desc';

export interface SortConfig {
  key: string;
  direction: SortDirection;
}

// ── Constants ─────────────────────────────────────────────────────────────────
const LIMIT_SIZE = 100;

// ── Generic helpers ───────────────────────────────────────────────────────────
function applySortConfig<T>(data: T[], sortConfig: SortConfig | null): T[] {
  if (!sortConfig) return data;
  const key = sortConfig.key as keyof T;
  return [...data].sort((a: T, b: T) => {
    let aVal: any = a[key];
    let bVal: any = b[key];
    // Si ambos son numéricos (o strings que representan números), comparar como número
    if (!isNaN(Number(aVal)) && !isNaN(Number(bVal))) {
      aVal = Number(aVal);
      bVal = Number(bVal);
    }
    if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });
}

function applyLocalFilters(
  data: Connection[],
  searchQuery: string,
  searchField: string,
  selectedStatus: string,
  selectedSewerage: string,
  selectedIncidents: string,
  selectedCoordinates: string,
  sortConfig: SortConfig | null
): Connection[] {
  let result = data;

  if (searchQuery) {
    const q = searchQuery.toLowerCase().trim();

    if (searchField === 'all') {
      result = result.filter((item) => {
        return (
          (item.connectionId ?? '').toLowerCase().includes(q) ||
          (item.connectionMeterNumber ?? '').toLowerCase().includes(q) ||
          (item.connectionCadastralKey ?? '').toLowerCase().includes(q) ||
          (item.connectionAddress ?? '').toLowerCase().includes(q) ||
          (item.connectionContractNumber ?? '').toLowerCase().includes(q) ||
          (item.clientId ?? '').toLowerCase().includes(q) ||
          (item.connectionRateName ?? '').toLowerCase().includes(q) ||
          (item.connectionReference ?? '').toLowerCase().includes(q) ||
          (item.connectionSector?.toString() ?? '').toLowerCase().includes(q) ||
          (item.connectionAccount?.toString() ?? '').toLowerCase().includes(q)
        );
      });
    } else {
      result = result.filter((item) => {
        const key = searchField as keyof Connection;
        const value = item[key]?.toString().toLowerCase().trim() ?? '';
        return value.includes(q);
      });
    }
  }

  // Filtro de Estatus
  if (selectedStatus !== '') {
    if (selectedStatus === 'active') {
      // "Activo" → solo conexiones cuyo estado sea ACTIVA
      result = result.filter((item) =>
        ACTIVE_STATES.has(item.connectionStatus)
      );
    } else {
      // "Inactivo" → todo lo que NO sea ACTIVA
      result = result.filter(
        (item) => !ACTIVE_STATES.has(item.connectionStatus)
      );
    }
  }

  // Filtro de Alcantarillado
  if (selectedSewerage !== '') {
    const sewerageFilter = selectedSewerage === 'yes';
    result = result.filter(
      (item) => item.connectionSewerage === sewerageFilter
    );
  }

  // Filtro de Incidentes
  // NOTA: PostgreSQL COUNT retorna bigint → el driver lo serializa como string.
  // Usamos Number() para evitar que "0" === 0 sea false (strict equality).
  if (selectedIncidents === 'with') {
    result = result.filter((item) => Number(item.incidents ?? 0) > 0);
  } else if (selectedIncidents === 'without') {
    result = result.filter((item) => Number(item.incidents ?? 0) === 0);
  }

  // Filtro de Coordenadas
  if (selectedCoordinates !== '') {
    const hasCoordsFilter = selectedCoordinates === 'yes';
    result = result.filter((item) => {
      // Tiene coordenadas si el string de coordinates no está vacío o nulo
      const hasCoords =
        (item.connectionCoordinates && item.connectionCoordinates !== '') ||
        (item.latitude !== undefined && item.longitude !== undefined);

      return hasCoordsFilter ? !!hasCoords : !hasCoords;
    });
  }

  return applySortConfig(result, sortConfig);
}

// ── ViewModel Hook ────────────────────────────────────────────────────────────
export const useConnectionsViewModel = () => {
  const {
    getConnectionsUseCase,
    findConnectionsBySectorUseCase,
    findAllConnectionsByClientIdUseCase,
    findConnectionWithPropertyByCadastralKeyUseCase,
    getRatesUseCase,
    createConnectionUseCase,
    updateConnectionUseCase,
    deleteConnectionUseCase,
    getCustomerByIdentificationUseCase,
    createCustomerUseCase,
    updateCustomerUseCase,
    createCompanyUseCase,
    updateCompanyUseCase,
    updateConnectionBasicUseCase
  } = useConnectionsContext();

  // ── 1. LIST STATE ──
  const [connections, setConnections] = useState<Connection[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ConnectionTab>('all');
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  // Search/Filter inputs for fetching
  const [sectorInput, setSectorInput] = useState('');
  const [clientIdInput, setClientIdInput] = useState('');
  const [cadastralKeyInput, setCadastralKeyInput] = useState('');

  // Local-only search + dropdowns
  const [searchQuery, setSearchQuery] = useState('');
  const [searchField, setSearchField] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedSewerage, setSelectedSewerage] = useState('');
  const [selectedCoordinates, setSelectedCoordinates] = useState('');
  const [selectedIncidents, setSelectedIncidents] = useState('');
  const [sortConfig, setSortConfig] = useState<SortConfig | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'map'>('table');
  const [mapCenter, setMapCenter] = useState<Coordinate | null>(null);
  const [mapZoom, setMapZoom] = useState(13);

  // ── 2. CRUD / WIZARD STATE ──
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedConnection, setSelectedConnection] =
    useState<Connection | null>(null);
  const [rates, setRates] = useState<Rate[]>([]);
  const [activeStep, setActiveStep] = useState(0);
  const [mapModalConnection, setMapModalConnection] =
    useState<Connection | null>(null);

  // Client selection info
  const [foundClient, setFoundClient] = useState<ClientData | null>(null);
  const [pendingClientData, setPendingClientData] = useState<
    CreateCustomerRequest | CreateCompanyRequest | null
  >(null);
  const [isClientExisting, setIsClientExisting] = useState(false);
  const [clientType, setClientType] = useState<'person' | 'company'>('person');

  const initialFormState: Omit<Connection, 'connectionId'> = {
    clientId: '',
    clientName: '',
    clientAddress: '',
    connectionRateId: 0,
    connectionRateName: '',
    connectionMeterNumber: '',
    connectionSector: 0,
    connectionAccount: 0,
    connectionCadastralKey: '',
    connectionContractNumber: '',
    connectionSewerage: false,
    connectionStatus: 'ACTIVA',
    connectionAddress: '',
    connectionInstallationDate: new Date(),
    connectionPeopleNumber: 0,
    connectionZone: 0,
    longitude: 0,
    latitude: 0,
    connectionCoordinates: '',
    connectionReference: '',
    ConnectionMetaData: {},
    connectionAltitude: 0,
    connectionPrecision: 0,
    connectionGeolocationDate: new Date(),
    connectionGeometricZone: '',
    propertyCadastralKey: '',
    zoneId: 0,
    zoneCode: '',
    zoneName: '',
    incidents: 0,
    connectionStateId: 0,
    connectionIsReadable: true,
    connectionType: 'AGUA_POTABLE',
    connectionTypeName: 'Agua Potable',
    updatedAt: new Date()
  };

  const [formData, setFormData] =
    useState<Omit<Connection, 'connectionId'>>(initialFormState);

  // ── 3. CORE FETCH LOGIC (Pagination / Tabs) ───────────────────────────────
  const fetchConnections = useCallback(
    async (currentOffset: number, append = false) => {
      setIsLoading(true);
      setError(null);
      try {
        let chunk: Connection[] = [];
        if (activeTab === 'all') {
          // Los filtros de estado, alcantarillado e incidentes se envían al
          // backend para que los aplique en SQL — una sola consulta.
          const hasIncidents: 'yes' | 'no' | undefined =
            selectedIncidents === 'with'
              ? 'yes'
              : selectedIncidents === 'without'
                ? 'no'
                : undefined;
          const sewerageParam: 'yes' | 'no' | undefined =
            selectedSewerage === 'yes'
              ? 'yes'
              : selectedSewerage === 'no'
                ? 'no'
                : undefined;
          const hasCoordinatesParam: 'yes' | 'no' | undefined =
            selectedCoordinates === 'yes'
              ? 'yes'
              : selectedCoordinates === 'no'
                ? 'no'
                : undefined;

          // status: 'active'/'inactive' no es el nombre real en BD,
          // así que lo seguimos filtrando client-side con ACTIVE_STATES.

          chunk = await getConnectionsUseCase.execute(
            LIMIT_SIZE,
            currentOffset,
            searchQuery,
            hasIncidents,
            selectedStatus,
            sewerageParam,
            hasCoordinatesParam,
            searchField !== 'all' ? searchField : undefined
          );
        } else if (activeTab === 'sector') {
          chunk = await findConnectionsBySectorUseCase.execute(
            sectorInput.trim(),
            LIMIT_SIZE,
            currentOffset
          );
        } else if (activeTab === 'client') {
          chunk = await findAllConnectionsByClientIdUseCase.execute(
            clientIdInput.trim(),
            LIMIT_SIZE,
            currentOffset
          );
        } else if (activeTab === 'cadastral') {
          const key = cadastralKeyInput.trim();
          if (key) {
            const detail =
              await findConnectionWithPropertyByCadastralKeyUseCase.execute(
                key
              );
            if (detail) {
              // Convert ConnectionWithProperty to Connection for the list
              const conn: Connection = {
                connectionId: detail.connectionId,
                clientId: detail.clientId,
                clientName:
                  detail.person?.firstName +
                    ' ' +
                    (detail.person?.lastName || '') ||
                  detail.company?.businessName ||
                  '',
                clientAddress:
                  detail.person?.address || detail.company?.address || '',
                connectionRateId: Number(detail.connectionRateId),
                connectionRateName: detail.connectionRateName,
                connectionMeterNumber: detail.connectionMeterNumber || '',
                connectionSector: Number(detail.connectionSector || 0),
                connectionAccount: Number(detail.connectionAccount || 0),
                connectionCadastralKey: detail.connectionCadastralKey || '',
                connectionContractNumber: detail.connectionContractNumber || '',
                connectionSewerage: detail.connectionSewerage || false,
                connectionStatus: detail.connectionStatus ?? '',
                connectionAddress: detail.connectionAddress || '',
                connectionInstallationDate: detail.connectionInstallationDate
                  ? new Date(detail.connectionInstallationDate)
                  : new Date(),
                connectionPeopleNumber: detail.connectionPeopleNumber || 0,
                connectionZone: Number(detail.connectionZone || 0),
                longitude: detail.longitude || 0,
                latitude: detail.latitude || 0,
                connectionCoordinates: detail.connectionCoordinates || '',
                connectionReference: detail.connectionReference || '',
                ConnectionMetaData: detail.connectionMetadata || {},
                connectionAltitude: detail.connectionAltitude || 0,
                connectionPrecision: detail.connectionPrecision || 0,
                connectionGeolocationDate: detail.connectionGeolocationDate
                  ? new Date(detail.connectionGeolocationDate)
                  : new Date(),
                connectionGeometricZone: detail.connectionGeometricZone || '',
                propertyCadastralKey: detail.propertyCadastralKey || '',
                zoneId: detail.zoneId || 0,
                zoneCode: '',
                zoneName: '',
                incidents: 0,
                connectionStateId: 0,
                connectionIsReadable: true,
                connectionType: 'AGUA_POTABLE',
                connectionTypeName: 'Agua Potable',
                updatedAt: new Date()
              };
              chunk = [conn];
            }
          }
        }

        const enhancedResults = chunk.map((conn) => {
          if (!conn.latitude || !conn.longitude) {
            const decoded = decodeEWKBPoint(conn.connectionCoordinates);
            if (decoded) {
              return { ...conn, latitude: decoded.lat, longitude: decoded.lng };
            }
          }
          return conn;
        });

        setConnections((prev) =>
          append ? [...prev, ...enhancedResults] : enhancedResults
        );
        setHasMore(enhancedResults.length >= LIMIT_SIZE);
        return enhancedResults;
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Error al cargar las Acometidas';
        setError(message);
        return undefined;
      } finally {
        setIsLoading(false);
      }
    },
    [
      activeTab,
      sectorInput,
      clientIdInput,
      cadastralKeyInput,
      searchQuery,
      selectedIncidents,
      selectedSewerage,
      selectedStatus,
      selectedCoordinates,
      getConnectionsUseCase,
      findConnectionsBySectorUseCase,
      findAllConnectionsByClientIdUseCase,
      findConnectionWithPropertyByCadastralKeyUseCase
    ]
  );

  const handleFetch = useCallback(() => {
    setOffset(0);
    setHasMore(true);
    fetchConnections(0, false);
  }, [fetchConnections]);

  const loadMore = useCallback(() => {
    if (!hasMore || isLoading) return;
    const nextOffset = offset + LIMIT_SIZE;
    setOffset(nextOffset);
    fetchConnections(nextOffset, true);
  }, [hasMore, isLoading, offset, fetchConnections]);

  // (Eliminado: ya no se necesita el loop de auto-carga porque los filtros
  //  de alcantarillado e incidentes se aplican en el backend via SQL)

  // ── 4. CRUD ACTIONS ────────────────────────────────────────────────────────
  const loadRates = useCallback(async () => {
    try {
      const result = await getRatesUseCase.execute();
      setRates(result);
    } catch (err) {
      console.error('Error loading rates:', err);
    }
  }, [getRatesUseCase]);

  const openEdit = async (connection: Connection) => {
    setIsLoading(true);
    setError(null);
    try {
      // 1. Fetch full data (prioritize connectionCadastralKey, then connectionId)
      let fullData = connection.connectionCadastralKey
        ? await findConnectionWithPropertyByCadastralKeyUseCase.execute(
            connection.connectionCadastralKey
          )
        : null;

      if (!fullData && connection.connectionId) {
        fullData =
          await findConnectionWithPropertyByCadastralKeyUseCase.execute(
            connection.connectionId
          );
      }

      if (!fullData) {
        throw new Error('No se pudo encontrar la información detallada');
      }

      // setFoundClient(fullData); // Removed: fullData is ConnectionWithProperty, not ClientData

      // 2. Map Client Data
      if (fullData.person) {
        const p = fullData.person;
        const rawCedula = (
          fullData.clientId ||
          p.personId ||
          connection.clientId ||
          ''
        )
          .toString()
          .trim();
        const formattedCedula =
          rawCedula.length === 9 ? rawCedula.padStart(10, '0') : rawCedula;

        const clientData: Customer = {
          customerId: formattedCedula,
          firstName: p.firstName,
          lastName: p.lastName,
          emails:
            p.emails?.map((e) => (typeof e === 'string' ? e : e.email || '')) ||
            [],
          phoneNumbers:
            p.phones?.map((p_item) =>
              typeof p_item === 'string' ? p_item : p_item.numero || ''
            ) || [],
          dateOfBirth: p.birthDate,
          sexId: p.genderId,
          civilStatus: p.civilStatusId,
          address: p.address,
          originCountry: p.country || 'Ecuador',
          parishId: p.parishId,
          professionId: p.professionId || 1,
          deceased: p.isDeceased,
          identificationType: 'CEDULA' // Default or based on logic
        };
        setFoundClient(clientData);
        setPendingClientData({
          ...clientData,
          customerId: formattedCedula as any,
          dateOfBirth: new Date(clientData.dateOfBirth || new Date()),
          phoneNumbers: clientData.phoneNumbers,
          emails: clientData.emails
        } as CreateCustomerRequest);
        setClientType('person');
      } else if (fullData.company) {
        const c = fullData.company;
        const companyData: Company = {
          companyId: c.companyId.toString(),
          companyRuc: c.ruc,
          companyName: c.businessName,
          socialReason: c.commercialName,
          companyAddress: c.address || '',
          companyParishId: c.parishId || '1',
          companyCountry: c.country || 'Ecuador',
          companyEmails:
            c.emails?.map((e) => ({
              correo: typeof e === 'string' ? e : e.email || '',
              correo_electronico_id: typeof e === 'string' ? 0 : e.emailid || 0
            })) || [],
          companyPhones:
            c.phones?.map((p_item) => ({
              numero: typeof p_item === 'string' ? p_item : p_item.numero || '',
              telefono_id:
                typeof p_item === 'string' ? 0 : p_item.telefonoid || 0
            })) || [],
          identificationType: 'RUC'
        };
        setFoundClient(companyData);
        setPendingClientData({
          companyName: companyData.companyName || '',
          socialReason: companyData.socialReason || '',
          companyRuc: companyData.companyRuc,
          companyAddress: companyData.companyAddress || '',
          companyParishId: companyData.companyParishId || '1',
          companyCountry: companyData.companyCountry || 'Ecuador',
          companyEmails: companyData.companyEmails.map((e) => e.correo),
          companyPhones: companyData.companyPhones.map((p) => p.numero),
          identificationType: companyData.identificationType
        } as CreateCompanyRequest);
        setClientType('company');
      }

      setIsClientExisting(true);

      // 3. Map Connection Data
      // Prefer fullData values, fallback to connection properties or decoded connectionCoordinates
      const resolvedCoords =
        extractCoordinates(
          fullData.latitude,
          fullData.longitude,
          fullData.connectionCoordinates,
          fullData.properties
        ) ||
        extractCoordinates(
          connection.latitude,
          connection.longitude,
          connection.connectionCoordinates
        );

      const resolvedLat = resolvedCoords?.lat ?? 0;
      const resolvedLng = resolvedCoords?.lng ?? 0;

      const mappedFormData: Omit<Connection, 'connectionId'> = {
        clientId: fullData.clientId,
        clientName:
          fullData.person?.firstName +
            ' ' +
            (fullData.person?.lastName || '') ||
          fullData.company?.businessName ||
          '',
        clientAddress:
          fullData.person?.address || fullData.company?.address || '',
        connectionRateId: Number(fullData.connectionRateId),
        connectionRateName: fullData.connectionRateName,
        connectionMeterNumber: fullData.connectionMeterNumber ?? '',
        connectionSector: Number(fullData.connectionSector ?? 0),
        connectionAccount: Number(fullData.connectionAccount ?? 0),
        connectionCadastralKey: fullData.connectionCadastralKey ?? '',
        connectionContractNumber: fullData.connectionContractNumber ?? '',
        connectionSewerage: Boolean(fullData.connectionSewerage),
        connectionStatus: fullData.connectionStatus ?? '',
        connectionAddress: fullData.connectionAddress ?? '',
        connectionInstallationDate: fullData.connectionInstallationDate
          ? new Date(fullData.connectionInstallationDate)
          : new Date(),
        connectionPeopleNumber: fullData.connectionPeopleNumber ?? 0,
        connectionZone: Number(fullData.connectionZone ?? 0),
        longitude: resolvedLng,
        latitude: resolvedLat,
        connectionCoordinates:
          resolvedLat && resolvedLng
            ? `${resolvedLat}, ${resolvedLng}`
            : fullData.connectionCoordinates ||
              connection.connectionCoordinates ||
              '',
        connectionReference: fullData.connectionReference ?? '',
        ConnectionMetaData: fullData.connectionMetadata || {},
        connectionAltitude: fullData.connectionAltitude ?? 0,
        connectionPrecision: fullData.connectionPrecision ?? 0,
        connectionGeolocationDate: fullData.connectionGeolocationDate
          ? new Date(fullData.connectionGeolocationDate)
          : new Date(),
        connectionGeometricZone: fullData.connectionGeometricZone ?? '',
        propertyCadastralKey: fullData.propertyCadastralKey ?? '',
        zoneId: fullData.zoneId || 0,
        zoneCode: '',
        zoneName: '',
        incidents: 0,
        connectionStateId: 0,
        connectionIsReadable: true,
        connectionType: 'AGUA_POTABLE',
        connectionTypeName: 'Agua Potable',
        updatedAt: connection.updatedAt
          ? new Date(connection.updatedAt)
          : new Date()
      };

      setSelectedConnection(connection);
      setFormData(mappedFormData);

      // If we are opening edit from map, ensure it's centered
      if (mappedFormData.latitude && mappedFormData.longitude) {
        setMapCenter({
          lat: mappedFormData.latitude,
          lng: mappedFormData.longitude
        });
      }

      setIsFormOpen(true);
      setActiveStep(0); // Ensure we start at the first step
    } catch (err: unknown) {
      console.error('Error fetching full connection data:', err);
      const message =
        err instanceof Error
          ? err.message
          : 'Error al cargar los detalles de la conexión';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const loadByCadastralKeyAndEdit = async (key: string) => {
    if (!key) return;
    setIsLoading(true);
    setError(null);
    try {
      const fullData =
        await findConnectionWithPropertyByCadastralKeyUseCase.execute(key);

      if (!fullData) {
        throw new Error('No se encontró ninguna conexión con esa clave');
      }

      // 1. Convert to a base Connection for selectedConnection
      const resolvedCoords = extractCoordinates(
        fullData.latitude,
        fullData.longitude,
        fullData.connectionCoordinates,
        fullData.properties
      );
      const resolvedLat = resolvedCoords?.lat ?? 0;
      const resolvedLng = resolvedCoords?.lng ?? 0;

      const conn: Connection = {
        connectionId: fullData.connectionId,
        clientId: fullData.clientId,
        clientName:
          fullData.person?.firstName +
            ' ' +
            (fullData.person?.lastName || '') ||
          fullData.company?.businessName ||
          '',
        clientAddress:
          fullData.person?.address || fullData.company?.address || '',
        connectionRateId: Number(fullData.connectionRateId),
        connectionRateName: fullData.connectionRateName,
        connectionMeterNumber: fullData.connectionMeterNumber || '',
        connectionSector: Number(fullData.connectionSector || 0),
        connectionAccount: Number(fullData.connectionAccount || 0),
        connectionCadastralKey: fullData.connectionCadastralKey || '',
        connectionContractNumber: fullData.connectionContractNumber || '',
        connectionSewerage: fullData.connectionSewerage || false,
        connectionStatus: fullData.connectionStatus ?? '',
        connectionAddress: fullData.connectionAddress || '',
        connectionInstallationDate: fullData.connectionInstallationDate
          ? new Date(fullData.connectionInstallationDate)
          : new Date(),
        connectionPeopleNumber: fullData.connectionPeopleNumber || 0,
        connectionZone: Number(fullData.connectionZone || 0),
        longitude: resolvedLng,
        latitude: resolvedLat,
        connectionCoordinates:
          resolvedLat && resolvedLng
            ? `${resolvedLat}, ${resolvedLng}`
            : fullData.connectionCoordinates || '',
        connectionReference: fullData.connectionReference || '',
        ConnectionMetaData: fullData.connectionMetadata || {},
        connectionAltitude: fullData.connectionAltitude || 0,
        connectionPrecision: fullData.connectionPrecision || 0,
        connectionGeolocationDate: fullData.connectionGeolocationDate
          ? new Date(fullData.connectionGeolocationDate)
          : new Date(),
        connectionGeometricZone: fullData.connectionGeometricZone || '',
        propertyCadastralKey: fullData.propertyCadastralKey || '',
        zoneId: fullData.zoneId || 0,
        zoneCode: '',
        zoneName: '',
        incidents: 0,
        connectionStateId: 0,
        connectionIsReadable: true,
        connectionType: 'AGUA_POTABLE',
        connectionTypeName: 'Agua Potable',
        updatedAt: new Date()
      };

      // 2. Reuse the Edit logic by calling openEdit with the newly created conn
      await openEdit(conn);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Error al cargar la conexión';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const openDelete = (connection: Connection) => {
    setSelectedConnection(connection);
    setIsDeleteOpen(true);
  };

  const handleDelete = async () => {
    if (!selectedConnection) return;
    setIsLoading(true);
    try {
      await deleteConnectionUseCase.execute(selectedConnection.connectionId);
      setIsDeleteOpen(false);
      setSelectedConnection(null);
      handleFetch(); // Refresh list
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error al eliminar';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = useCallback(() => {
    setFormData(initialFormState);
    setSelectedConnection(null);
    setActiveStep(0);
    setFoundClient(null);
    setPendingClientData(null);
    setIsClientExisting(false);
  }, [initialFormState]);

  const handleInputChange = (
    e:
      | React.ChangeEvent<
          HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >
      | { name: string; value: string | number | boolean | Date | object }
      | Record<string, any>
  ) => {
    // Support batch update object (e.g. handleInputChange({ latitude: -0.35, longitude: -78.19, ... }))
    if (
      !('target' in e) &&
      !('name' in e) &&
      typeof e === 'object' &&
      e !== null
    ) {
      setFormData((prev) => ({
        ...prev,
        ...e
      }));
      return;
    }

    let name: string;
    let value: any;

    if ('target' in e) {
      name = e.target.name;
      value = e.target.value;
      const target = e.target as HTMLInputElement;

      if (target.type === 'number') value = Number(value);
      if (name === 'connectionSewerage' || name === 'connectionStatus') {
        value = target.checked;
      }
    } else {
      name = e.name;
      value = e.value;
    }

    setFormData((prev) => {
      let updatedData = { ...prev, [name]: value };

      if (name === 'connectionRateId' || name === 'rateId') {
        const rateId = Number(value);
        const selectedRate = rates.find((r) => r.rateId === rateId);
        if (selectedRate) {
          updatedData = {
            ...updatedData,
            connectionRateId: rateId,
            connectionRateName: selectedRate.rateName
          };
        }
      }

      return updatedData;
    });
  };

  const searchClient = async (identification: string) => {
    setIsLoading(true);
    try {
      const client =
        await getCustomerByIdentificationUseCase.execute(identification);
      setFoundClient(client);
      if (client) {
        setFormData((prev) => ({ ...prev, clientId: client.customerId }));
      }
      return client;
    } catch (err) {
      console.error('Error searching client', err);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const onClientConfirm = (
    data: CreateCustomerRequest | CreateCompanyRequest,
    isExisting: boolean,
    type: 'person' | 'company'
  ) => {
    setPendingClientData(data);
    setIsClientExisting(isExisting);
    setClientType(type);

    // Map to ClientData for state
    if (type === 'person') {
      const d = data as CreateCustomerRequest;
      const rawId = (d.customerId || '').toString().trim();
      const formattedId = rawId.length === 9 ? rawId.padStart(10, '0') : rawId;
      const parsedDob =
        d.dateOfBirth instanceof Date
          ? d.dateOfBirth
          : d.dateOfBirth
            ? new Date(d.dateOfBirth as unknown as string)
            : new Date();
      const safeDobIso = isNaN(parsedDob.getTime())
        ? new Date().toISOString()
        : parsedDob.toISOString();

      const customer: Customer = {
        customerId: formattedId,
        firstName: d.firstName,
        lastName: d.lastName,
        emails: d.emails,
        phoneNumbers: d.phoneNumbers,
        dateOfBirth: safeDobIso,
        sexId: d.sexId,
        civilStatus: d.civilStatus,
        address: d.address,
        professionId: d.professionId,
        originCountry: d.originCountry || 'Ecuador',
        identificationType: d.identificationType || 'CED',
        parishId: d.parishId || '1',
        deceased: d.deceased || false
      };
      setFoundClient(customer);
    } else {
      const d = data as CreateCompanyRequest;
      const company: Company = {
        companyId: '0', // Temporary or unknown until created
        companyName: d.companyName,
        socialReason: d.socialReason,
        companyRuc: d.companyRuc,
        companyAddress: d.companyAddress,
        companyParishId: d.companyParishId || '1',
        companyCountry: d.companyCountry || 'Ecuador',
        companyEmails: d.companyEmails.map((e) => ({
          correo: e,
          correo_electronico_id: 0
        })),
        companyPhones: d.companyPhones.map((p) => ({
          numero: p,
          telefono_id: 0
        })),
        identificationType: d.identificationType
      };
      setFoundClient(company);
    }
    setActiveStep(1);
  };

  const handleWizardSave = async (basicUpdateData?: {
    meterNumber?: string | null;
    photosFacade?: File[];
    photosMeter?: File[];
    photosFacadeDescriptions?: string[];
    photosMeterDescriptions?: string[];
  }) => {
    setIsLoading(true);
    setError(null);
    try {
      // 1. Process Client Registration/Update (non-blocking when updating connection)
      if (pendingClientData) {
        if (clientType === 'person') {
          const personData = pendingClientData as CreateCustomerRequest;
          const rawId = (
            (foundClient as Customer | null)?.customerId ||
            formData.clientId ||
            selectedConnection?.clientId ||
            String(personData.customerId || '')
          )
            .toString()
            .trim();
          const targetCustomerId =
            rawId.length === 9 ? rawId.padStart(10, '0') : rawId;

          if (isClientExisting) {
            const updateData: UpdateCustomerRequest = {
              customerId: Number(targetCustomerId),
              firstName: personData.firstName || '',
              lastName: personData.lastName || '',
              emails: personData.emails || [],
              phoneNumbers: personData.phoneNumbers || [],
              dateOfBirth: new Date(personData.dateOfBirth || new Date()),
              sexId: personData.sexId || 1,
              civilStatus: personData.civilStatus || 1,
              address: personData.address || '',
              professionId: personData.professionId || 1,
              originCountry:
                personData.originCountry ||
                (foundClient as any)?.originCountry ||
                (foundClient as any)?.country ||
                'Ecuador',
              identificationType: personData.identificationType || 'CED',
              parishId: String(personData.parishId || '1'),
              deceased: Boolean(personData.deceased)
            };
            try {
              await updateCustomerUseCase.execute(targetCustomerId, updateData);
            } catch (custErr) {
              console.warn('Customer update skipped or non-blocking:', custErr);
              // Do not abort connection save if editing existing connection
              if (!selectedConnection) {
                throw custErr;
              }
            }
          } else {
            try {
              await createCustomerUseCase.execute(
                pendingClientData as CreateCustomerRequest
              );
            } catch (err: unknown) {
              if (
                err &&
                typeof err === 'object' &&
                ('response' in err || 'statusCode' in err)
              ) {
                const e = err as {
                  response?: { status: number };
                  statusCode?: number;
                };
                if (e.response?.status === 409 || e.statusCode === 409) {
                  // Handle conflict if needed
                } else throw err;
              } else throw err;
            }
          }
        } else if (clientType === 'company') {
          if (isClientExisting) {
            const data = pendingClientData as CreateCompanyRequest;
            const updateData: UpdateCompanyRequest = {
              companyName: data.companyName || '',
              socialReason: data.socialReason || '',
              companyRuc: data.companyRuc,
              companyAddress: data.companyAddress || '',
              companyParishId: data.companyParishId || '1',
              companyCountry: data.companyCountry || 'Ecuador',
              companyEmails: data.companyEmails || [],
              companyPhones: data.companyPhones || [],
              identificationType: data.identificationType || 'RUC'
            };
            try {
              await updateCompanyUseCase.execute(data.companyRuc, updateData);
            } catch (compErr) {
              console.warn('Company update skipped or non-blocking:', compErr);
              if (!selectedConnection) {
                throw compErr;
              }
            }
          } else {
            await createCompanyUseCase.execute(
              pendingClientData as CreateCompanyRequest
            );
          }
        }
      }

      // 2. Format Payload (Sanitization)
      let clientId =
        clientType === 'person'
          ? (
              (foundClient as Customer | null)?.customerId ||
              formData.clientId ||
              selectedConnection?.clientId ||
              String(
                (pendingClientData as CreateCustomerRequest)?.customerId || ''
              )
            )
              .toString()
              .trim()
          : (pendingClientData as CreateCompanyRequest)?.companyRuc ||
            formData.clientId;

      if (clientType === 'person' && clientId.length === 9) {
        clientId = clientId.padStart(10, '0');
      }

      const {
        connectionCoordinates: _unusedCoord,
        connectionCadastralKey: _unusedCad,
        connectionSector: _unusedSec,
        connectionAccount: _unusedAcc,
        ...connectionData
      } = formData;

      // Sanitize coordinates: If coordinates are empty, null or 0,0:
      // Must not update with 0,0: conserve original connection coordinates or send null
      const isCoordEmptyOrZero = (val: unknown) =>
        val === null || val === undefined || val === '' || Number(val) === 0;

      let resolvedLatitude: number | null = isCoordEmptyOrZero(
        formData.latitude
      )
        ? null
        : Number(formData.latitude);
      let resolvedLongitude: number | null = isCoordEmptyOrZero(
        formData.longitude
      )
        ? null
        : Number(formData.longitude);

      if (
        (resolvedLatitude === null || resolvedLongitude === null) &&
        selectedConnection
      ) {
        if (!isCoordEmptyOrZero(selectedConnection.latitude)) {
          resolvedLatitude = Number(selectedConnection.latitude);
        }
        if (!isCoordEmptyOrZero(selectedConnection.longitude)) {
          resolvedLongitude = Number(selectedConnection.longitude);
        }
      }

      const finalData = {
        ...connectionData,
        latitude: resolvedLatitude,
        longitude: resolvedLongitude,
        clientId,
        connectionId: formData.connectionCadastralKey,
        propertyCadastralKey: formData.propertyCadastralKey || null,
        ConnectionMetaData: formData.ConnectionMetaData || {}
      };

      let targetConnectionId: string;
      if (selectedConnection) {
        await updateConnectionUseCase.execute(
          selectedConnection.connectionId,
          finalData as any // Use case expects specific type, but we ensured structure
        );
        targetConnectionId = selectedConnection.connectionId;
      } else {
        const createdConn = await createConnectionUseCase.execute(
          finalData as any
        );
        targetConnectionId =
          createdConn?.connectionId || formData.connectionCadastralKey;
      }

      // Upload basic evidence photos if provided
      if (
        basicUpdateData &&
        ((basicUpdateData.photosFacade &&
          basicUpdateData.photosFacade.length > 0) ||
          (basicUpdateData.photosMeter &&
            basicUpdateData.photosMeter.length > 0) ||
          (basicUpdateData.meterNumber &&
            basicUpdateData.meterNumber.trim().length > 0))
      ) {
        try {
          const facadeFiles = basicUpdateData.photosFacade || [];
          const meterFiles = basicUpdateData.photosMeter || [];
          await updateConnectionBasicUseCase.execute({
            connectionId: targetConnectionId,
            meterNumber:
              basicUpdateData.meterNumber !== undefined
                ? basicUpdateData.meterNumber
                : formData.connectionMeterNumber || null,
            photosFacade: facadeFiles,
            photosFacadeDescriptions:
              basicUpdateData.photosFacadeDescriptions ||
              facadeFiles.map(() => 'Fachada'),
            photosMeter: meterFiles,
            photosMeterDescriptions:
              basicUpdateData.photosMeterDescriptions ||
              meterFiles.map(() => 'Medidor')
          });
        } catch (basicErr) {
          console.error('Error uploading basic connection evidence:', basicErr);
          MessageToastCustom(
            'warning',
            'La acometida se guardó, pero hubo un error al subir las fotos de evidencia.',
            'Advertencia',
            {
              position: 'top-right'
            }
          );
        }
      }

      MessageToastCustom(
        'success',
        selectedConnection
          ? 'Acometida actualizada correctamente.'
          : 'Nueva acometida creada con éxito.',
        'Operación Exitosa',
        {
          position: 'top-right'
        }
      );

      setIsFormOpen(false);
      resetForm();
      handleFetch();
    } catch (err: unknown) {
      console.error('Error in handleWizardSave:', err);
      const message =
        err instanceof Error
          ? err.message
          : 'Error occurred while creating connection';
      setError(message);
      MessageToastCustom('error', message, 'Error al Guardar', {
        position: 'top-right'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const updateConnectionBasic = async (
    request: UpdateConnectionBasicRequest
  ): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      await updateConnectionBasicUseCase.execute(request);
      MessageToastCustom(
        'success',
        'Evidencia fotográfica y medidor actualizados correctamente.',
        'Operación Exitosa',
        {
          position: 'top-right'
        }
      );
      handleFetch();
      return true;
    } catch (err: unknown) {
      console.error('Error in updateConnectionBasic:', err);
      const message =
        err instanceof Error
          ? err.message
          : 'Error al actualizar fotos y datos básicos de acometida';
      setError(message);
      MessageToastCustom('error', message, 'Error', {
        position: 'top-right'
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // ── 5. DERIVED STATE / FILTERING ──────────────────────────────────────────
  const filteredConnections = useMemo(
    () =>
      applyLocalFilters(
        connections,
        searchQuery,
        searchField,
        selectedStatus,
        selectedSewerage,
        selectedIncidents,
        selectedCoordinates,
        sortConfig
      ),
    [
      connections,
      searchQuery,
      searchField,
      selectedStatus,
      selectedSewerage,
      selectedIncidents,
      selectedCoordinates,
      sortConfig
    ]
  );

  const canFetch =
    !isLoading &&
    (activeTab === 'all'
      ? true
      : activeTab === 'sector'
        ? Boolean(sectorInput.trim())
        : activeTab === 'client'
          ? Boolean(clientIdInput.trim())
          : Boolean(cadastralKeyInput.trim()));

  const handleTabChange = (tab: ConnectionTab) => {
    setActiveTab(tab);
    setConnections([]);
    setOffset(0);
    setHasMore(true);
    setSearchQuery('');
    setSearchField('all');
    setSelectedStatus('');
    setSelectedSewerage('');
    setSelectedIncidents('');
    setSelectedCoordinates('');
    setSortConfig(null);
    setError(null);
  };

  const handleSort = (key: string, direction: SortDirection) => {
    setSortConfig({ key, direction });
  };

  // ── 6. INITIALIZATION ──
  useEffect(() => {
    loadRates();
  }, [loadRates]);

  return {
    state: {
      isLoading,
      error,
      activeTab,
      sectorInput,
      clientIdInput,
      cadastralKeyInput,
      searchQuery,
      searchField,
      selectedStatus,
      selectedSewerage,
      selectedIncidents,
      selectedCoordinates,
      sortConfig,
      connections,
      filteredConnections,
      canFetch,
      hasMore,
      viewMode,
      mapCenter,
      mapZoom,
      // CRUD/Wizard State
      isFormOpen,
      isDeleteOpen,
      selectedConnection,
      rates,
      activeStep,
      foundClient,
      pendingClientData,
      isClientExisting,
      clientType,
      formData,
      mapModalConnection
    },
    actions: {
      handleFetch,
      loadMore,
      handleSort,
      handleTabChange,
      setSectorInput,
      setClientIdInput,
      setCadastralKeyInput,
      setViewMode,
      setMapCenter,
      setMapZoom,
      searchByCadastralKey: handleFetch, // Alias for better naming
      loadByCadastralKeyAndEdit,
      setSearchQuery,
      setSearchField,
      setSelectedStatus,
      setSelectedSewerage,
      setSelectedIncidents,
      setSelectedCoordinates,
      // CRUD/Wizard Actions
      setIsFormOpen,
      setIsDeleteOpen,
      setSelectedConnection,
      setFormData,
      openEdit,
      openDelete,
      openMapModal: (conn: Connection) => setMapModalConnection(conn),
      closeMapModal: () => setMapModalConnection(null),
      handleDelete,
      resetForm,
      searchClient,
      onClientConfirm,
      handleWizardSave,
      updateConnectionBasic,
      setActiveStep,
      loadRates,
      handleInputChange
    }
  };
};
