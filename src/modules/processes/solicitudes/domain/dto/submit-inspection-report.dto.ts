import type {
  ReportServiceType,
  RoadSurfaceType,
  SewerCollectorMaterial,
  SewerSystemType,
  WaterMainMaterial
} from '../enums/ReportServiceEnums';

export interface WaterInspectionDetailDto {
  readonly connectionDiameter: string;
  readonly waterMainMaterial?: WaterMainMaterial | null;
  readonly estimatedPressurePsi?: number | null;
}

export interface SewerInspectionDetailDto {
  readonly systemType: SewerSystemType;
  readonly pipeDiameter: string;
  readonly collectorDepthMeters: number;
  readonly gravityDischarge?: boolean | null;
  readonly requiresInspectionBox?: boolean | null;
  readonly collectorMainMaterial?: SewerCollectorMaterial | null;
}

export interface SubmitInspectionReportDto {
  readonly workOrderId: string;
  readonly solicitudId: string;
  readonly serviceType?: ReportServiceType;
  readonly roadSurfaceType?: RoadSurfaceType | null;
  readonly requiresStreetCrossing?: boolean | null;
  readonly result: string;
  readonly networkDistanceM?: number;
  readonly connectionDiameter?: string;
  readonly terrainConditions?: string;
  readonly observations?: string;
  readonly longitude?: number;
  readonly latitude?: number;
  readonly geomAcometida?: string;
  readonly materialCost?: number;
  readonly laborCost?: number;
  readonly waterDetail?: WaterInspectionDetailDto | null;
  readonly sewerDetail?: SewerInspectionDetailDto | null;
  readonly technicianId: string;
  readonly completedStatus: string;
}
