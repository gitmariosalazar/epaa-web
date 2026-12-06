/**
 * SuspensionDocumentValidationModal
 *
 * Clean Architecture & SOLID:
 * - SRP: Thin module adapter bridging SuspensionProcess use cases + DTOs to the
 *        shared DocumentValidationModal workbench.
 * - DIP: Consumes ValidateSuspensionDocumentsUseCase and GetSuspensionDocumentPreviewUseCase
 *        through useSuspensionProcessContext() — never depends on concrete repositories.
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
  SuspensionDocumentDecisionDto,
  SuspensionDocumentResponseDto
} from '../../domain/dto/suspension-process.dto';
import { useSuspensionProcessContext } from '../context/SuspensionProcessContext';
import {
  formatFileSize,
  QUICK_SUSPENSION_REJECTION_REASONS
} from '../config/suspensionProcessConfig';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';

export interface SuspensionDocumentValidationModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  documents: SuspensionDocumentResponseDto[];
  canValidate: boolean;
  initialDocumentId?: string;
  onValidationSuccess?: () => void;
}

function mapSuspensionDocumentToItem(
  doc: SuspensionDocumentResponseDto
): ValidationDocumentItem {
  return {
    id: doc.documentId,
    title: doc.documentTypeName,
    fileName: doc.originalName,
    fileSizeLabel: formatFileSize(doc.fileSizeBytes),
    mimeType: doc.mimeType,
    status: doc.status,
    observation: doc.rejectionReason
  };
}

export const SuspensionDocumentValidationModal: React.FC<
  SuspensionDocumentValidationModalProps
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
  const { validateDocumentsUseCase, getDocumentPreviewUseCase } =
    useSuspensionProcessContext();

  const mappedDocuments = useMemo<ValidationDocumentItem[]>(
    () => documents.map(mapSuspensionDocumentToItem),
    [documents]
  );

  const resolvePreview = useCallback(
    async (doc: ValidationDocumentItem): Promise<DocumentPreviewSource> => {
      try {
        const meta = await getDocumentPreviewUseCase.execute(doc.id);
        return {
          url: meta.downloadUrl ?? null,
          mimeType: meta.mime_type || doc.mimeType || null,
          error: meta.downloadUrl ? null : 'No se obtuvo URL de vista previa.'
        };
      } catch (err: unknown) {
        return {
          url: null,
          mimeType: doc.mimeType ?? null,
          error: extractSuspensionProcessErrorMessage(
            err,
            'No se pudo obtener la vista previa del documento.'
          )
        };
      }
    },
    [getDocumentPreviewUseCase]
  );

  const handleSubmitValidation = useCallback(
    async (payload: DocumentValidationSubmitPayload): Promise<void> => {
      const decisions: SuspensionDocumentDecisionDto[] = payload.decisions.map(
        (decision) => ({
          documentId: decision.documentId,
          validationStatus: decision.validationStatus,
          observation: decision.observation
        })
      );

      try {
        const res = await validateDocumentsUseCase.execute(requestId, {
          decisions,
          generalComment: payload.generalComment
        });

        MessageToastCustom(
          res.newStatus === 'DOCS_REJECTED' ? 'warning' : 'success',
          res.statusTransitioned
            ? `Validación completada. Estado actualizado a ${res.newStatus}.`
            : 'Decisiones guardadas parcialmente.',
          'Validación registrada'
        );
        onValidationSuccess?.();
        onClose();
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          extractSuspensionProcessErrorMessage(
            err,
            'No se pudo guardar la validación documental.'
          ),
          'Error al validar'
        );
      }
    },
    [validateDocumentsUseCase, requestId, onValidationSuccess, onClose]
  );

  return (
    <DocumentValidationModal
      isOpen={isOpen}
      onClose={onClose}
      title={canValidate ? 'Validar Expediente' : 'Visor de Documentos'}
      subtitle={requestNumber}
      headerColor="indigo"
      documents={mappedDocuments}
      canValidate={canValidate}
      initialDocumentId={initialDocumentId}
      quickObservations={QUICK_SUSPENSION_REJECTION_REASONS}
      allowApproveAll={true}
      showGeneralComment={true}
      generalCommentLabel="Comentario general de auditoría (opcional)"
      generalCommentPlaceholder="Ej. Cuenta sin mora, documentación conforme..."
      requireAllDecided={false}
      clearObservationOnApprove={false}
      resolvePreview={resolvePreview}
      onSubmitValidation={handleSubmitValidation}
    />
  );
};
