import type {
  BoxCoverMaterial,
  JunctionType,
  MeterLocation,
  PipeMaterial,
  ReportServiceType,
  RoadSurfaceType,
  SewerSystemType
} from '../enums/ReportServiceEnums';

export interface WaterInstallationDetailDto {
  readonly meterNumber: string;
  readonly meterBrand?: string | null;
  readonly meterModel?: string | null;
  readonly initialReading?: number | null;
  readonly securitySeal: string;
  readonly connectionDiameter: string;
  readonly networkPressurePsi?: number | null;
  readonly meterLocation?: MeterLocation | null;
  readonly geomMeter?: string | null;
}

export interface SewerInstallationDetailDto {
  readonly systemType: SewerSystemType;
  readonly pipeDiameter: string;
  readonly pipeMaterial: PipeMaterial;
  readonly connectionLengthMeters: number;
  readonly junctionDepthMeters?: number | null;
  readonly junctionType?: JunctionType | null;
  readonly hasInspectionBox?: boolean | null;
  readonly inspectionBoxDimension?: string | null;
  readonly boxCoverMaterial?: BoxCoverMaterial | null;
  readonly intervenedSurfaceType?: RoadSurfaceType | null;
  readonly requiresSurfaceRestoration?: boolean | null;
  readonly geomInspectionBox?: string | null;
  readonly geomJunctionPoint?: string | null;
}

export interface SubmitInstallationReportDto {
  readonly workOrderId: string;
  readonly serviceType?: ReportServiceType;
  readonly result: string;
  readonly waterDetail?: WaterInstallationDetailDto | null;
  readonly sewerDetail?: SewerInstallationDetailDto | null;
  // Legacy flat water fields kept for backwards compatibility
  readonly meterNumber?: string;
  readonly initialReading?: number;
  readonly securitySeal?: string;
  readonly connectionDiameter?: string;
  readonly geomMeter?: string;
  readonly finalConditions?: string;
  readonly observations?: string;
  readonly clientSignatureUrl?: string;
}
