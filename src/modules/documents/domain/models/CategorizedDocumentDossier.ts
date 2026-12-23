/**
 * Domain Models — Expediente Documental Categorizado (epaa-web)
 *
 * Immutable mirror of the dedicated backend endpoint
 * `GET /connection-documents/solicitud/:solicitudIdOrNumber/expediente`.
 * Zero `any`.
 */

export type DocumentCategoryCode =
  | 'REQUISITOS_INICIALES'
  | 'PAGOS_INSPECCION'
  | 'INSPECCION_TECNICA'
  | 'CONTRATOS_SERVICIO'
  | 'INSTALACION_CAMPO';

export type UnifiedDocumentStatus =
  | 'APROBADO'
  | 'FIRMADO_COMPLETO'
  | 'FIRMADO_PARCIAL'
  | 'GENERADO'
  | 'EN_REVISION'
  | 'PENDIENTE'
  | 'OBSERVADO'
  | 'RECHAZADO'
  | 'FALTANTE';

export type DocumentSourceEntity =
  | 'DOCUMENTO_ADJUNTO'
  | 'FACTURA_INSPECCION'
  | 'INFORME_INSPECCION'
  | 'CONTRATO_SERVICIO'
  | 'INFORME_INSTALACION';

export interface DossierStatusSummary {
  readonly total: number;
  readonly available: number;
  readonly approved: number;
  readonly pending: number;
  readonly inReview: number;
  readonly observed: number;
  readonly rejected: number;
  readonly missing: number;
  readonly completionPercentage: number;
}

export interface DossierDocumentItem {
  readonly id: string;
  readonly category: DocumentCategoryCode;
  readonly documentCode: string;
  readonly title: string;
  readonly subtitle: string | null;
  readonly fileName: string | null;
  readonly fileUrl: string | null;
  readonly mimeType: string | null;
  readonly sizeInBytes: number | null;
  readonly phaseLabel: string;
  readonly rawStatus: string;
  readonly status: UnifiedDocumentStatus;
  readonly statusLabel: string;
  readonly observation: string | null;
  readonly uploadedAt: string | null;
  readonly validatedAt: string | null;
  readonly isRequired: boolean;
  readonly sourceEntity: DocumentSourceEntity;
  readonly sourceEntityId: string | null;
}

export interface DossierCategoryGroup {
  readonly code: DocumentCategoryCode;
  readonly title: string;
  readonly description: string;
  readonly phaseRange: string;
  readonly order: number;
  readonly counts: DossierStatusSummary;
  readonly documents: readonly DossierDocumentItem[];
}

export interface CategorizedDocumentDossier {
  readonly solicitudId: string;
  readonly numeroSolicitud: string;
  readonly estadoSolicitud: string;
  readonly tipoAcometida: string;
  readonly clienteId: string;
  readonly generatedAt: string;
  readonly summary: DossierStatusSummary;
  readonly categories: readonly DossierCategoryGroup[];
}
