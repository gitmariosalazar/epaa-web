import React, { useEffect, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import {
  AlertTriangle,
  ArrowRightCircle,
  CreditCard,
  FileText,
  Gauge,
  ShieldCheck,
} from 'lucide-react';
import type { OwnerChangeStatus } from '../../domain/dto/owner-process.dto';
import { useOwnerProcessContext } from '../context/OwnerProcessContext';
import { getOwnerStatusConfig } from '../config/ownerProcessConfig';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';

interface OwnerStatusAdvanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  connectionId: string | null;
  targetStatus: OwnerChangeStatus | null;
  defaultCutoffReading?: string | null;
  defaultSupportDocument?: string | null;
  onSuccess?: () => void;
}

export const OwnerStatusAdvanceModal: React.FC<
  OwnerStatusAdvanceModalProps
> = ({
  isOpen,
  onClose,
  requestId,
  requestNumber,
  connectionId,
  targetStatus,
  defaultCutoffReading,
  defaultSupportDocument,
  onSuccess,
}) => {
    const { advanceStatusUseCase } = useOwnerProcessContext();

    const [comment, setComment] = useState('');
    const [rejectionReason, setRejectionReason] = useState('');
    const [cutoffReading, setCutoffReading] = useState('');
    const [supportDocument, setSupportDocument] = useState('');
    const [paymentReference, setPaymentReference] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
      if (!isOpen) return;
      setComment('');
      setRejectionReason('');
      setCutoffReading(defaultCutoffReading ?? '');
      setSupportDocument(defaultSupportDocument ?? '');
      setPaymentReference('');
    }, [isOpen, targetStatus, defaultCutoffReading, defaultSupportDocument]);

    if (!targetStatus) return null;

    const targetCfg = getOwnerStatusConfig(targetStatus);
    const isFinalTransfer = targetStatus === 'SUMINISTRO_ACTIVO';
    const isPayment =
      targetStatus === 'PAGO_PENDIENTE' || targetStatus === 'PAGO_CONFIRMADO';
    const isCancellation = targetStatus === 'ANULADA';

    const handleConfirm = async () => {
      if (isCancellation && !rejectionReason.trim() && !comment.trim()) {
        MessageToastCustom(
          'warning',
          'Debe indicar el motivo de anulación del trámite.',
          'Motivo requerido',
        );
        return;
      }

      const parsedReading =
        cutoffReading.trim() !== '' ? Number(cutoffReading) : null;
      if (
        parsedReading !== null &&
        (!Number.isFinite(parsedReading) || parsedReading < 0)
      ) {
        MessageToastCustom(
          'warning',
          'La lectura de corte debe ser un número válido mayor o igual a 0.',
          'Lectura inválida',
        );
        return;
      }

      setIsSubmitting(true);
      try {
        const result = await advanceStatusUseCase.execute(requestId, {
          targetStatus,
          comment: comment.trim() || undefined,
          rejectionReason: rejectionReason.trim() || undefined,
          cutoffReading: parsedReading,
          supportDocument: supportDocument.trim() || undefined,
          paymentReference: paymentReference.trim() || undefined,
        });

        MessageToastCustom(
          'success',
          result.ownershipTransferred
            ? `¡Titularidad transferida! La acometida ${connectionId ?? ''} ya pertenece al nuevo titular y se actualizó el Kardex.`
            : `Estado actualizado exitosamente a ${targetCfg.label}.`,
          result.ownershipTransferred
            ? 'Traspaso completado'
            : 'Estado actualizado',
        );
        onSuccess?.();
        onClose();
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          extractOwnerProcessErrorMessage(
            err,
            'No se pudo actualizar el estado del trámite.',
          ),
          'Error al avanzar fase',
        );
      } finally {
        setIsSubmitting(false);
      }
    };

    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        size="md"
        headerColor={
          isFinalTransfer ? 'green' : isCancellation ? 'pink' : 'orange'
        }
        icon={
          isFinalTransfer ? (
            <ShieldCheck size={18} />
          ) : (
            <ArrowRightCircle size={18} />
          )
        }
        title={`${targetCfg.label} — ${requestNumber}`}
        description={targetCfg.description}
        footer={
          <div className="op-modal-footer op-modal-footer--end">
            <Button variant="dashed" size="xs" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              variant={isCancellation ? 'danger' : 'primary'}
              size="xs"
              isLoading={isSubmitting}
              onClick={() => void handleConfirm()}
            >
              {isFinalTransfer
                ? 'Confirmar y transferir titularidad'
                : `Confirmar: ${targetCfg.shortLabel}`}
            </Button>
          </div>
        }
      >
        <div className="op-stack">
          {isFinalTransfer && (
            <div className="op-alert op-alert--warning">
              <AlertTriangle size={16} />
              <span>
                <strong>Acción atómica e irreversible en catastro:</strong> al
                pasar a <code>SUMINISTRO_ACTIVO</code>, PostgreSQL ejecutará{' '}
                <code>public.fn_cambiar_propietario_acometida</code>, cerrará el
                titular actual en el Kardex, actualizará la acometida{' '}
                <strong>{connectionId ?? ''}</strong> al nuevo titular y replicará
                los documentos vigentes hacia <code>documents.relacion_acometida</code>.
              </span>
            </div>
          )}

          {isPayment && (
            <Input
              label="Referencia o comprobante de pago"
              size="small"
              leftIcon={<CreditCard size={14} />}
              value={paymentReference}
              onChange={(e) => setPaymentReference(e.target.value)}
              placeholder="Ej. REC-2026-00451 / Ventanilla 02"
            />
          )}

          {isFinalTransfer && (
            <>
              <Input
                label="Lectura de corte del medidor (m³)"
                type="number"
                min="0"
                step="0.01"
                size="small"
                leftIcon={<Gauge size={14} />}
                value={cutoffReading}
                onChange={(e) => setCutoffReading(e.target.value)}
                placeholder="Ej. 145.20"
              />
              <Input
                label="Referencia de escritura / documento de respaldo"
                size="small"
                leftIcon={<FileText size={14} />}
                value={supportDocument}
                onChange={(e) => setSupportDocument(e.target.value)}
                placeholder="Ej. Escritura Notaría 2da / Partida 4589"
              />
            </>
          )}

          {isCancellation && (
            <div>
              <label className="op-field-label">Motivo de anulación *</label>
              <textarea
                className="op-textarea"
                rows={2}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Indique el motivo por el cual se anula el trámite..."
              />
            </div>
          )}

          <div>
            <label className="op-field-label">
              Comentario de auditoría (opcional)
            </label>
            <textarea
              className="op-textarea"
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Observación que quedará registrada en tramites.solicitud_historial..."
            />
          </div>
        </div>
      </Modal>
    );
  };
