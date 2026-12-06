/**
 * OwnerDocumentValidationModal
 *
 * Clean Architecture & SOLID:
 * - SRP: Thin module adapter bridging OwnerProcess use cases + DTOs to the
 *        shared DocumentValidationModal workbench.
 * - DIP: Consumes ValidateOwnerChangeDocumentsUseCase and
 *        GetUnifiedDocumentPreviewUseCase through useOwnerProcessContext().
 * - Zero `any`: Strictly typed end-to-end.
 */
import React, { useCallback, useMemo } from 'react';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import {
  DocumentValidationModal,
  type DocumentPreviewSource,
  type DocumentValidationSubmitPayload,
  type ValidationDocumentItem
} from '@/shared/presentation/components/DocumentValidationModal';
import type {
  OwnerDocumentDecisionDto,
  OwnerDocumentResponseDto
} from '../../domain/dto/owner-process.dto';
import { useOwnerProcessContext } from '../context/OwnerProcessContext';
import {
  formatFileSize,
  QUICK_OWNER_REJECTION_OBSERVATIONS
} from '../config/ownerProcessConfig';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';

export interface OwnerDocumentValidationModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  documents: OwnerDocumentResponseDto[];
  canValidate: boolean;
  initialDocumentId?: string;
  onValidationSuccess?: () => void;
}

function mapOwnerDocumentToItem(
  doc: OwnerDocumentResponseDto
): ValidationDocumentItem {
  return {
    id: doc.documentId,
    code: doc.documentTypeCode,
    title: doc.documentTypeName,
    fileName: doc.originalName,
    fileSizeLabel: formatFileSize(doc.fileSizeBytes),
    mimeType: doc.mimeType,
    status: doc.status,
    observation: doc.rejectionReason
  };
}

export const OwnerDocumentValidationModal: React.FC<
  OwnerDocumentValidationModalProps
> = ({
  isOpen,
  onClose,
  requestId,
  requestNumber,
  documents,
  canValidate,
  initialDocumentId,
  onValidationSuccess
}) => {
  const { validateDocumentsUseCase, getUnifiedDocumentPreviewUseCase } =
    useOwnerProcessContext();

  const mappedDocuments = useMemo<ValidationDocumentItem[]>(
    () => documents.map(mapOwnerDocumentToItem),
    [documents]
  );

  const resolvePreview = useCallback(
    async (doc: ValidationDocumentItem): Promise<DocumentPreviewSource> => {
      try {
        const meta = await getUnifiedDocumentPreviewUseCase.execute(doc.id);
        return {
          url: meta.downloadUrl ?? null,
          mimeType: meta.mime_type || doc.mimeType || null,
          error: meta.downloadUrl
            ? null
            : 'El servicio de documentos no retornó URL de vista previa.'
        };
      } catch (err: unknown) {
        return {
          url: null,
          mimeType: doc.mimeType ?? null,
          error: extractOwnerProcessErrorMessage(
            err,
            'No se pudo obtener la vista previa del documento.'
          )
        };
      }
    },
    [getUnifiedDocumentPreviewUseCase]
  );

  const handleSubmitValidation = useCallback(
    async (payload: DocumentValidationSubmitPayload): Promise<void> => {
      const decisions: OwnerDocumentDecisionDto[] = payload.allDecisions.map(
        (decision) => ({
          documentId: decision.documentId,
          validationStatus: decision.validationStatus,
          observation:
            decision.validationStatus === 'RECHAZADO'
              ? decision.observation
              : undefined
        })
      );

      try {
        const res = await validateDocumentsUseCase.execute(requestId, {
          decisions,
          generalComment: payload.generalComment
        });

        MessageToastCustom(
          'success',
          res.statusChanged
            ? `Expediente validado. Estado actualizado a ${res.newStatus}.`
            : 'Decisiones documentales registradas correctamente.',
          'Validación documental'
        );
        onValidationSuccess?.();
        onClose();
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          extractOwnerProcessErrorMessage(
            err,
            'Error al guardar la validación documental.'
          ),
          'Error de validación'
        );
      }
    },
    [validateDocumentsUseCase, requestId, onValidationSuccess, onClose]
  );

  return (
    <DocumentValidationModal
      isOpen={isOpen}
      onClose={onClose}
      title={canValidate ? 'Validar Expediente' : 'Expediente Documental'}
      subtitle={requestNumber}
      headerColor="indigo"
      documents={mappedDocuments}
      canValidate={canValidate}
      initialDocumentId={initialDocumentId}
      quickObservations={QUICK_OWNER_REJECTION_OBSERVATIONS}
      allowApproveAll={true}
      allowPendingOption={true}
      includePendingInSubmit={true}
      showStatusCounts={true}
      showGeneralComment={true}
      generalCommentLabel="Comentario general de revisión (opcional)"
      generalCommentPlaceholder="Nota general para el historial de la solicitud..."
      requireAllDecided={false}
      clearObservationOnApprove={true}
      resolvePreview={resolvePreview}
      onSubmitValidation={handleSubmitValidation}
    />
  );
};
