import React, { useEffect, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import { AlertTriangle, Upload } from 'lucide-react';
import type {
  ResubmitSuspensionDocumentItemDto,
  SuspensionDocumentResponseDto,
} from '../../domain/dto/suspension-process.dto';
import { useSuspensionProcessContext } from '../context/SuspensionProcessContext';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';

interface SuspensionDocumentResubmitModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  documents: SuspensionDocumentResponseDto[];
  onResubmitSuccess?: () => void;
}

export const SuspensionDocumentResubmitModal: React.FC<
  SuspensionDocumentResubmitModalProps
> = ({
  isOpen,
  onClose,
  requestId,
  requestNumber,
  documents,
  onResubmitSuccess,
}) => {
    const { resubmitDocumentsUseCase } = useSuspensionProcessContext();
    const rejectedDocs = documents.filter(
      (d) => d.status.toUpperCase() === 'RECHAZADO',
    );

    const [filesByDocId, setFilesByDocId] = useState<Record<string, File>>({});
    const [observation, setObservation] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
      if (!isOpen) return;
      setFilesByDocId({});
      setObservation('');
    }, [isOpen]);

    const handleSubmit = async () => {
      const items: ResubmitSuspensionDocumentItemDto[] = [];
      for (const doc of rejectedDocs) {
        const f = filesByDocId[doc.documentId];
        if (f) {
          items.push({
            replacedDocumentId: doc.documentId,
            file: f,
            documentTypeCode: doc.documentTypeCode,
          });
        }
      }

      if (items.length === 0) {
        MessageToastCustom(
          'warning',
          'Adjunte al menos un archivo corregido.',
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
            ? 'Documentos corregidos cargados. La solicitud volvió a revisión documental.'
            : `Subsanación parcial guardada. Quedan ${res.remainingRejectedCount} documento(s) rechazado(s).`,
          'Subsanación enviada',
        );
        onResubmitSuccess?.();
        onClose();
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          extractSuspensionProcessErrorMessage(
            err,
            'No se pudieron reenviar los documentos.',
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
        title={`Subsanar Documentos Rechazados — ${requestNumber}`}
        size="lg"
      >
        <div className="sp-stack">
          {rejectedDocs.length === 0 ? (
            <div className="sp-empty-box">
              No existen documentos rechazados pendientes en este expediente.
            </div>
          ) : (
            rejectedDocs.map((doc) => {
              const chosen = filesByDocId[doc.documentId];
              return (
                <div key={doc.documentId} className="sp-resubmit-card">
                  <div className="sp-doc-row__title">
                    <span>{doc.documentTypeName}</span>
                    <span className="sp-pill sp-pill--danger">RECHAZADO</span>
                  </div>
                  {doc.rejectionReason && (
                    <div className="sp-alert sp-alert--danger">
                      <div className="sp-alert__content">
                        <AlertTriangle size={14} />
                        <span>{doc.rejectionReason}</span>
                      </div>
                    </div>
                  )}
                  <div className="sp-search-row">
                    <label className="sp-file-drop">
                      <Upload size={14} />
                      <span>
                        {chosen
                          ? `Listo: ${chosen.name} (${(chosen.size / 1024).toFixed(1)} KB)`
                          : 'Seleccionar archivo corregido'}
                      </span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          setFilesByDocId((prev) => ({
                            ...prev,
                            [doc.documentId]: f,
                          }));
                        }}
                      />
                    </label>
                    {chosen && (
                      <Button
                        size="xs"
                        variant="dashed"
                        onClick={() =>
                          setFilesByDocId((prev) => {
                            const next = { ...prev };
                            delete next[doc.documentId];
                            return next;
                          })
                        }
                      >
                        Quitar
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          )}

          <div>
            <label className="sp-field-label">Observación (opcional)</label>
            <textarea
              className="sp-textarea"
              rows={2}
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
              placeholder="Nota sobre las correcciones cargadas..."
            />
          </div>

          <div className="sp-modal-footer">
            <Button
              size="xs"
              variant="dashed"
              disabled={isSubmitting}
              onClick={onClose}
            >
              Cancelar
            </Button>
            <Button
              size="xs"
              variant="dashed"
              isLoading={isSubmitting}
              disabled={Object.keys(filesByDocId).length === 0}
              onClick={() => void handleSubmit()}
              leftIcon={<Upload size={14} />}
            >
              Enviar correcciones
            </Button>
          </div>
        </div>
      </Modal>
    );
  };
