import React, { useEffect, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import { AlertTriangle, Award, CheckCircle2 } from 'lucide-react';
import type {
  BenefitStatus,
  BenefitType,
} from '../../domain/dto/benefit-process.dto';
import { useBenefitProcessContext } from '../context/BenefitProcessContext';
import {
  BENEFIT_TYPE_CONFIG,
  getBenefitStatusConfig,
} from '../config/benefitProcessConfig';
import { extractBenefitProcessErrorMessage } from '../../infrastructure/mappers/benefit-process-error.helper';
import '../styles/BenefitProcess.css';
import '../styles/BenefitStatusAdvanceModal.css';

interface BenefitStatusAdvanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  connectionId: string | null;
  benefitType: BenefitType;
  targetStatus: BenefitStatus | null;
  defaultConadisCard?: string;
  defaultDisabilityPercentage?: string;
  defaultExpirationDate?: string;
  onSuccess?: () => void;
}

export const BenefitStatusAdvanceModal: React.FC<
  BenefitStatusAdvanceModalProps
> = ({
  isOpen,
  onClose,
  requestId,
  requestNumber,
  connectionId,
  benefitType,
  targetStatus,
  defaultConadisCard = '',
  defaultDisabilityPercentage = '',
  defaultExpirationDate = '',
  onSuccess,
}) => {
    const { advanceStatusUseCase } = useBenefitProcessContext();

    const [comment, setComment] = useState('');
    const [conadisCard, setConadisCard] = useState(defaultConadisCard);
    const [disabilityPercentage, setDisabilityPercentage] = useState(
      defaultDisabilityPercentage,
    );
    const [expirationDate, setExpirationDate] = useState(defaultExpirationDate);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
      if (!isOpen || !targetStatus) return;
      setConadisCard(defaultConadisCard);
      setDisabilityPercentage(defaultDisabilityPercentage);
      setExpirationDate(defaultExpirationDate);

      const defaults: Partial<Record<BenefitStatus, string>> = {
        SUMINISTRO_ACTIVO:
          benefitType === 'DISCAPACIDAD'
            ? 'Beneficio por Discapacidad aprobado y activado en public.acometida_beneficio.'
            : 'Beneficio Tercera Edad (65+) aprobado y activado en public.acometida_beneficio.',
        ANULADA: 'Solicitud de beneficio anulada sin activar descuento.',
      };
      setComment(defaults[targetStatus] ?? '');
    }, [
      isOpen,
      targetStatus,
      benefitType,
      defaultConadisCard,
      defaultDisabilityPercentage,
      defaultExpirationDate,
    ]);

    if (!targetStatus) return null;

    const statusCfg = getBenefitStatusConfig(targetStatus);
    const typeCfg = BENEFIT_TYPE_CONFIG[benefitType];
    const isActivating = targetStatus === 'SUMINISTRO_ACTIVO';

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!comment.trim()) {
        MessageToastCustom(
          'error',
          'Debe ingresar un comentario de auditoría.',
          'Campo requerido',
        );
        return;
      }

      const parsedPct =
        benefitType === 'DISCAPACIDAD' && disabilityPercentage.trim()
          ? Number(disabilityPercentage.trim())
          : undefined;

      if (
        isActivating &&
        benefitType === 'DISCAPACIDAD' &&
        (parsedPct === undefined ||
          !Number.isFinite(parsedPct) ||
          parsedPct < 1 ||
          parsedPct > 100)
      ) {
        MessageToastCustom(
          'error',
          'El porcentaje de discapacidad debe estar entre 1% y 100%.',
          'Dato inválido',
        );
        return;
      }

      setIsSaving(true);
      try {
        const res = await advanceStatusUseCase.execute(requestId, {
          targetStatus,
          comment: comment.trim(),
          conadisCard:
            benefitType === 'DISCAPACIDAD'
              ? conadisCard.trim() || undefined
              : undefined,
          disabilityPercentage: parsedPct,
          expirationDate:
            benefitType === 'DISCAPACIDAD'
              ? expirationDate.trim() || undefined
              : undefined,
        });

        MessageToastCustom(
          'success',
          res.benefitApplied
            ? `¡Beneficio ${typeCfg.shortLabel} activado en public.acometida_beneficio y respaldos archivados en la acometida!`
            : `Estado actualizado a ${statusCfg.label}.`,
          res.benefitApplied ? 'Beneficio Activado' : 'Estado Actualizado',
        );
        onSuccess?.();
        onClose();
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          extractBenefitProcessErrorMessage(
            err,
            'No se pudo actualizar el estado de la solicitud de beneficio.',
          ),
          'Error al procesar',
        );
      } finally {
        setIsSaving(false);
      }
    };

    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`${statusCfg.label} — ${requestNumber}`}
        size="md"
      >
        <form className="bp-stack" onSubmit={(e) => void handleSubmit(e)}>
          {isActivating ? (
            <div className="bp-alert bp-alert--success">
              <div className="bp-alert__content">
                <Award size={18} />
                <div>
                  <strong>Activación transaccional automática:</strong> Al
                  confirmar, el trigger{' '}
                  <code>trg_tramite_beneficio_completado</code> insertará el
                  beneficio <strong>{typeCfg.label}</strong> activo en{' '}
                  <code>public.acometida_beneficio</code> para la acometida{' '}
                  <strong>{connectionId ?? '—'}</strong> y replicará los
                  documentos a <code>documents.relacion_acometida</code>. El motor
                  de facturación existente aplicará el descuento automáticamente.
                </div>
              </div>
            </div>
          ) : (
            <div className="bp-alert bp-alert--warning">
              <div className="bp-alert__content">
                <AlertTriangle size={18} />
                <div>
                  Esta acción anulará el trámite sin insertar ni modificar
                  beneficios en la acometida.
                </div>
              </div>
            </div>
          )}

          {isActivating && benefitType === 'DISCAPACIDAD' && (
            <div className="bp-form-grid">
              <Input
                label="N° Carnet CONADIS / MSP *"
                value={conadisCard}
                onChange={(e) => setConadisCard(e.target.value)}
                placeholder="Ej. CONADIS-10-004512"
                required
              />
              <Input
                label="Porcentaje discapacidad (%) *"
                type="number"
                min={1}
                max={100}
                value={disabilityPercentage}
                onChange={(e) => setDisabilityPercentage(e.target.value)}
                placeholder="Ej. 45"
                required
              />
              <Input
                label="Fecha vencimiento (opcional)"
                type="date"
                value={expirationDate}
                onChange={(e) => setExpirationDate(e.target.value)}
              />
            </div>
          )}

          <div className="bp-field">
            <label className="bp-field__label">Comentario de auditoría *</label>
            <textarea
              className="bp-textarea"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              required
            />
          </div>

          <div className="bp-advance-modal__actions">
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
              variant={isActivating ? 'primary' : 'danger'}
              size="xs"
              disabled={isSaving}
              leftIcon={<CheckCircle2 size={14} />}
            >
              {isSaving
                ? 'Procesando...'
                : isActivating
                  ? 'Aprobar y Activar Beneficio'
                  : 'Confirmar Anulación'}
            </Button>
          </div>
        </form>
      </Modal>
    );
  };
