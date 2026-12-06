import React, { useEffect, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import {
  AlertTriangle,
  CreditCard,
  FileText,
  Upload,
} from 'lucide-react';
import type { OwnerDocumentResponseDto } from '../../domain/dto/owner-process.dto';
import { useOwnerProcessContext } from '../context/OwnerProcessContext';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';

const MAX_RECEIPT_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_RECEIPT_EXTENSIONS = new Set(['pdf', 'jpg', 'jpeg', 'png']);

interface OwnerPaymentReceiptUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  existingReceipt: OwnerDocumentResponseDto | null;
  defaultPaymentReference?: string;
  onSuccess?: () => void;
}

export const OwnerPaymentReceiptUploadModal: React.FC<
  OwnerPaymentReceiptUploadModalProps
> = ({
  isOpen,
  onClose,
  requestId,
  requestNumber,
  existingReceipt,
  defaultPaymentReference = '',
  onSuccess,
}) => {
    const { uploadPaymentReceiptUseCase } = useOwnerProcessContext();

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
      if (!ALLOWED_RECEIPT_EXTENSIONS.has(ext)) {
        MessageToastCustom(
          'warning',
          'Formato no permitido. Adjunte un archivo PDF, JPG, JPEG o PNG.',
          'Formato inválido',
        );
        return;
      }
      if (selected.size > MAX_RECEIPT_SIZE_BYTES) {
        MessageToastCustom(
          'warning',
          `El comprobante "${selected.name}" supera el tamaño máximo permitido de 5 MB.`,
          'Tamaño excedido',
        );
        return;
      }
      setFile(selected);
    };

    const handleSubmit = async () => {
      if (!file) {
        MessageToastCustom(
          'warning',
          'Seleccione el archivo del comprobante de pago antes de continuar.',
          'Archivo requerido',
        );
        return;
      }

      setIsSubmitting(true);
      try {
        const res = await uploadPaymentReceiptUseCase.execute(requestId, {
          file,
          paymentReference: paymentReference.trim() || undefined,
          observation: observation.trim() || undefined,
        });

        MessageToastCustom(
          'success',
          res.replacedPreviousReceipt
            ? 'Nuevo comprobante de pago cargado exitosamente.'
            : 'Comprobante de pago adjuntado exitosamente para validación.',
          'Comprobante cargado',
        );
        onSuccess?.();
        onClose();
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          extractOwnerProcessErrorMessage(
            err,
            'No se pudo cargar el comprobante de pago.',
          ),
          'Error al cargar comprobante',
        );
      } finally {
        setIsSubmitting(false);
      }
    };

    const isReplacingRejected =
      existingReceipt?.status.toUpperCase() === 'RECHAZADO';

    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`${existingReceipt ? 'Reemplazar' : 'Subir'} Comprobante de Pago — ${requestNumber}`}
        size="md"
      >
        <div className="op-stack">
          {isReplacingRejected && existingReceipt && (
            <div className="op-alert op-alert--danger">
              <AlertTriangle size={16} />
              <div>
                <strong>Comprobante anterior rechazado:</strong>{' '}
                {existingReceipt.rejectionReason ||
                  'El comprobante previo fue observado. Adjunte una copia clara y legible.'}
              </div>
            </div>
          )}

          <div className="op-alert op-alert--info">
            <CreditCard size={16} />
            <div>
              Adjunte el comprobante de pago o depósito bancario de la orden de
              pago (formatos <strong>PDF, JPG, JPEG, PNG</strong>, máximo{' '}
              <strong>5 MB</strong>).
            </div>
          </div>

          <div>
            <label className="op-field-label">
              Archivo del Comprobante de Pago *
            </label>
            <div className="op-search-row">
              <label className="op-file-drop">
                <Upload size={15} />
                <span>
                  {file
                    ? `Seleccionado: ${file.name} (${(file.size / 1024).toFixed(1)} KB)`
                    : 'Seleccionar comprobante desde el equipo'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => handleSelectFile(e.target.files?.[0] ?? null)}
                />
              </label>
              {file && (
                <Button
                  size="xs"
                  variant="danger"
                  onClick={() => setFile(null)}
                >
                  Quitar
                </Button>
              )}
            </div>
          </div>

          <Input
            label="Número de Referencia / Comprobante (opcional)"
            size="small"
            leftIcon={<FileText size={14} />}
            value={paymentReference}
            onChange={(e) => setPaymentReference(e.target.value)}
            placeholder="Ej. DEP-2026-009845 / REC-00123"
          />

          <div>
            <label className="op-field-label">Observación (opcional)</label>
            <textarea
              className="op-textarea"
              rows={2}
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
              placeholder="Ej. Recibido en ventanilla / transferencia Banco Pichincha..."
            />
          </div>

          <div className="op-modal-footer">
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
              variant="primary"
              isLoading={isSubmitting}
              disabled={!file}
              onClick={() => void handleSubmit()}
              leftIcon={<Upload size={14} />}
            >
              {existingReceipt ? 'Reemplazar comprobante' : 'Subir comprobante'}
            </Button>
          </div>
        </div>
      </Modal>
    );
  };
