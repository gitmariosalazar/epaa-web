/**
 * DTOs de Dominio — Módulo Suspensión de Servicio (Trámite 7: SUSPENSION_SERVICIO)
 * Espejo exacto 1-a-1 de los DTOs del backend (`client-gateway` -> `suspension-process`).
 * Tipado estricto: Zero `any`.
 */

export type SuspensionType = 'TEMPORAL' | 'DEFINITIVA';
export type SuspensionPersonType = 'NATURAL' | 'JURIDICA';

export type SuspensionStatus =
  | 'DRAFT'
  | 'DOCS_SUBMITTED'
  | 'DOCS_REJECTED'
  | 'DOCS_APPROVED'
  | 'PAGO_PENDIENTE'
  | 'PAGO_CONFIRMADO'
  | 'OT_INSTALACION_EMITIDA'
  | 'INSTALACION_EN_PROCESO'
  | 'INSTALACION_COMPLETADA'
  | 'SUMINISTRO_ACTIVO'
  | 'ANULADA';

export type SuspensionChannel =
  | 'WEB_CLIENTES'
  | 'VENTANILLA_PRESENCIAL'
  | 'APP_MOVIL'
  | 'OFICINA_VIRTUAL';

export type SuspensionDocumentValidationDecision = 'APROBADO' | 'RECHAZADO';
export type SuspensionDocumentValidationStatus =
  | 'PENDIENTE'
  | 'APROBADO'
  | 'RECHAZADO';

// ─── Request DTOs ────────────────────────────────────────────────────────────

export interface SubmitSuspensionRequestDto {
  connectionId: string;
  suspensionType: SuspensionType;
  reason: string;
  personType?: SuspensionPersonType;
  address?: string;
  cadastralKey?: string;
  channelCode?: SuspensionChannel;
  observation?: string;
  files?: File[];
  documentTypeCodes?: string[];
  existingDocumentIds?: string[];
  additionalData?: Record<string, unknown>;
}

export interface SuspensionDocumentDecisionDto {
  documentId: string;
  validationStatus: SuspensionDocumentValidationDecision;
  observation?: string;
}

export interface ValidateSuspensionDocumentsRequestDto {
  decisions: SuspensionDocumentDecisionDto[];
  generalComment?: string;
}

export interface ResubmitSuspensionDocumentItemDto {
  replacedDocumentId: string | null;
  file: File;
  documentTypeCode: string;
}

export interface ResubmitSuspensionDocumentsRequestDto {
  items: ResubmitSuspensionDocumentItemDto[];
  observation?: string;
}

export interface UploadSuspensionPaymentReceiptRequestDto {
  file: File;
  paymentReference?: string;
  observation?: string;
}

export interface ValidateSuspensionPaymentReceiptRequestDto {
  decision: SuspensionDocumentValidationDecision;
  observation?: string;
  paymentReference?: string;
  documentId?: string;
}

export interface IssueSuspensionCutOrderRequestDto {
  technicianId?: string | null;
  priorityId?: number;
  scheduledDate?: string | null;
  description?: string;
}

export interface SuspensionTechnicianOptionDto {
  id: string;
  fullName: string;
}

export interface UploadSuspensionFieldEvidenceRequestDto {
  file: File;
  sealNumber?: string;
  cutoffReading?: number | null;
  observation?: string;
  markFieldCompleted?: boolean;
}

export interface AdvanceSuspensionStatusRequestDto {
  targetStatus: SuspensionStatus;
  comment: string;
  rejectionReason?: string;
  paymentReference?: string;
  sealNumber?: string;
  cutoffReading?: number | null;
  extraData?: Record<string, unknown>;
}

export interface ExecuteDirectSuspensionRequestDto {
  connectionId: string;
  suspensionType: SuspensionType;
  reason: string;
  procedureNumber?: string;
  observations?: string;
  requestId?: string;
  documentId?: string;
  documentTypeCode?: string;
  effectiveDate?: string;
  file?: File | null;
  files?: File[];
  documentTypeCodes?: string[];
}

export interface ListSuspensionRequestsQueryDto {
  status?: SuspensionStatus | '';
  suspensionType?: SuspensionType | '';
  connectionId?: string;
  clientId?: string;
  analystId?: string;
  limit?: number;
  offset?: number;
}

export interface ListSuspensionHistoryQueryDto {
  connectionId?: string;
  clientId?: string;
  suspensionType?: SuspensionType | '';
  limit?: number;
  offset?: number;
}

// ─── Response DTOs ───────────────────────────────────────────────────────────

export interface SuspensionRequirementResponseDto {
  requirementId: string;
  requestTypeId: number;
  documentTypeId: number;
  documentTypeCode: string;
  documentTypeName: string;
  description: string;
  requirementType: string;
  isMandatory: boolean;
  cost: number;
  note: string | null;
  order: number;
  allowedExtensions: string[];
  maxSizeMb: number;
}

export interface SuspensionDocumentResponseDto {
  documentId: string;
  documentTypeId: number;
  documentTypeCode: string;
  documentTypeName: string;
  originalName: string;
  storagePath: string;
  mimeType: string;
  fileSizeBytes: number;
  fileHashSha256: string;
  status: string;
  rejectionReason: string | null;
  validatedBy: string | null;
  validatedAt: string | null;
  replacedDocumentId: string | null;
  createdAt: string;
}

export interface SuspensionStatusHistoryResponseDto {
  historyId: string;
  previousStatus: string | null;
  newStatus: string;
  actionUserId: string | null;
  comment: string | null;
  changedAt: string;
}

