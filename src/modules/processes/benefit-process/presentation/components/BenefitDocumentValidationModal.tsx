/**
 * BenefitDocumentValidationModal
 *
 * Clean Architecture & SOLID:
 * - SRP: Thin module adapter bridging BenefitProcess use cases + DTOs to the
 *        shared DocumentValidationModal workbench.
 * - DIP: Consumes ValidateBenefitDocumentsUseCase and GetBenefitDocumentPreviewUseCase
 *        through useBenefitProcessContext() — never depends on concrete repositories.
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
  BenefitDocumentDecisionDto,
  BenefitDocumentResponseDto
} from '../../domain/dto/benefit-process.dto';
import { useBenefitProcessContext } from '../context/BenefitProcessContext';
import {
  formatBenefitFileSize,
  QUICK_BENEFIT_REJECTION_REASONS
} from '../config/benefitProcessConfig';
import { extractBenefitProcessErrorMessage } from '../../infrastructure/mappers/benefit-process-error.helper';

export interface BenefitDocumentValidationModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  documents: BenefitDocumentResponseDto[];
  canValidate: boolean;
  initialDocumentId?: string;
  onValidationSuccess?: () => void;
}

function mapBenefitDocumentToItem(
  doc: BenefitDocumentResponseDto
): ValidationDocumentItem {
  return {
    id: doc.documentId,
    title: doc.documentTypeName,
    fileName: doc.originalName,
    fileSizeLabel: formatBenefitFileSize(doc.fileSizeBytes),
    mimeType: doc.mimeType,
    status: doc.status,
    observation: doc.rejectionReason
  };
}

export const BenefitDocumentValidationModal: React.FC<
  BenefitDocumentValidationModalProps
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
    useBenefitProcessContext();

  const mappedDocuments = useMemo<ValidationDocumentItem[]>(
    () => documents.map(mapBenefitDocumentToItem),
    [documents]
  );

  const resolvePreview = useCallback(
    async (doc: ValidationDocumentItem): Promise<DocumentPreviewSource> => {
      try {
        const res = await getDocumentPreviewUseCase.execute(doc.id);
        return {
          url: res.downloadUrl ?? null,
          mimeType: res.mime_type || doc.mimeType || null,
          error: res.downloadUrl
            ? null
            : 'No se pudo cargar la vista previa del archivo.'
        };
      } catch (err: unknown) {
        return {
          url: null,
          mimeType: doc.mimeType ?? null,
          error: extractBenefitProcessErrorMessage(
            err,
            'No se pudo cargar la vista previa del archivo.'
          )
        };
      }
    },
    [getDocumentPreviewUseCase]
  );

  const handleSubmitValidation = useCallback(
    async (payload: DocumentValidationSubmitPayload): Promise<void> => {
      const decisions: BenefitDocumentDecisionDto[] = payload.decisions.map(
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
          'success',
          res.statusTransitioned
            ? `Expediente validado. La solicitud pasó a ${res.newStatus}.`
            : 'Decisiones documentales guardadas.',
          'Validación guardada'
        );
        onValidationSuccess?.();
        onClose();
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          extractBenefitProcessErrorMessage(
            err,
            'No se pudo guardar la validación documental.'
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
      quickObservations={QUICK_BENEFIT_REJECTION_REASONS}
      allowApproveAll={true}
      showGeneralComment={true}
      generalCommentLabel="Observación general (opcional)"
      generalCommentPlaceholder="Comentario de auditoría para el expediente..."
      requireAllDecided={false}
      clearObservationOnApprove={true}
      resolvePreview={resolvePreview}
      onSubmitValidation={handleSubmitValidation}
    />
  );
};
