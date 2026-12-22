import type { Property } from '@/modules/properties/domain/models/Property';

export interface Connection {
  connectionId: string;
  clientId: string;
  clientName: string;
  clientAddress: string;
  connectionRateId: number;
  connectionRateName: string;
  connectionMeterNumber: string;
  connectionSector: number;
  connectionAccount: number;
  connectionCadastralKey: string;
  connectionContractNumber: string;
  connectionSewerage: boolean;
  connectionStatus: string; // nombre from cat_estados_acometida
  connectionStateId: number; // estado_id FK
  connectionIsReadable: boolean; // permite_lectura
  connectionAddress: string;
  connectionInstallationDate: Date;
  connectionPeopleNumber: number;
  connectionZone: number;
  longitude: number;
  latitude: number;
  connectionCoordinates: string;
  connectionReference: string;
  ConnectionMetaData: Record<string, any>;
  connectionAltitude: number;
  connectionPrecision: number;
  connectionGeolocationDate: Date;
  connectionGeometricZone: string;
  propertyCadastralKey: string;
  zoneId: number;
  zoneCode: string;
  zoneName: string;
  connectionHasFacade?: boolean;
  incidents: number;
  connectionType: string | null;
  connectionTypeName: string | null;
  updatedAt: Date;
}

export interface Rate {
  rateId: number;
  rateName: string;
  rateDescription: string;
  effectiveDate: Date;
  endDate: Date | null;
}

export interface ConnectionWithProperty {
  // Connection Data
  connectionId: string;
  clientId: string;
  connectionRateId: string;
  connectionRateName: string;
  connectionMeterNumber: string | null;
  connectionSector: string | null;
  connectionAccount: string | null;
  connectionCadastralKey: string | null;
  connectionContractNumber: string | null;
  connectionSewerage: boolean | null;
  connectionStatus: string | null; // nombre from cat_estados_acometida
  connectionStateId: number | null; // estado_id FK
  connectionIsReadable: boolean | null; // permite_lectura
  connectionAddress: string | null;
  connectionInstallationDate: string | Date | null;
  connectionPeopleNumber: number | null;
  connectionZone: string | null;
  longitude: number | null;
  latitude: number | null;
  connectionCoordinates: string | null;
  connectionReference: string | null;
  connectionMetadata: Record<string, any> | null;
  connectionAltitude: number | null;
  connectionPrecision: number | null;
  connectionGeolocationDate: string | Date | null;
  connectionGeometricZone: string | null;
  propertyCadastralKey: string | null;
  zoneId: number;
  zoneCode: string;
  zoneName: string;
  connectionType: string | null;
  connectionTypeName: string | null;
  // Client Data
  company: Company | null;
  person: Client | null;
  // Property Data
  properties: Property[];
}

export interface ConnectionBenefitResponse {
  clientId: string;
  connectionId: string;
  benefitTypeId: number;
  billingConceptId: number | null;
  benefitGroup: string | null;
  benefitTypeGroup: string | null;
  benefitName: string | null;
  description: string | null;
  startDate: string | null;
  endDate: string | null;
  endReason: string | null;
  status: string;
}

export interface ConnectionWithoutProperty {
  // Connection Data
  connectionId: string;
  clientId: string;
  connectionRateId: string;
  connectionRateName: string;
  connectionMeterNumber: string | null;
  connectionSector: string | null;
  connectionAccount: string | null;
  connectionCadastralKey: string | null;
  connectionContractNumber: string | null;
  connectionSewerage: boolean | null;
  connectionStatus: string | null; // nombre from cat_estados_acometida
  connectionStateId: number | null; // estado_id FK
  connectionIsReadable: boolean | null; // permite_lectura
  connectionAddress: string | null;
  connectionInstallationDate: string | Date | null;
  connectionPeopleNumber: number | null;
  connectionZone: string | null;
  connectionCoordinates: string | null;
  connectionReference: string | null;
  connectionMetadata: Record<string, any> | null;
  connectionAltitude: number | null;
  connectionPrecision: number | null;
  connectionGeolocationDate: string | Date | null;
  connectionGeometricZone: string | null;
  propertyCadastralKey: string | null;
  zoneId: number;
  zoneCode: string;
  zoneName: string;
  incidents: number; // Total incidents associated with the connection
  connectionType: string | null;
  connectionTypeName: string | null;
  // Client Data
  company: Company | null;
  person: Client | null;
  lastReadings: LastReading[] | null;
  historyMeters?: HistoryMeters[] | null;
  photoFacade: PhotoResponse[] | null;
  photoMeter: PhotoResponse[] | null;
  benefits: ConnectionBenefitResponse[] | null;
}

