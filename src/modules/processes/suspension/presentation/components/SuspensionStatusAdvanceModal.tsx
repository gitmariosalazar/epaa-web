import React, { useEffect, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Gauge,
  ShieldCheck,
} from 'lucide-react';
import type {
  SuspensionStatus,
  SuspensionType,
} from '../../domain/dto/suspension-process.dto';
import { useSuspensionProcessContext } from '../context/SuspensionProcessContext';
import {
  getSuspensionStatusConfig,
  SUSPENSION_TYPE_CONFIG,
} from '../config/suspensionProcessConfig';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';

interface SuspensionStatusAdvanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  connectionId: string | null;
  suspensionType: SuspensionType;
  targetStatus: SuspensionStatus | null;
  defaultPaymentReference?: string;
  defaultSealNumber?: string;
  defaultCutoffReading?: string;
  onSuccess?: () => void;
}

export const SuspensionStatusAdvanceModal: React.FC<
  SuspensionStatusAdvanceModalProps
> = ({
  isOpen,
  onClose,
  requestId,
  requestNumber,
  connectionId,
  suspensionType,
  targetStatus,
  defaultPaymentReference = '',
  defaultSealNumber = '',
  defaultCutoffReading = '',
  onSuccess,
}) => {
    const { advanceStatusUseCase } = useSuspensionProcessContext();

    const [comment, setComment] = useState('');
    const [paymentReference, setPaymentReference] = useState(
      defaultPaymentReference,
    );
    const [sealNumber, setSealNumber] = useState(defaultSealNumber);
    const [cutoffReading, setCutoffReading] = useState(defaultCutoffReading);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
      if (!isOpen || !targetStatus) return;
      setPaymentReference(defaultPaymentReference);
      setSealNumber(defaultSealNumber);
      setCutoffReading(defaultCutoffReading);

      const defaults: Partial<Record<SuspensionStatus, string>> = {
        PAGO_PENDIENTE:
          'Orden de pago de tasa administrativa de suspensión ($25.00) emitida.',
        PAGO_CONFIRMADO:
          'Pago de tasa administrativa ($25.00) confirmado en recaudación.',
        OT_INSTALACION_EMITIDA:
          'Orden de corte emitida y asignada a cuadrilla técnica de campo.',
        INSTALACION_EN_PROCESO:
          'Cuadrilla técnica en sitio ejecutando el corte físico de la acometida.',
        INSTALACION_COMPLETADA:
          'Corte físico completado en campo con verificación técnica.',
        SUMINISTRO_ACTIVO: `Suspensión ${suspensionType} aplicada definitivamente en catastro.`,
        ANULADA: 'Solicitud de suspensión anulada por desistimiento.',
      };
      setComment(defaults[targetStatus] ?? '');
    }, [
      isOpen,
      targetStatus,
      suspensionType,
      defaultPaymentReference,
      defaultSealNumber,
      defaultCutoffReading,
    ]);

    if (!targetStatus) return null;

    const cfg = getSuspensionStatusConfig(targetStatus);
    const typeCfg = SUSPENSION_TYPE_CONFIG[suspensionType];
    const isFinalizing = targetStatus === 'SUMINISTRO_ACTIVO';
    const isAnulando = targetStatus === 'ANULADA';

    const handleConfirm = async () => {
      if (!comment.trim()) {
        MessageToastCustom(
          'warning',
          'Ingrese un comentario de auditoría.',
          'Comentario obligatorio',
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
          'La lectura de corte debe ser mayor o igual a 0.',
          'Lectura inválida',
        );
        return;
      }

      setIsSaving(true);
      try {
        const res = await advanceStatusUseCase.execute(requestId, {
          targetStatus,
          comment: comment.trim(),
          paymentReference: paymentReference.trim() || undefined,
          sealNumber: sealNumber.trim() || undefined,
          cutoffReading: parsedReading,
        });

        MessageToastCustom(
          'success',
          res.suspensionApplied
            ? `¡Suspensión ${suspensionType} aplicada en catastro (${typeCfg.targetStateName}) y sincronizada con Legacy!`
            : `Estado actualizado a ${cfg.label}.`,
          res.suspensionApplied ? 'Servicio suspendido' : 'Estado actualizado',
        );
        onSuccess?.();
        onClose();
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          extractSuspensionProcessErrorMessage(
            err,
            'No se pudo actualizar el estado de la solicitud.',
          ),
          'Error al avanzar estado',
        );
      } finally {
        setIsSaving(false);
      }
    };

    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`${cfg.label} — ${requestNumber}`}
        size="md"
      >
        <div className="sp-stack">
          {isFinalizing && (
            <div className="sp-alert sp-alert--danger">
              <div className="sp-alert__content">
                <AlertTriangle size={18} />
                <div>
                  <strong>Acción de cierre transaccional:</strong> Al confirmar se
                  ejecutará automáticamente{' '}
                  <code>public.fn_suspender_servicio_acometida</code> pasando la
                  acometida <strong>{connectionId ?? '—'}</strong> a estado{' '}
                  <strong>
                    {typeCfg.targetStateId}: {typeCfg.targetStateName}
                  </strong>
                  , replicando todo el expediente a Catastro y notificando al
                  sistema Legacy.
                </div>
              </div>
            </div>
          )}

          {(targetStatus === 'PAGO_CONFIRMADO' ||
            targetStatus === 'PAGO_PENDIENTE') && (
              <Input
                label="N° Referencia / Orden de Pago (opcional)"
                size="small"
                leftIcon={<CreditCard size={14} />}
                value={paymentReference}
                onChange={(e) => setPaymentReference(e.target.value)}
                placeholder="Ej. ORD-SUSP-2026-00145"
              />
            )}

          {(targetStatus === 'INSTALACION_COMPLETADA' || isFinalizing) && (
            <div className="sp-form-grid">
              <Input
                label="N° Sello / Precinto (opcional)"
                size="small"
                leftIcon={<ShieldCheck size={14} />}
                value={sealNumber}
                onChange={(e) => setSealNumber(e.target.value)}
                placeholder="Ej. SELLO-EPAA-8812"
              />
              <Input
                label="Lectura de corte en m³ (opcional)"
                type="number"
                min="0"
                step="0.01"
                size="small"
                leftIcon={<Gauge size={14} />}
                value={cutoffReading}
                onChange={(e) => setCutoffReading(e.target.value)}
                placeholder="Ej. 1420.50"
              />
            </div>
          )}

          <div>
            <label className="sp-field-label">
              Comentario de auditoría (obligatorio) *
            </label>
            <textarea
              className="sp-textarea"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Registre la justificación o detalle de la acción..."
            />
          </div>

          <div className="sp-modal-footer">
            <Button
              size="xs"
              variant="dashed"
              disabled={isSaving}
              onClick={onClose}
            >
              Cancelar
            </Button>
            <Button
              size="xs"
              variant={isFinalizing || isAnulando ? 'danger' : 'dashed'}
              isLoading={isSaving}
              disabled={!comment.trim()}
              onClick={() => void handleConfirm()}
              leftIcon={<CheckCircle2 size={14} />}
            >
              Confirmar: {cfg.label}
            </Button>
          </div>
        </div>
      </Modal>
    );
  };
