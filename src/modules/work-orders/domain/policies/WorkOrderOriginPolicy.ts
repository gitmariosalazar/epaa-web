import type { OrdenTrabajoDetalle } from '../schemas/dto/response/work-orders.get.response';

const COMPLETED_STATES: ReadonlySet<string> = new Set([
  'COMPLETADA',
  'INSPECCION_COMPLETADA',
  'INSTALACION_COMPLETADA'
]);

const normalizeText = (value?: unknown): string =>
  String(value ?? '')
    .trim()
    .toUpperCase();

/**
 * Pure Domain Policy (SRP) that centralizes origin and typology classification
 * for Work Orders originating from a Solicitud (Inspección / Instalación).
 */
export const WorkOrderOriginPolicy = {
  pickSolicitudId(source: unknown): string | null {
    if (!source || typeof source !== 'object') return null;
    const data = source as Record<string, unknown>;
    const metadata =
      data.metadata && typeof data.metadata === 'object'
        ? (data.metadata as Record<string, unknown>)
        : null;

    const candidates = [
      data.idEntidadOrigen,
      data.id_entidad_origen,
      data.solicitudId,
      data.idSolicitud,
      data.id_solicitud,
      metadata?.idEntidadOrigen,
      metadata?.id_entidad_origen,
      metadata?.solicitudId,
      metadata?.idSolicitud,
      metadata?.id_solicitud
    ];

    for (const value of candidates) {
      if (typeof value === 'string' && value.trim().length > 0) {
        return value.trim();
      }
      if (typeof value === 'number' && Number.isFinite(value)) {
        return String(value);
      }
    }
    return null;
  },

  isSolicitudInspectionWorkOrder(workOrder: OrdenTrabajoDetalle): boolean {
    const workType = normalizeText(workOrder.tipoTrabajo);
    const isInspeccion =
      workType.includes('INSPECCION') ||
      workType.includes('INSPECCIÓN') ||
      workType.includes('FACTIBILIDAD');
    const isOrigenSolicitud = normalizeText(workOrder.origen) === 'SOLICITUD';
    const solicitudId = this.pickSolicitudId(workOrder);

    return isInspeccion && isOrigenSolicitud && Boolean(solicitudId);
  },

  isSolicitudInstallationWorkOrder(workOrder: OrdenTrabajoDetalle): boolean {
    const workType = normalizeText(workOrder.tipoTrabajo);
    const description = normalizeText(workOrder.tipoTrabajoDescripcion);
    const origin = normalizeText(workOrder.origen);

    const isInstalacion =
      workType.includes('INSTALACION') ||
      workType.includes('INSTALACIÓN') ||
      workType.includes('MEDIDOR') ||
      description.includes('INSTALACION') ||
      description.includes('INSTALACIÓN') ||
      description.includes('MEDIDOR');

    const isOrigenSolicitud =
      origin === 'SOLICITUD' ||
      origin.includes('SOLICITUD DE SERVICIO') ||
      origin.includes('SOLICITUD');
    const solicitudId = this.pickSolicitudId(workOrder);

    return isInstalacion && isOrigenSolicitud && Boolean(solicitudId);
  },

  requiresInspectionReport(workOrder: OrdenTrabajoDetalle): boolean {
    return (
      this.isSolicitudInspectionWorkOrder(workOrder) &&
      normalizeText(workOrder.estado) === 'EN_PROCESO_INSPECCION'
    );
  },

  requiresInstallationReport(workOrder: OrdenTrabajoDetalle): boolean {
    return (
      this.isSolicitudInstallationWorkOrder(workOrder) &&
      normalizeText(workOrder.estado) === 'EN_PROCESO_INSTALACION'
    );
  },

  isAlreadyCompleted(estado?: string | null): boolean {
    return COMPLETED_STATES.has(normalizeText(estado));
  }
} as const;
