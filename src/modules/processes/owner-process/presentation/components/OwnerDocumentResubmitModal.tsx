import React, { useMemo, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import { Upload, AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import type {
  OwnerDocumentResponseDto,
  ResubmitOwnerDocumentItemDto,
} from '../../domain/dto/owner-process.dto';
import { useOwnerProcessContext } from '../context/OwnerProcessContext';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';

interface OwnerDocumentResubmitModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  documents: OwnerDocumentResponseDto[];
  onResubmitSuccess?: () => void;
}

/**
 * Modal de subsanación para reemplazar documentos en estado RECHAZADO.
 * Al reemplazar todos los rechazados, el backend retorna automáticamente a DOCS_SUBMITTED.
 */
export const OwnerDocumentResubmitModal: React.FC<
  OwnerDocumentResubmitModalProps
> = ({
  isOpen,
  onClose,
  requestId,
  requestNumber,
  documents,
  onResubmitSuccess,
}) => {
    const { resubmitDocumentsUseCase } = useOwnerProcessContext();

    const rejectedDocs = useMemo(
      () => documents.filter((d) => d.status.toUpperCase() === 'RECHAZADO'),
      [documents],
    );

    const [selectedFiles, setSelectedFiles] = useState<Record<string, File>>({});
    const [observation, setObservation] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleFileChange = (documentId: string, file: File | null) => {
      setSelectedFiles((prev) => {
        const next = { ...prev };
        if (file) {
          next[documentId] = file;
        } else {
          delete next[documentId];
        }
        return next;
      });
    };

    const handleSubmit = async () => {
      const items: ResubmitOwnerDocumentItemDto[] = rejectedDocs
        .filter((doc) => Boolean(selectedFiles[doc.documentId]))
        .map((doc) => ({
          replacedDocumentId: doc.documentId,
          file: selectedFiles[doc.documentId],
          documentTypeCode: doc.documentTypeCode,
        }));

      if (items.length === 0) {
        MessageToastCustom(
          'warning',
          'Seleccione al menos un archivo corregido para reemplazar.',
          'Archivo requerido',
        );
        return;
      }

      setIsSubmitting(true);
      try {
        const result = await resubmitDocumentsUseCase.execute(requestId, {
          items,
          observation: observation.trim() || undefined,
        });

        MessageToastCustom(
          'success',
          result.transitionedToSubmitted
            ? 'Todos los documentos observados fueron subsanados. La solicitud regresó a DOCS_SUBMITTED.'
            : `Documentos cargados. Quedan ${result.remainingRejectedCount} documento(s) rechazado(s) por subsanar.`,
          'Subsanación registrada',
        );
        setSelectedFiles({});
        setObservation('');
        onResubmitSuccess?.();
        onClose();
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          extractOwnerProcessErrorMessage(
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
        size="lg"
        headerColor="orange"
        icon={<RefreshCw size={18} />}
        title={`Subsanar Documentos Rechazados — ${requestNumber}`}
        description="Cargue los documentos corregidos. El archivo anterior quedará registrado como EXPIRADO para trazabilidad legal."
        footer={
          <div className="op-modal-footer">
            <span className="op-muted-inline">
              Seleccionados: {Object.keys(selectedFiles).length} /{' '}
              {rejectedDocs.length}
            </span>
            <div className="op-modal-footer__actions">
              <Button variant="dashed" size="xs" onClick={onClose}>
                Cancelar
              </Button>
              <Button
                variant="primary"
                size="xs"
                isLoading={isSubmitting}
                onClick={() => void handleSubmit()}
                leftIcon={<Upload size={14} />}
              >
                Enviar correcciones
              </Button>
            </div>
          </div>
        }
      >
        <div className="op-stack">
          {rejectedDocs.length === 0 ? (
            <div className="op-alert op-alert--success">
              <CheckCircle2 size={16} />
              <span>No existen documentos en estado RECHAZADO en este expediente.</span>
            </div>
          ) : (
            rejectedDocs.map((doc) => {
              const chosen = selectedFiles[doc.documentId];
              return (
                <div key={doc.documentId} className="op-resubmit-card">
                  <div className="op-resubmit-card__header">
                    <div>
                      <strong>{doc.documentTypeName}</strong>
                      <span className="op-muted-inline">
                        ({doc.documentTypeCode}) · Anterior: {doc.originalName}
                      </span>
                    </div>
                  </div>
                  {doc.rejectionReason && (
                    <div className="op-alert op-alert--danger">
                      <AlertTriangle size={14} />
                      <span>
                        <strong>Motivo de rechazo:</strong> {doc.rejectionReason}
                      </span>
                    </div>
                  )}
                  <label className="op-file-drop">
                    <Upload size={15} />
                    <span>
                      {chosen
                        ? `Seleccionado: ${chosen.name} (${(chosen.size / 1024).toFixed(1)} KB)`
                        : 'Seleccionar archivo corregido (PDF, JPG, PNG)'}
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
                  </label>
                </div>
              );
            })
          )}

          <div>
            <label className="op-field-label">
              Observación de subsanación (opcional)
            </label>
            <textarea
              className="op-textarea"
              rows={2}
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
              placeholder="Ej. Se adjunta copia certificada de la escritura pública..."
            />
          </div>
        </div>
      </Modal>
    );
  };
