import type {
  OwnerChangeChannel,
  OwnerChangeStatus,
  OwnerPersonType,
} from '../../domain/dto/owner-process.dto';

export interface OwnerStatusVisualConfig {
  code: OwnerChangeStatus;
  label: string;
  shortLabel: string;
  description: string;
  color: string;
  bg: string;
  border: string;
  isTerminal: boolean;
}

export const OWNER_STATUS_CONFIG: Readonly<
  Record<OwnerChangeStatus, OwnerStatusVisualConfig>
> = {
  DRAFT: {
    code: 'DRAFT',
    label: 'Borrador',
    shortLabel: 'Borrador',
    description: 'Solicitud en preparación inicial',
    color: '#64748b',
    bg: 'rgba(100, 116, 139, 0.12)',
    border: 'rgba(100, 116, 139, 0.30)',
    isTerminal: false,
  },
  DOCS_SUBMITTED: {
    code: 'DOCS_SUBMITTED',
    label: 'En Revisión Documental',
    shortLabel: 'Enviada',
    description: 'Expediente enviado y pendiente de validación por analista',
    color: '#2563eb',
    bg: 'rgba(37, 99, 235, 0.12)',
    border: 'rgba(37, 99, 235, 0.30)',
    isTerminal: false,
  },
  DOCS_REJECTED: {
    code: 'DOCS_REJECTED',
    label: 'Documentos Observados',
    shortLabel: 'Rechazada',
    description:
      'Uno o más documentos fueron rechazados; requiere subsanación y reenvío',
    color: '#dc2626',
    bg: 'rgba(220, 38, 38, 0.12)',
    border: 'rgba(220, 38, 38, 0.30)',
    isTerminal: false,
  },
  DOCS_APPROVED: {
    code: 'DOCS_APPROVED',
    label: 'Expediente Aprobado',
    shortLabel: 'Docs Aprobados',
    description:
      'Documentación legal conforme; lista para cobro de formulario o traspaso',
    color: '#059669',
    bg: 'rgba(5, 150, 105, 0.12)',
    border: 'rgba(5, 150, 105, 0.30)',
    isTerminal: false,
  },
  PAGO_PENDIENTE: {
    code: 'PAGO_PENDIENTE',
    label: 'Pago Pendiente',
    shortLabel: 'Pago Pendiente',
    description: 'Orden de pago emitida ($3 PN / $5 PJ); esperando recaudación',
    color: '#d97706',
    bg: 'rgba(217, 119, 6, 0.12)',
    border: 'rgba(217, 119, 6, 0.30)',
    isTerminal: false,
  },
  PAGO_CONFIRMADO: {
    code: 'PAGO_CONFIRMADO',
    label: 'Pago Confirmado',
    shortLabel: 'Pago Confirmado',
    description: 'Recaudación confirmada; lista para finalizar y transferir titularidad',
    color: '#0891b2',
    bg: 'rgba(8, 145, 178, 0.12)',
    border: 'rgba(8, 145, 178, 0.30)',
    isTerminal: false,
  },
  SUMINISTRO_ACTIVO: {
    code: 'SUMINISTRO_ACTIVO',
    label: 'Titularidad Transferida',
    shortLabel: 'Completada',
    description:
      'Trámite finalizado: titular actualizado en acometida y Kardex histórico',
    color: '#16a34a',
    bg: 'rgba(22, 163, 74, 0.14)',
    border: 'rgba(22, 163, 74, 0.35)',
    isTerminal: true,
  },
  ANULADA: {
    code: 'ANULADA',
    label: 'Anulada',
    shortLabel: 'Anulada',
    description: 'Solicitud anulada sin afectar al titular vigente',
    color: '#6b7280',
    bg: 'rgba(107, 114, 128, 0.14)',
    border: 'rgba(107, 114, 128, 0.30)',
    isTerminal: true,
  },
};

export function getOwnerStatusConfig(status: string): OwnerStatusVisualConfig {
  const key = (status || '').toUpperCase() as OwnerChangeStatus;
  return OWNER_STATUS_CONFIG[key] ?? OWNER_STATUS_CONFIG.DRAFT;
}

export interface OwnerDocumentStatusVisualConfig {
  label: string;
  color: string;
  bg: string;
}

export const OWNER_DOC_STATUS_CONFIG: Readonly<
  Record<string, OwnerDocumentStatusVisualConfig>
> = {
  CARGADO: {
    label: 'Pendiente revisión',
    color: '#d97706',
    bg: 'rgba(217, 119, 6, 0.12)',
  },
  EN_VALIDACION: {
    label: 'En validación',
    color: '#2563eb',
    bg: 'rgba(37, 99, 235, 0.12)',
  },
  PENDIENTE: {
    label: 'Pendiente',
    color: '#d97706',
    bg: 'rgba(217, 119, 6, 0.12)',
  },
  APROBADO: {
    label: 'Aprobado',
    color: '#059669',
    bg: 'rgba(5, 150, 105, 0.12)',
  },
  RECHAZADO: {
    label: 'Rechazado',
    color: '#dc2626',
    bg: 'rgba(220, 38, 38, 0.12)',
  },
  EXPIRADO: {
    label: 'Expirado',
    color: '#6b7280',
    bg: 'rgba(107, 114, 128, 0.12)',
  },
};

export function getOwnerDocumentStatusConfig(
  status: string,
): OwnerDocumentStatusVisualConfig {
  const key = (status || '').toUpperCase();
  return (
    OWNER_DOC_STATUS_CONFIG[key] ?? {
      label: status || 'Desconocido',
      color: '#64748b',
      bg: 'rgba(100, 116, 139, 0.12)',
    }
  );
}

export const OWNER_PERSON_TYPE_LABELS: Readonly<
  Record<OwnerPersonType, string>
> = {
  NATURAL: 'Persona Natural',
  JURIDICA: 'Persona Jurídica',
};

export const OWNER_CHANNEL_LABELS: Readonly<
  Record<OwnerChangeChannel, string>
> = {
  VENTANILLA_PRESENCIAL: 'Ventanilla Presencial',
  WEB_CLIENTES: 'Portal Web Clientes',
  APP_MOVIL: 'Aplicación Móvil',
  OFICINA_VIRTUAL: 'Oficina Virtual',
};

export const QUICK_OWNER_REJECTION_OBSERVATIONS: readonly string[] = [
  'Escritura pública ilegible o incompleta (falta razón de inscripción)',
  'Cédula o papeleta de votación borrosa o caducada',
  'Planilla de agua no corresponde a la última factura cancelada',
  'Comprobante de impuesto predial no corresponde al año vigente',
  'Nombramiento de Representante Legal caducado o sin inscripción mercantil',
  'Formulario oficial sin firma del nuevo titular',
  'Los datos del predio no coinciden con la acometida solicitada',
];

export function formatOwnerDate(value: string | null | undefined): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString('es-EC', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '—';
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
  if (typeof val === 'string' && val.trim()) return val.trim();
  if (typeof val === 'number' && Number.isFinite(val)) return String(val);
  return null;
}