export interface SuspensionStepperResponseDto {
  stepOrder: number;
  statusCode: string;
  label: string;
  description: string | null;
  isInitial: boolean;
  isTerminal: boolean;
  color: string | null;
  icon: string | null;
}

export interface SuspensionConnectionStatusResponseDto {
  connectionId: string;
  cadastralKey: string;
  propertyCadastralKey: string | null;
  sector: number;
  account: number;
  meterNumber: string | null;
  address: string | null;
  clientId: string;
  clientName: string;
  currentStateId: number;
  currentStateName: string;
  isServiceActive: boolean;
  allowsBilling: boolean;
  allowsReading: boolean;
  canSuspendTemporarily: boolean;
  canSuspendDefinitively: boolean;
  activeRequestNumber: string | null;
}

export interface SuspensionHistoryEntryResponseDto {
  historyId: number;
  connectionId: string;
  clientId: string;
  clientName: string;
  previousStateId: number | null;
  previousStateName: string | null;
  newStateId: number;
  newStateName: string;
  suspensionType: SuspensionType;
  changeDate: string;
  effectiveDate: string;
  reason: string;
  procedureNumber: string | null;
  observations: string | null;
  operatorUserId: string | null;
  operatorUsername: string | null;
  origin: string;
  documentId: string | null;
  documentName: string | null;
  documentStoragePath: string | null;
  documentHashSha256: string | null;
}

export interface PaginatedSuspensionHistoryResponseDto {
  items: SuspensionHistoryEntryResponseDto[];
  total: number;
  limit: number;
  offset: number;
}

export interface SuspensionRequestResponseDto {
  requestId: string;
  requestNumber: string;
  requestTypeId: number;
  connectionId: string | null;
  clientId: string;
  clientName: string | null;
  personType: string;
  suspensionType: SuspensionType;
  reason: string | null;
  status: string;
  channel: string;
  address: string;
  cadastralKey: string | null;
  analystId: string | null;
  rejectionReason: string | null;
  additionalData: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  documents: SuspensionDocumentResponseDto[];
  statusHistory: SuspensionStatusHistoryResponseDto[];
  stepper: SuspensionStepperResponseDto[];
}

export interface PaginatedSuspensionRequestsResponseDto {
  items: SuspensionRequestResponseDto[];
  total: number;
  limit: number;
  offset: number;
}

export interface SubmitSuspensionResponseDto {
  requestId: string;
  requestNumber: string;
  connectionId: string;
  clientId: string;
  suspensionType: SuspensionType;
  status: string;
  analystId: string | null;
  linkedDocumentsCount: number;
}

export interface ValidateSuspensionDocumentsResponseDto {
  success: boolean;
  requestId: string;
  requestNumber: string;
  previousStatus: string;
  newStatus: string;
  statusTransitioned: boolean;
  approvedCount: number;
  rejectedCount: number;
  pendingCount: number;
  validatedDocuments: Array<{
    documentId: string;
    status: string;
    rejectionReason: string | null;
    validatedBy: string;
    validatedAt: string;
  }>;
}

export interface ResubmitSuspensionDocumentsResponseDto {
  success: boolean;
  requestId: string;
  requestNumber: string;
  previousStatus: string;
  newStatus: string;
  transitionedToSubmitted: boolean;
  replacedCount: number;
  addedCount: number;
  remainingRejectedCount: number;
  documents: SuspensionDocumentResponseDto[];
}

export interface UploadSuspensionPaymentReceiptResponseDto {
  success: boolean;
  requestId: string;
  requestNumber: string;
  status: string;
  paymentReference: string | null;
  replacedPreviousReceipt: boolean;
  receiptDocument: SuspensionDocumentResponseDto;
  documents: SuspensionDocumentResponseDto[];
}

export interface ValidateSuspensionPaymentReceiptResponseDto {
  success: boolean;
  requestId: string;
  requestNumber: string;
  previousStatus: string;
  newStatus: string;
  paymentConfirmed: boolean;
  decision: SuspensionDocumentValidationDecision;
  paymentReference: string | null;
  rejectionReason: string | null;
  receiptDocument: SuspensionDocumentResponseDto;
  documents: SuspensionDocumentResponseDto[];
}

export interface IssueSuspensionCutOrderResponseDto {
  success: boolean;
  requestId: string;
  requestNumber: string;
  suspensionType: SuspensionType;
  workOrderId: string;
  workOrderCode: string;
  workOrderStatus: string;
  workTypeId: number;
  workTypeName: string;
  priorityId: number;
  technicianId: string | null;
  scheduledDate: string | null;
  previousStatus: string;
  newStatus: string;
}

export interface UploadSuspensionFieldEvidenceResponseDto {
  success: boolean;
  requestId: string;
  requestNumber: string;
  previousStatus: string;
  newStatus: string;
  transitionedToCompleted: boolean;
  evidenceDocument: SuspensionDocumentResponseDto;
  documents: SuspensionDocumentResponseDto[];
}

export interface AdvanceSuspensionStatusResponseDto {
  requestId: string;
  requestNumber: string;
  connectionId: string | null;
  suspensionType: SuspensionType;
  previousStatus: string;
  newStatus: string;
  suspensionApplied: boolean;
  suspensionRecord: SuspensionHistoryEntryResponseDto | null;
}

export interface UnifiedSuspensionDocumentPreviewDto {
  documento_id?: string;
  nombre_original?: string;
  mime_type?: string;
  downloadUrl?: string;
  storage_path?: string;
}

export interface SuspensionConnectionOptionDto {
  connectionId: string;
  clientId: string;
  clientName: string | null;
  cadastralKey: string;
  meterNumber: string | null;
  sector: string | null;
  account: string | null;
  address: string | null;
  rateName: string | null;
  status: string | null;
}
