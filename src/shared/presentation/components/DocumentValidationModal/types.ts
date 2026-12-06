/**
 * Shared DocumentValidationModal domain-agnostic contracts.
 *
 * Clean Architecture: Presentation-layer ports & DTOs free of any module-specific
 * dependencies (no imports from solicitudes, benefit-process, or suspension).
 * SOLID (ISP & DIP): Narrow, cohesive interfaces with zero `any`.
 */
import type { ModalProps } from '../Modal/Modal';

export type DocumentValidationHeaderColor = NonNullable<
  ModalProps['headerColor']
>;

export type DocumentValidationStatus = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';
export type DocumentValidationDecisionStatus = 'APROBADO' | 'RECHAZADO';

export interface ValidationDocumentItem {
  id: string;
  code?: string;
  title: string;
  fileName: string;
  fileSizeLabel?: string;
  mimeType?: string | null;
  status: string;
  observation: string | null;
}

export interface DocumentDecisionDraft {
  status: DocumentValidationStatus;
  observation: string;
}

export interface DocumentValidationStatusCounts {
  approved: number;
  rejected: number;
  pending: number;
}

export interface DocumentValidationDecisionInput {
  documentId: string;
  validationStatus: DocumentValidationDecisionStatus;
  observation?: string;
}

export interface DocumentValidationFullDecisionInput {
  documentId: string;
  validationStatus: DocumentValidationStatus;
  observation?: string;
}

export interface DocumentValidationSubmitPayload {
  /** Only decided documents (`APROBADO` | `RECHAZADO`). */
  decisions: DocumentValidationDecisionInput[];
  /** Complete snapshot of all documents, including `PENDIENTE`. */
  allDecisions: DocumentValidationFullDecisionInput[];
  generalComment?: string;
}

export interface DocumentPreviewSource {
  url: string | null;
  mimeType: string | null;
  error?: string | null;
}

export type DocumentPreviewResolver = (
  document: ValidationDocumentItem
) => Promise<DocumentPreviewSource>;

export type DocumentValidationSubmitHandler = (
  payload: DocumentValidationSubmitPayload
) => Promise<void>;

export interface DocumentValidationModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  headerColor?: DocumentValidationHeaderColor;
  documents: readonly ValidationDocumentItem[];
  canValidate: boolean;
  initialDocumentId?: string;
  quickObservations?: readonly string[];
  allowApproveAll?: boolean;
  allowPendingOption?: boolean;
  includePendingInSubmit?: boolean;
  showStatusCounts?: boolean;
  showGeneralComment?: boolean;
  generalCommentLabel?: string;
  generalCommentPlaceholder?: string;
  requireAllDecided?: boolean;
  clearObservationOnApprove?: boolean;
  resolvePreview: DocumentPreviewResolver;
  onSubmitValidation: DocumentValidationSubmitHandler;
}