export interface HistoryMeters {
  cadastralKey: string;
  previousMeter: string | null;
  newMeter: string | null;
  installationDate: string | Date | null;
  uninstallationDate: string | Date | null;
  status: string | null;
  observation: string | null;
}

export interface Client {
  address: string;
  country: string;
  genderId: number;
  lastName: string;
  parishId: string;
  personId: string;
  birthDate: string;
  firstName: string;
  isDeceased: boolean;
  professionId: number;
  civilStatusId: number;
  phones: Phone[];
  emails: Email[];
}

export interface Company {
  ruc: string;
  address: string;
  country: string;
  clientId: string;
  parishId: string;
  companyId: number;
  businessName: string;
  commercialName: string;
  phones: Phone[];
  emails: Email[];
}

export interface Phone {
  telefonoid: number;
  numero: string;
}

export interface Email {
  emailid: number;
  email: string;
}
export interface PhotoResponse {
  id: string;
  cadastralKey: string;
  imagePath: string;
  description: string | null;
  photoType: string;
  date: string | Date;
}
export interface ConnectionAndPropertyResponse {
  // Connection Data
  connectionId: string;
  clientId: string;
  connectionRateId: string;
  connectionRateName: string;
  connectionMeterNumber: string | null;
  connectionMeterNumberCurrent: string | null;
  connectionMeterNumberPreview: string | null;
  connectionSector: string | null;
  connectionAccount: string | null;
  connectionCadastralKey: string | null;
  connectionContractNumber: string | null;
  connectionSewerage: boolean | null;
  connectionStatus: string | null; // nombre from cat_estados_acometida
  connectionStateId: number | null; // estado_id FK
  connectionIsReadable: boolean | null; // permite_lectura
  connectionAddress: string | null;
  connectionInstallationDate: string | Date | null;
  connectionPeopleNumbers: number | null;
  connectionZone: string | null;
  connectionCoordinates: string | null;
  connectionReference: string | null;
  connectionMetadata: Record<string, any> | null;
  connectionAltitude: number | null;
  connectionPrecision: number | null;
  connectionGeolocationDate: string | Date | null;
  connectionGeometricZone: string | null;
  propertyCadastralKey: string | null;
  zoneId: number;
  zoneCode: string;
  zoneName: string;
  // Client Data
  company: Company | null;
  person: Client | null;
  // Property Data
  property: PropertyResponse | null;
  lastReadings: LastReading[] | null;
  photoFacade: PhotoResponse[] | null;
  photoMeter: PhotoResponse[] | null;
}

export interface LastReading {
  cadastralKey: string;
  cardId: string;
  clientName: string;
  meterNumber: string;
  readingDate: string | Date;
  readingTime: string;
  readingMonth: string;
  readingValueCurrent: number | null;
  readingValuePreview: number | null;
  novelty: string | null;
  locationReading: string | null;
}

export interface PropertyResponse {
  propertyId: string;
  propertySector: string | null;
  propertyTypeId: number | null;
  propertyAddress: string | null;
  propertyAlleyway: string | null;
  propertyAltitude: number | null;
  propertyTypeName: string | null;
  propertyPrecision: number | null;
  propertyReference: string | null;
  propertyCoordinates: string | null;
  propertyCadastralKey: string | null;
  propertyGeometricZone: string | null;
}
