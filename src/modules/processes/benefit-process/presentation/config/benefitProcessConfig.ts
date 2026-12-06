import type {
  BenefitChannel,
  BenefitRecordStatus,
  BenefitStatus,
  BenefitType
} from '../../domain/dto/benefit-process.dto';

export interface BenefitStatusVisualConfig {
  label: string;
  shortLabel: string;
  color: string;
  bgColor: string;
  description: string;
}

export const BENEFIT_STATUS_CONFIG: Record<
  BenefitStatus,
  BenefitStatusVisualConfig
> = {
  DRAFT: {
    label: 'Borrador',
    shortLabel: 'Borrador',
    color: '#64748b',
    bgColor: 'rgba(100, 116, 139, 0.14)',
    description: 'Solicitud iniciada pendiente de envío.'
  },
  DOCS_SUBMITTED: {
    label: 'Expediente Social Enviado',
    shortLabel: 'En Revisión',
    color: '#2563eb',
    bgColor: 'rgba(37, 99, 235, 0.14)',
    description: 'Expediente recibido y pendiente de verificación documental.'
  },
  DOCS_REJECTED: {
    label: 'Documentos Observados',
    shortLabel: 'Observada',
    color: '#dc2626',
    bgColor: 'rgba(220, 38, 38, 0.14)',
    description: 'Uno o más requisitos requieren corrección o reemplazo.'
  },
  DOCS_APPROVED: {
    label: 'Derecho Validado',
    shortLabel: 'Validada',
    color: '#0891b2',
    bgColor: 'rgba(8, 145, 178, 0.14)',
    description:
      'Documentación y derecho aprobados; lista para activar el beneficio en catastro.'
  },
  SUMINISTRO_ACTIVO: {
    label: 'Beneficio Activo',
    shortLabel: 'Activo',
    color: '#059669',
    bgColor: 'rgba(5, 150, 105, 0.16)',
    description:
      'Beneficio insertado en public.acometida_beneficio y expediente archivado en la acometida.'
  },
  ANULADA: {
    label: 'Trámite Anulado',
    shortLabel: 'Anulada',
    color: '#6b7280',
    bgColor: 'rgba(107, 114, 128, 0.16)',
    description: 'Trámite cancelado sin aplicar descuento.'
  }
};

export interface BenefitTypeVisualConfig {
  label: string;
  shortLabel: string;
  requestTypeId: number;
  lawReference: string;
  costUsd: number;
  color: string;
  bgColor: string;
  summary: string;
}

export const BENEFIT_TYPE_CONFIG: Record<BenefitType, BenefitTypeVisualConfig> =
  {
    TERCERA_EDAD: {
      label: 'Tercera Edad (Adulto Mayor 65+)',
      shortLabel: 'Tercera Edad',
      requestTypeId: 5,
      lawReference:
        'LOPAM Art. 73 · Exoneración 50% al Valor del Servicio de Agua Potable',
      costUsd: 1.0,
      color: '#059669',
      bgColor: 'rgba(16, 185, 129, 0.14)',
      summary:
        'Copia de cédula (65+ años), última planilla pagada y formulario de descuento ($1.00).'
    },
    DISCAPACIDAD: {
      label: 'Personas con Discapacidad',
      shortLabel: 'Discapacidad',
      requestTypeId: 6,
      lawReference:
        'LOD Art. 79 · Descuento proporcional CONADIS/MSP (50% al Valor del Servicio de Agua Potable)',
      costUsd: 1.0,
      color: '#7c3aed',
      bgColor: 'rgba(139, 92, 246, 0.14)',
      summary:
        'Copia de cédula, Carnet CONADIS/MSP, última planilla pagada y formulario de descuento ($1.00).'
    }
  };

export const BENEFIT_RECORD_STATUS_CONFIG: Record<
  BenefitRecordStatus,
  { label: string; color: string; bgColor: string }
> = {
  ACTIVO: {
    label: 'ACTIVO',
    color: '#059669',
    bgColor: 'rgba(5, 150, 105, 0.16)'
  },
  REVOCADO: {
    label: 'REVOCADO',
    color: '#dc2626',
    bgColor: 'rgba(220, 38, 38, 0.14)'
  },
  VENCIDO: {
    label: 'VENCIDO',
    color: '#d97706',
    bgColor: 'rgba(217, 119, 6, 0.14)'
  }
};

export const BENEFIT_CHANNEL_LABELS: Record<BenefitChannel, string> = {
  WEB_CLIENTES: 'Portal Ciudadano',
  VENTANILLA_PRESENCIAL: 'Ventanilla Presencial',
  APP_MOVIL: 'App Móvil',
  OFICINA_VIRTUAL: 'Oficina Virtual'
};

export const QUICK_BENEFIT_REJECTION_REASONS: readonly string[] = [
  'Documento ilegible, borroso o incompleto',
  'Cédula no legible o los datos no coinciden con el beneficiario',
  'Carnet CONADIS/MSP vencido o porcentaje de discapacidad ilegible',
  'Última planilla de agua no corresponde al mes vigente o mantiene mora',
  'Formulario de descuento sin firma del titular o incompleto',
  'Tipo de documento incorrecto para el requisito solicitado'
];

export function getBenefitStatusConfig(
  status: string
): BenefitStatusVisualConfig {
  const normalized = status?.toUpperCase() as BenefitStatus;
  return (
    BENEFIT_STATUS_CONFIG[normalized] ?? {
      label: status || 'Desconocido',
      shortLabel: status || 'N/D',
      color: '#64748b',
      bgColor: 'rgba(100, 116, 139, 0.14)',
      description: ''
    }
  );
}

export function formatBenefitDate(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('es-EC', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function formatBenefitOnlyDate(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('es-EC', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
}

export function formatBenefitFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
