import React, { useMemo, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import { Upload } from 'lucide-react';
import type {
  BenefitDocumentResponseDto,
  ResubmitBenefitDocumentItemDto,
} from '../../domain/dto/benefit-process.dto';
import { useBenefitProcessContext } from '../context/BenefitProcessContext';
import { extractBenefitProcessErrorMessage } from '../../infrastructure/mappers/benefit-process-error.helper';
import '../styles/BenefitProcess.css';
import '../styles/BenefitDocumentResubmitModal.css';

interface BenefitDocumentResubmitModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  documents: BenefitDocumentResponseDto[];
  onResubmitSuccess?: () => void;
}

export const BenefitDocumentResubmitModal: React.FC<
  BenefitDocumentResubmitModalProps
> = ({
  isOpen,
  onClose,
  requestId,
  requestNumber,
  documents,
  onResubmitSuccess,
}) => {
    const { resubmitDocumentsUseCase } = useBenefitProcessContext();
    const [selectedFiles, setSelectedFiles] = useState<Record<string, File>>({});
    const [observation, setObservation] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const rejectedDocs = useMemo(
      () => documents.filter((d) => d.status.toUpperCase() === 'RECHAZADO'),
      [documents],
    );

    const handleFileChange = (docId: string, file: File | null) => {
      setSelectedFiles((prev) => {
        const next = { ...prev };
        if (file) {
          next[docId] = file;
        } else {
          delete next[docId];
        }
        return next;
      });
    };

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      const items: ResubmitBenefitDocumentItemDto[] = [];
      for (const doc of rejectedDocs) {
        const file = selectedFiles[doc.documentId];
        if (!file) continue;
        items.push({
          replacedDocumentId: doc.documentId,
          file,
          documentTypeCode: doc.documentTypeCode,
        });
      }

      if (items.length === 0) {
        MessageToastCustom(
          'error',
          'Adjunte al menos un archivo corregido antes de enviar.',
          'Archivo requerido',
        );
        return;
      }

      setIsSubmitting(true);
      try {
        const res = await resubmitDocumentsUseCase.execute(requestId, {
          items,
          observation: observation.trim() || undefined,
        });
        MessageToastCustom(
          'success',
          res.transitionedToSubmitted
            ? 'Documentos corregidos cargados. El trámite volvió a revisión documental.'
            : `Se cargaron ${res.replacedCount} archivo(s). Aún quedan ${res.remainingRejectedCount} rechazado(s).`,
          'Subsanación enviada',
        );
        setSelectedFiles({});
        setObservation('');
        onResubmitSuccess?.();
        onClose();
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          extractBenefitProcessErrorMessage(
            err,
            'No se pudieron reenviar los documentos corregidos.',
          ),
          'Error al subsanar',
        );
      } finally {
        setIsSubmitting(false);
      }
    };

    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`Subsanar Documentos — ${requestNumber}`}
        size="md"
      >
        <form className="bp-stack" onSubmit={(e) => void handleSubmit(e)}>
          {rejectedDocs.length === 0 ? (
            <div className="bp-empty-box">
              No existen documentos rechazados pendientes de subsanación.
            </div>
          ) : (
            rejectedDocs.map((doc) => (
              <div key={doc.documentId} className="bp-resubmit-card">
                <strong className="bp-resubmit-card__title">
                  {doc.documentTypeName}
                </strong>
                <span className="bp-doc-row__reason">
                  Observación: {doc.rejectionReason || 'Documento observado'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) =>
                    handleFileChange(
                      doc.documentId,
                      e.target.files?.[0] ?? null,
                    )
                  }
                />
              </div>
            ))
          )}

          <div className="bp-field">
            <label className="bp-field__label">
              Observación de corrección (opcional)
            </label>
            <textarea
              className="bp-textarea"
              rows={2}
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
              placeholder="Detalle de la corrección realizada..."
            />
          </div>

          <div className="bp-resubmit-modal__actions">
            <Button
              type="button"
              variant="dashed"
              size="xs"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="xs"
              disabled={isSubmitting || rejectedDocs.length === 0}
              leftIcon={<Upload size={14} />}
            >
              {isSubmitting ? 'Enviando...' : 'Enviar Documentos Corregidos'}
            </Button>
          </div>
        </form>
      </Modal>
    );
  };
