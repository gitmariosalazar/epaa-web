import React, { useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import { ShieldOff } from 'lucide-react';
import type { BenefitRecordResponseDto } from '../../domain/dto/benefit-process.dto';
import { useBenefitProcessContext } from '../context/BenefitProcessContext';
import { extractBenefitProcessErrorMessage } from '../../infrastructure/mappers/benefit-process-error.helper';
import '../styles/BenefitProcess.css';
import '../styles/RevokeBenefitModal.css';

interface RevokeBenefitModalProps {
  isOpen: boolean;
  onClose: () => void;
  record: BenefitRecordResponseDto | null;
  onSuccess?: () => void;
}

const PRESET_REASONS = [
  'CAMBIO_TITULAR',
  'MUDANZA',
  'FALLECIMIENTO',
  'CARNET_VENCIDO',
  'RENUNCIA_VOLUNTARIA',
  'AUDITORIA_CATASTRAL',
] as const;

export const RevokeBenefitModal: React.FC<RevokeBenefitModalProps> = ({
  isOpen,
  onClose,
  record,
  onSuccess,
}) => {
  const { revokeBenefitUseCase } = useBenefitProcessContext();
  const [reason, setReason] = useState<string>('AUDITORIA_CATASTRAL');
  const [isSaving, setIsSaving] = useState(false);

  if (!record) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim() || reason.trim().length < 3) {
      MessageToastCustom(
        'error',
        'Debe seleccionar o indicar el motivo de revocación.',
        'Motivo requerido',
      );
      return;
    }

    setIsSaving(true);
    try {
      await revokeBenefitUseCase.execute(record.benefitId, {
        terminationReason: reason.trim(),
      });
      MessageToastCustom(
        'success',
        `Beneficio de la acometida ${record.connectionId} revocado correctamente.`,
        'Beneficio Revocado',
      );
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractBenefitProcessErrorMessage(
          err,
          'No se pudo revocar el beneficio.',
        ),
        'Error al revocar',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Revocar Beneficio — Acometida ${record.connectionId}`}
      size="sm"
    >
      <form className="bp-stack" onSubmit={(e) => void handleSubmit(e)}>
        <div className="bp-alert bp-alert--danger">
          <div className="bp-alert__content">
            <ShieldOff size={18} />
            <div>
              Se finalizará el beneficio <strong>{record.benefitTypeName}</strong>{' '}
              del beneficiario <strong>{record.clientName}</strong> (
              {record.clientId}) cambiando su estado a <strong>REVOCADO</strong>.
            </div>
          </div>
        </div>

        <div className="bp-field">
          <label className="bp-field__label" htmlFor="bp-revoke-reason">
            Motivo de finalización *
          </label>
          <select
            id="bp-revoke-reason"
            className="bp-select"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={isSaving}
          >
            {PRESET_REASONS.map((item) => (
              <option key={item} value={item}>
                {item.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </div>

        <div className="bp-revoke-modal__actions">
          <Button
            type="button"
            variant="dashed"
            size="xs"
            onClick={onClose}
            disabled={isSaving}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="danger"
            size="xs"
            disabled={isSaving}
            leftIcon={<ShieldOff size={14} />}
          >
            {isSaving ? 'Revocando...' : 'Confirmar Revocación'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
