import type {
  SuspensionChannel,
  SuspensionDocumentResponseDto,
  SuspensionStatus,
  SuspensionType,
} from '../../domain/dto/suspension-process.dto';

export interface SuspensionStatusUiConfig {
  label: string;
  color: string;
  bg: string;
  description: string;
}

export const SUSPENSION_STATUS_CONFIG: Record<
  SuspensionStatus,
  SuspensionStatusUiConfig
> = {
  DRAFT: {
    label: 'Borrador',
    color: '#64748b',
    bg: 'rgba(100, 116, 139, 0.14)',
    description: 'Solicitud en elaboración',
  },
  DOCS_SUBMITTED: {
    label: 'Solicitud Ingresada',
    color: '#2563eb',
    bg: 'rgba(37, 99, 235, 0.14)',
    description: 'Solicitud a Gerencia y requisitos pendientes de revisión',
  },
  DOCS_REJECTED: {
    label: 'Solicitud Observada',
    color: '#dc2626',
    bg: 'rgba(220, 38, 38, 0.14)',
    description: 'Cuenta con valores pendientes o documento observado',
  },
  DOCS_APPROVED: {
    label: 'Suspensión Autorizada',
    color: '#059669',
    bg: 'rgba(5, 150, 105, 0.14)',
    description: 'Cuenta sin mora y documentación aprobada',
  },
  PAGO_PENDIENTE: {
    label: 'Pago Tasa Pendiente',
    color: '#d97706',
    bg: 'rgba(217, 119, 6, 0.14)',
    description: 'Pendiente pago de tasa administrativa ($25.00)',
  },
  PAGO_CONFIRMADO: {
    label: 'Tasa Cancelada ($25.00)',
    color: '#0891b2',
    bg: 'rgba(8, 145, 178, 0.14)',
    description: 'Comprobante de tasa verificado en recaudación',
  },
  OT_INSTALACION_EMITIDA: {
    label: 'Orden de Corte Emitida',
    color: '#4f46e5',
    bg: 'rgba(79, 70, 229, 0.14)',
    description: 'Orden asignada a cuadrilla técnica de campo',
  },
  INSTALACION_EN_PROCESO: {
    label: 'Cuadrilla en Corte',
    color: '#7c3aed',
    bg: 'rgba(124, 58, 237, 0.14)',
    description: 'Técnicos ejecutando corte y precintado / retiro de medidor',
  },
  INSTALACION_COMPLETADA: {
    label: 'Corte Ejecutado en Campo',
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.14)',
    description: 'Acta técnica de corte y fotografía registradas',
  },
  SUMINISTRO_ACTIVO: {
    label: 'Servicio Suspendido',
    color: '#dc2626',
    bg: 'rgba(220, 38, 38, 0.16)',
    description: 'Acometida actualizada en Catastro y Kardex histórico',
  },
  ANULADA: {
    label: 'Trámite Anulado',
    color: '#64748b',
    bg: 'rgba(100, 116, 139, 0.14)',
    description: 'Solicitud de suspensión desistida',
  },
};

export const SUSPENSION_TYPE_CONFIG: Record<
  SuspensionType,
  {
    label: string;
    shortLabel: string;
    targetStateName: string;
    targetStateId: number;
    color: string;
    bg: string;
    summary: string;
    billingRule: string;
    readingRule: string;
  }
> = {
  TEMPORAL: {
    label: 'Suspensión Temporal',
    shortLabel: 'Temporal',
    targetStateName: 'SUSPENDIDA_VOLUNTARIA',
    targetStateId: 3,
    color: '#d97706',
    bg: 'rgba(217, 119, 6, 0.14)',
    summary:
      'Ausencia prolongada, viajes o inmueble temporalmente desocupado. Mantiene el medidor instalado.',
    billingRule: 'Facturación básica de mantenimiento ($0.00 consumo)',
    readingRule: 'Permite lecturas mensuales de control de fugas',
  },
  DEFINITIVA: {
    label: 'Suspensión Definitiva (Clausura / Retiro)',
    shortLabel: 'Definitiva',
    targetStateName: 'RETIRADA',
    targetStateId: 15,
    color: '#dc2626',
    bg: 'rgba(220, 38, 38, 0.14)',
    summary:
      'Demolición, unificación de predios o desistimiento irreversible. Conlleva retiro físico del medidor.',
    billingRule: 'Bloquea completamente la facturación',
    readingRule: 'Excluida de rutas de lectura',
  },
};

export const SUSPENSION_CHANNEL_LABELS: Record<SuspensionChannel, string> = {
  WEB_CLIENTES: 'Portal Ciudadano Web',
  VENTANILLA_PRESENCIAL: 'Ventanilla Presencial',
  APP_MOVIL: 'Aplicación Móvil',
  OFICINA_VIRTUAL: 'Oficina Virtual',
};

export const QUICK_SUSPENSION_REJECTION_REASONS: readonly string[] = [
  'Cuenta mantiene valores pendientes de pago / mora',
  'Solicitud a Gerencia sin firma del titular o no especifica modalidad (Temporal/Definitiva)',
  'Documento borroso, incompleto o ilegible',
  'Cédula o papeleta de votación desactualizada',
  'Última factura no corresponde al mes más reciente o no aparece cancelada',
];

export const INITIAL_MANDATORY_SUSPENSION_DOC_CODES: readonly string[] = [
  'FORMULARIO_SUSPENSION_SERVICIO',
  'CEDULA',
  'PLANILLA_AGUA',
];

export function getSuspensionStatusConfig(
  status: string,
): SuspensionStatusUiConfig {
  const key = (status || '').toUpperCase() as SuspensionStatus;
  return (
    SUSPENSION_STATUS_CONFIG[key] ?? {
      label: status || 'Desconocido',
      color: '#64748b',
      bg: 'rgba(100, 116, 139, 0.14)',
      description: '',
    }
  );
}

export function formatSuspensionDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('es-EC', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function extractAdditionalDataString(
  data: Record<string, unknown> | undefined | null,
  key: string,
): string | null {
  if (!data) return null;
  const val = data[key];
  if (val === undefined || val === null) return null;
  const str = String(val).trim();
  return str.length > 0 ? str : null;
}

/**
 * Resuelve exclusivamente el comprobante de pago vinculado a la orden de pago
 * actual (`comprobante_pago_documento_id`), evitando confundirlo con documentos
 * cargados antes de la emisión de la orden de pago.
 */
export function findActivePaymentOrderReceipt(
  documents: readonly SuspensionDocumentResponseDto[],
  additionalData: Record<string, unknown> | undefined | null,
): SuspensionDocumentResponseDto | null {
  const trackedId = extractAdditionalDataString(
    additionalData,
    'comprobante_pago_documento_id',
  );
  if (trackedId) {
    return documents.find((d) => d.documentId === trackedId) ?? null;
  }
  return null;
}
