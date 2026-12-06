import React, { useEffect, useMemo, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { DatePicker } from '@/shared/presentation/components/DatePicker/DatePicker';
import {
  SearchableSelect,
  type SearchableSelectOption,
} from '@/shared/presentation/components/Input/SearchableSelect';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import { Calendar, ClipboardList, FileText, Wrench } from 'lucide-react';
import type {
  SuspensionTechnicianOptionDto,
  SuspensionType,
} from '../../domain/dto/suspension-process.dto';
import { useSuspensionProcessContext } from '../context/SuspensionProcessContext';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';

interface EmitSuspensionCutOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  connectionId: string | null;
  suspensionType: SuspensionType;
  onSuccess?: () => void;
}

interface PriorityOption {
  value: number;
  label: string;
}

const WORK_ORDER_PRIORITIES: readonly PriorityOption[] = [
  { value: 1, label: '1 — Emergencia (4h)' },
  { value: 2, label: '2 — Urgente (12h)' },
  { value: 3, label: '3 — Alta (24h)' },
  { value: 4, label: '4 — Media (48h · Predeterminada)' },
  { value: 5, label: '5 — Baja (72h)' },
];

/**
 * EmitSuspensionCutOrderModal (SRP)
 * Genera una Orden de Trabajo real en `work_orders.orden_trabajo` (Corte de Servicio para
 * suspensión TEMPORAL o Retiro de Medidor para suspensión DEFINITIVA) y avanza la solicitud
 * a `OT_INSTALACION_EMITIDA`.
 */
export const EmitSuspensionCutOrderModal: React.FC<
  EmitSuspensionCutOrderModalProps
> = ({
  isOpen,
  onClose,
  requestId,
  requestNumber,
  connectionId,
  suspensionType,
  onSuccess,
}) => {
    const { issueCutOrderUseCase, findTechniciansUseCase } =
      useSuspensionProcessContext();

    const [technicians, setTechnicians] = useState<
      SuspensionTechnicianOptionDto[]
    >([]);
    const [loadingTechnicians, setLoadingTechnicians] = useState(false);
    const [technicianId, setTechnicianId] = useState('');
    const [priorityId, setPriorityId] = useState<number>(4);
    const [scheduledDate, setScheduledDate] = useState('');
    const [description, setDescription] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const workTypeName =
      suspensionType === 'DEFINITIVA' ? 'Retiro de Medidor' : 'Corte de Servicio';

    useEffect(() => {
      if (!isOpen) return;
      let active = true;
      setTechnicianId('');
      setPriorityId(4);
      setScheduledDate('');
      setDescription('');
      setLoadingTechnicians(true);

      findTechniciansUseCase
        .execute()
        .then((list) => {
          if (active) setTechnicians(list);
        })
        .catch(() => {
          if (active) setTechnicians([]);
        })
        .finally(() => {
          if (active) setLoadingTechnicians(false);
        });

      return () => {
        active = false;
      };
    }, [isOpen, findTechniciansUseCase]);

    const technicianOptions = useMemo<SearchableSelectOption[]>(
      () =>
        technicians.map((tech) => ({
          value: tech.id,
          label: tech.fullName,
        })),
      [technicians],
    );

    const handleSubmit = async (event: React.FormEvent) => {
      event.preventDefault();
      if (!scheduledDate.trim()) {
        MessageToastCustom(
          'error',
          'Seleccione la fecha programada para el corte o retiro en campo.',
          'Fecha requerida',
        );
        return;
      }

      setIsSubmitting(true);
      try {
        const result = await issueCutOrderUseCase.execute(requestId, {
          technicianId: technicianId.trim() || null,
          priorityId,
          scheduledDate: scheduledDate.trim(),
          description: description.trim() || undefined,
        });

        MessageToastCustom(
          'success',
          `Se generó la Orden de Trabajo ${result.workOrderCode} (${result.workTypeName}) y la solicitud pasó a Orden de Corte Emitida.`,
          'Orden de Trabajo Generada',
        );
        onSuccess?.();
        onClose();
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          extractSuspensionProcessErrorMessage(
            err,
            'No se pudo emitir la Orden de Corte y generar la Orden de Trabajo.',
          ),
          'Error al emitir Orden de Corte',
        );
      } finally {
        setIsSubmitting(false);
      }
    };

    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`Emitir Orden de Corte — ${requestNumber}`}
        size="md"
      >
        <form className="sp-stack" onSubmit={(e) => void handleSubmit(e)}>
          <div className="sp-alert sp-alert--info">
            <div className="sp-alert__content">
              <ClipboardList size={18} />
              <div>
                <strong>Generación automática de Orden de Trabajo (OT):</strong>{' '}
                Al confirmar se creará la OT de tipo{' '}
                <strong>{workTypeName}</strong> en el módulo de Órdenes de Trabajo
                para la acometida <strong>{connectionId ?? '—'}</strong>{' '}
                (Suspensión <strong>{suspensionType}</strong>) y se vinculará al
                trámite.
              </div>
            </div>
          </div>

          <div className="sp-field">
            <label className="sp-field__label">
              Técnico / Cuadrilla responsable (opcional)
            </label>
            <SearchableSelect
              value={technicianId}
              onChange={(value) => setTechnicianId(String(value))}
              options={technicianOptions}
              placeholder={
                loadingTechnicians
                  ? 'Cargando técnicos disponibles...'
                  : 'Seleccione un técnico o deje vacío para despacho...'
              }
              disabled={loadingTechnicians || isSubmitting}
              size="medium"
            />
            <span
              style={{
                fontSize: '0.75rem',
                color: 'var(--text-secondary, #64748b)',
              }}
            >
              Si selecciona un técnico, la OT nacerá en estado{' '}
              <strong>ASIGNADA</strong> y se le notificará automáticamente; si se
              deja sin asignar, nacerá en estado <strong>NOTIFICADA</strong>.
            </span>
          </div>

          <div className="sp-form-grid">
            <div className="sp-field">
              <label className="sp-field__label">
                <Calendar size={13} /> Fecha programada de ejecución *
              </label>
              <DatePicker
                value={scheduledDate}
                onChange={setScheduledDate}
                size="medium"
              />
            </div>

            <div className="sp-field">
              <label
                className="sp-field__label"
                htmlFor="sp-cut-order-priority"
              >
                Prioridad de la OT
              </label>
              <select
                id="sp-cut-order-priority"
                className="sp-select"
                value={priorityId}
                onChange={(e) => setPriorityId(Number(e.target.value))}
                disabled={isSubmitting}
              >
                {WORK_ORDER_PRIORITIES.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="sp-field">
            <label className="sp-field__label" htmlFor="sp-cut-order-notes">
              <FileText size={13} /> Instrucciones para la cuadrilla (opcional)
            </label>
            <textarea
              id="sp-cut-order-notes"
              className="sp-textarea"
              rows={3}
              placeholder={
                suspensionType === 'DEFINITIVA'
                  ? 'Ej. Retirar medidor, registrar lectura final y adjuntar fotografía de cierre definitivo...'
                  : 'Ej. Cerrar llave de paso, colocar sello de seguridad y registrar lectura de corte...'
              }
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.6rem',
              marginTop: '0.5rem',
            }}
          >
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
              variant="dashed"
              size="xs"
              disabled={isSubmitting}
              leftIcon={<Wrench size={14} />}
            >
              {isSubmitting
                ? 'Generando Orden de Trabajo...'
                : 'Emitir Orden de Corte y Crear OT'}
            </Button>
          </div>
        </form>
      </Modal>
    );
  };
