import React, { useEffect, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import { AlertTriangle, CreditCard, FileText, Upload } from 'lucide-react';
import type { SuspensionDocumentResponseDto } from '../../domain/dto/suspension-process.dto';
import { useSuspensionProcessContext } from '../context/SuspensionProcessContext';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';

const MAX_RECEIPT_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTS = new Set(['pdf', 'jpg', 'jpeg', 'png']);

interface SuspensionPaymentReceiptUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  existingReceipt: SuspensionDocumentResponseDto | null;
  defaultPaymentReference?: string;
  onSuccess?: () => void;
}

export const SuspensionPaymentReceiptUploadModal: React.FC<
  SuspensionPaymentReceiptUploadModalProps
> = ({
  isOpen,
  onClose,
  requestId,
  requestNumber,
  existingReceipt,
  defaultPaymentReference = '',
  onSuccess,
}) => {
    const { uploadPaymentReceiptUseCase } = useSuspensionProcessContext();
    const [file, setFile] = useState<File | null>(null);
    const [paymentReference, setPaymentReference] = useState(
      defaultPaymentReference,
    );
    const [observation, setObservation] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
      if (!isOpen) return;
      setFile(null);
      setPaymentReference(defaultPaymentReference);
      setObservation('');
    }, [isOpen, defaultPaymentReference]);

    const handleSelectFile = (selected: File | null) => {
      if (!selected) {
        setFile(null);
        return;
      }
      const ext = selected.name.split('.').pop()?.toLowerCase() ?? '';
      if (!ALLOWED_EXTS.has(ext)) {
        MessageToastCustom(
          'warning',
          'Adjunte un archivo PDF, JPG, JPEG o PNG.',
          'Formato inválido',
        );
        return;
      }
      if (selected.size > MAX_RECEIPT_SIZE_BYTES) {
        MessageToastCustom(
          'warning',
          'El comprobante supera el tamaño máximo de 5 MB.',
          'Tamaño excedido',
        );
        return;
      }
      setFile(selected);
    };

    const handleSubmit = async () => {
      if (!file) return;
      setIsSubmitting(true);
      try {
        await uploadPaymentReceiptUseCase.execute(requestId, {
          file,
          paymentReference: paymentReference.trim() || undefined,
          observation: observation.trim() || undefined,
        });
        MessageToastCustom(
          'success',
          'Comprobante de tasa de suspensión ($25.00) cargado para validación.',
          'Comprobante cargado',
        );
        onSuccess?.();
        onClose();
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          extractSuspensionProcessErrorMessage(
            err,
            'No se pudo cargar el comprobante de pago.',
          ),
          'Error al cargar',
        );
      } finally {
        setIsSubmitting(false);
      }
    };

    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`${existingReceipt ? 'Reemplazar' : 'Subir'} Comprobante de Tasa ($25.00) — ${requestNumber}`}
        size="md"
      >
        <div className="sp-stack">
          {existingReceipt?.status.toUpperCase() === 'RECHAZADO' && (
            <div className="sp-alert sp-alert--danger">
              <div className="sp-alert__content">
                <AlertTriangle size={16} />
                <div>
                  <strong>Comprobante anterior rechazado:</strong>{' '}
                  {existingReceipt.rejectionReason}
                </div>
              </div>
            </div>
          )}

          <div className="sp-alert sp-alert--info">
            <div className="sp-alert__content">
              <CreditCard size={16} />
              <span>
                Adjunte el comprobante de pago de la tasa administrativa por
                suspensión (<strong>$25.00</strong>). Formatos: PDF, JPG, PNG
                (máx. 5 MB).
              </span>
            </div>
          </div>

          <div className="sp-search-row">
            <label className="sp-file-drop">
              <Upload size={15} />
              <span>
                {file
                  ? `Seleccionado: ${file.name} (${(file.size / 1024).toFixed(1)} KB)`
                  : 'Seleccionar comprobante de pago'}
              </span>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => handleSelectFile(e.target.files?.[0] ?? null)}
              />
            </label>
            {file && (
              <Button size="xs" variant="dashed" onClick={() => setFile(null)}>
                Quitar
              </Button>
            )}
          </div>

          <Input
            label="Referencia / N° Comprobante (opcional)"
            size="small"
            leftIcon={<FileText size={14} />}
            value={paymentReference}
            onChange={(e) => setPaymentReference(e.target.value)}
            placeholder="Ej. TASA-SUSP-2026-00145"
          />

          <div>
            <label className="sp-field-label">Observación (opcional)</label>
            <textarea
              className="sp-textarea"
              rows={2}
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
              placeholder="Nota adicional sobre el pago..."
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
              disabled={!file}
              onClick={() => void handleSubmit()}
              leftIcon={<Upload size={14} />}
            >
              Subir comprobante
            </Button>
          </div>
        </div>
      </Modal>
    );
  };
