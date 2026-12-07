import type {
  ReportServiceType,
  RoadSurfaceType
} from '@/modules/processes/solicitudes/domain/enums/ReportServiceEnums';
import type {
  SewerInspectionDetailDto,
  WaterInspectionDetailDto
} from '@/modules/processes/solicitudes/domain/dto/submit-inspection-report.dto';

/**
 * SubmitInspectionReportCommand — Comando de dominio (Domain Layer)
 *
 * SRP : Encapsula los datos necesarios para enviar el informe técnico
 *       de una OT de inspección de factibilidad de acometida (Agua Potable o Alcantarillado).
 */
export interface SubmitInspectionReportCommand {
  /** UUID de la Orden de Trabajo de inspección */
  workOrderId: string;

  /** UUID de la solicitud de acometida vinculada */
  solicitudId: string;

  /** Discriminador de servicio: 'AGUA_POTABLE' | 'ALCANTARILLADO' */
  serviceType?: ReportServiceType;

  /** Tipo de calzada en el frente del predio */
  roadSurfaceType?: RoadSurfaceType | null;

  /** Indica si la acometida requiere cruce de calle */
  requiresStreetCrossing?: boolean | null;

  /** Resultado técnico: 'FACTIBLE' | 'NO_FACTIBLE' | 'CONDICIONADA' */
  result: 'FACTIBLE' | 'NO_FACTIBLE' | 'CONDICIONADA';

  /** Distancia a la red más cercana (metros) */
  networkDistanceM?: number;

  /** Diámetro de conexión recomendado (legacy AGUA_POTABLE) */
  connectionDiameter?: string;

  /** Detalle polimórfico cuando serviceType = AGUA_POTABLE */
  waterDetail?: WaterInspectionDetailDto | null;

  /** Detalle polimórfico cuando serviceType = ALCANTARILLADO */
  sewerDetail?: SewerInspectionDetailDto | null;

  /** Descripción de las condiciones del terreno */
  terrainConditions?: string;

  /** Observaciones adicionales del inspector */
  observations?: string;

  /** Coordenadas del punto de inspección */
  longitude?: number;
  latitude?: number;

  /** Costos estimados */
  materialCost?: number;
  laborCost?: number;

  /** UUID del técnico inspector */
  technicianId: string;

  /** Estado que se asignará a la OT al cerrar */
  completedStatus: string;
}
