import React, { useEffect, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import { Camera, Gauge, ShieldCheck, Upload } from 'lucide-react';
import { useSuspensionProcessContext } from '../context/SuspensionProcessContext';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';

const MAX_EVIDENCE_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTS = new Set(['pdf', 'jpg', 'jpeg', 'png']);

interface SuspensionFieldEvidenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  suspensionType: 'TEMPORAL' | 'DEFINITIVA';
  onSuccess?: () => void;
}

export const SuspensionFieldEvidenceModal: React.FC<
  SuspensionFieldEvidenceModalProps
> = ({
  isOpen,
  onClose,
  requestId,
  requestNumber,
  suspensionType,
  onSuccess,
}) => {
    const { uploadFieldEvidenceUseCase } = useSuspensionProcessContext();

    const [file, setFile] = useState<File | null>(null);
    const [sealNumber, setSealNumber] = useState('');
    const [cutoffReading, setCutoffReading] = useState('');
    const [observation, setObservation] = useState('');
    const [markFieldCompleted, setMarkFieldCompleted] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
      if (!isOpen) return;
      setFile(null);
      setSealNumber('');
      setCutoffReading('');
      setObservation('');
      setMarkFieldCompleted(true);
    }, [isOpen]);

    const handleSelectFile = (selected: File | null) => {
      if (!selected) {
        setFile(null);
        return;
      }
      const ext = selected.name.split('.').pop()?.toLowerCase() ?? '';
      if (!ALLOWED_EXTS.has(ext)) {
        MessageToastCustom(
          'warning',
          'Adjunte el acta o fotografía en formato PDF, JPG, JPEG o PNG.',
          'Formato inválido',
        );
        return;
      }
      if (selected.size > MAX_EVIDENCE_BYTES) {
        MessageToastCustom(
          'warning',
          'El archivo supera el tamaño máximo de 10 MB.',
          'Tamaño excedido',
        );
        return;
      }
      setFile(selected);
    };

    const handleSubmit = async () => {
      if (!file) return;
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

      setIsSubmitting(true);
      try {
        const res = await uploadFieldEvidenceUseCase.execute(requestId, {
          file,
          sealNumber: sealNumber.trim() || undefined,
          cutoffReading: parsedReading,
          observation: observation.trim() || undefined,
          markFieldCompleted,
        });
        MessageToastCustom(
          'success',
          res.transitionedToCompleted
            ? 'Acta/evidencia de corte registrada. Estado avanzado a Corte Ejecutado en Campo (INSTALACION_COMPLETADA).'
            : 'Acta/evidencia de corte registrada en el expediente.',
          'Evidencia registrada',
        );
        onSuccess?.();
        onClose();
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          extractSuspensionProcessErrorMessage(
            err,
            'No se pudo registrar la evidencia técnica de campo.',
          ),
          'Error al subir evidencia',
        );
      } finally {
        setIsSubmitting(false);
      }
    };

    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`Registrar Acta / Evidencia de Corte en Campo — ${requestNumber}`}
        size="md"
      >
        <div className="sp-stack">
          <div className="sp-alert sp-alert--info">
            <div className="sp-alert__content">
              <Camera size={16} />
              <span>
                Modalidad: <strong>{suspensionType}</strong>.{' '}
                {suspensionType === 'DEFINITIVA'
                  ? 'Adjunte acta de retiro físico de medidor y fotografía de clausura.'
                  : 'Adjunte acta técnica de corte y fotografía del precinto/sello instalado.'}
              </span>
            </div>
          </div>

          <div className="sp-search-row">
            <label className="sp-file-drop">
              <Upload size={15} />
              <span>
                {file
                  ? `Seleccionado: ${file.name} (${(file.size / 1024).toFixed(1)} KB)`
                  : 'Seleccionar acta o fotografía de suspensión (PDF/JPG/PNG, máx 10 MB)'}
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

          <div>
            <label className="sp-field-label">
              Observaciones técnicas de cuadrilla (opcional)
            </label>
            <textarea
              className="sp-textarea"
              rows={2}
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
              placeholder="Ej. Medidor sellado en caja principal sin novedades..."
            />
          </div>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.82rem',
              fontWeight: 600,
              color: 'var(--text-main)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={markFieldCompleted}
              onChange={(e) => setMarkFieldCompleted(e.target.checked)}
            />
            Marcar automáticamente el corte como completado en campo
            (INSTALACION_COMPLETADA)
          </label>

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
              Guardar evidencia técnica
            </Button>
          </div>
        </div>
      </Modal>
    );
  };
