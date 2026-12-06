import React, { useEffect, useRef, useState } from 'react';
import {
  HttpDocumentPreviewTransport,
  MaterializeDocumentPreviewUseCase
} from '@/shared/files';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Save,
  XCircle,
} from 'lucide-react';
import type {
  SuspensionDocumentResponseDto,
  SuspensionDocumentValidationDecision,
} from '../../domain/dto/suspension-process.dto';
import { useSuspensionProcessContext } from '../context/SuspensionProcessContext';
import {
  formatFileSize,
  formatSuspensionDate,
} from '../config/suspensionProcessConfig';
import { SuspensionDocumentStatusBadge } from './SuspensionStatusBadge';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';

const materializeReceiptPreviewUseCase = new MaterializeDocumentPreviewUseCase(
  new HttpDocumentPreviewTransport()
);

const QUICK_REASONS: readonly string[] = [
  'Comprobante borroso o ilegible',
  'El monto no corresponde a la tasa administrativa ($25.00)',
  'Número de comprobante no verificado en recaudación',
  'Comprobante incompleto o correspondiente a otro trámite',
];

interface SuspensionPaymentReceiptValidationModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  receiptDocument: SuspensionDocumentResponseDto | null;
  defaultPaymentReference?: string;
  onSuccess?: () => void;
}

export const SuspensionPaymentReceiptValidationModal: React.FC<
  SuspensionPaymentReceiptValidationModalProps
> = ({
  isOpen,
  onClose,
  requestId,
  requestNumber,
  receiptDocument,
  defaultPaymentReference = '',
  onSuccess,
}) => {
    const { validatePaymentReceiptUseCase, getDocumentPreviewUseCase } =
      useSuspensionProcessContext();

    const [decision, setDecision] =
      useState<SuspensionDocumentValidationDecision>('APROBADO');
    const [paymentReference, setPaymentReference] = useState(
      defaultPaymentReference,
    );
    const [observation, setObservation] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [previewMime, setPreviewMime] = useState<string | null>(null);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewError, setPreviewError] = useState<string | null>(null);
    const previewObjectUrlRef = useRef<string | null>(null);

    useEffect(() => {
      if (!isOpen) return;
      setDecision('APROBADO');
      setPaymentReference(defaultPaymentReference);
      setObservation('');
    }, [isOpen, defaultPaymentReference, receiptDocument?.documentId]);

    useEffect(() => {
      if (!isOpen || !receiptDocument) return;
      let cancelled = false;
      if (previewObjectUrlRef.current) {
        URL.revokeObjectURL(previewObjectUrlRef.current);
        previewObjectUrlRef.current = null;
      }
      setPreviewLoading(true);
      setPreviewError(null);
      setPreviewUrl(null);
      setPreviewMime(receiptDocument.mimeType || null);

      getDocumentPreviewUseCase
        .execute(receiptDocument.documentId)
        .then(async (meta) => {
          if (cancelled) return;
          if (!meta.downloadUrl) {
            setPreviewMime(meta.mime_type || receiptDocument.mimeType || null);
            setPreviewError(
              'El servicio de documentos no retornó URL de vista previa.',
            );
            return;
          }
          const materialized = await materializeReceiptPreviewUseCase.execute(
            meta.downloadUrl,
            meta.mime_type || receiptDocument.mimeType || null,
            receiptDocument.originalName,
          );
          if (cancelled) {
            if (materialized.isObjectUrl) {
              URL.revokeObjectURL(materialized.url);
            }
            return;
          }
          if (materialized.isObjectUrl) {
            previewObjectUrlRef.current = materialized.url;
          }
          setPreviewUrl(materialized.url);
          setPreviewMime(
            materialized.mimeType ||
            meta.mime_type ||
            receiptDocument.mimeType ||
            null,
          );
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setPreviewError(
            extractSuspensionProcessErrorMessage(
              err,
              'No se pudo cargar vista previa del comprobante.',
            ),
          );
        })
        .finally(() => {
          if (!cancelled) setPreviewLoading(false);
        });

      return () => {
        cancelled = true;
        if (previewObjectUrlRef.current) {
          URL.revokeObjectURL(previewObjectUrlRef.current);
          previewObjectUrlRef.current = null;
        }
      };
    }, [isOpen, receiptDocument, getDocumentPreviewUseCase]);

    if (!receiptDocument) return null;

    const isPdf = (previewMime ?? '').toLowerCase().includes('pdf');
    const isImage = (previewMime ?? '').toLowerCase().startsWith('image/');
    const missingReason =
      decision === 'RECHAZADO' && observation.trim().length === 0;

    const handleSave = async () => {
      if (missingReason) return;
      setIsSaving(true);
      try {
        const res = await validatePaymentReceiptUseCase.execute(requestId, {
          decision,
          documentId: receiptDocument.documentId,
          paymentReference: paymentReference.trim() || undefined,
          observation: observation.trim() || undefined,
        });
        MessageToastCustom(
          res.paymentConfirmed ? 'success' : 'warning',
          res.paymentConfirmed
            ? 'Tasa de suspensión ($25.00) confirmada (PAGO_CONFIRMADO).'
            : 'Comprobante rechazado. El cliente fue notificado.',
          res.paymentConfirmed ? 'Pago confirmado' : 'Comprobante rechazado',
        );
        onSuccess?.();
        onClose();
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          extractSuspensionProcessErrorMessage(
            err,
            'No se pudo validar el comprobante.',
          ),
          'Error al validar',
        );
      } finally {
        setIsSaving(false);
      }
    };

    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`Validar Comprobante de Tasa ($25.00) — ${requestNumber}`}
        size="xl"
      >
        <div className="sp-stack">
          <div className="sp-doc-row">
            <div className="sp-doc-row__info">
              <div className="sp-doc-row__title">
                <FileText size={15} />
                <span>{receiptDocument.documentTypeName}</span>
                <SuspensionDocumentStatusBadge status={receiptDocument.status} />
              </div>
              <span className="sp-doc-row__sub">
                {receiptDocument.originalName} ·{' '}
                {formatFileSize(receiptDocument.fileSizeBytes)} ·{' '}
                {formatSuspensionDate(receiptDocument.createdAt)}
              </span>
            </div>
            {previewUrl && (
              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sp-external-link"
              >
                <ExternalLink size={14} /> Abrir
              </a>
            )}
          </div>

          <div
            style={{
              border: '1px solid var(--border-color)',
              borderRadius: '10px',
              overflow: 'hidden',
              minHeight: '300px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(15,23,42,0.03)',
            }}
          >
            {previewLoading ? (
              <div className="sp-empty-box" style={{ border: 'none' }}>
                <Loader2 size={20} className="sp-spin" /> Cargando vista previa...
              </div>
            ) : previewError ? (
              <div className="sp-alert sp-alert--warning" style={{ margin: '1rem' }}>
                <div className="sp-alert__content">
                  <AlertTriangle size={16} />
                  <span>{previewError}</span>
                </div>
              </div>
            ) : previewUrl && isPdf ? (
              <iframe
                src={previewUrl}
                title={receiptDocument.originalName}
                style={{ width: '100%', height: '360px', border: 'none' }}
              />
            ) : previewUrl && isImage ? (
              <img
                src={previewUrl}
                alt={receiptDocument.originalName}
                style={{ maxWidth: '100%', maxHeight: '360px', objectFit: 'contain' }}
              />
            ) : (
              <div className="sp-empty-box" style={{ border: 'none' }}>
                Vista previa no disponible.
              </div>
            )}
          </div>

          <div className="sp-form-grid">
            <Button
              size="xs"
              variant={decision === 'APROBADO' ? 'success' : 'warning'}
              onClick={() => setDecision('APROBADO')}
              leftIcon={<CheckCircle2 size={14} />}
            >
              Aprobar y confirmar pago (PAGO_CONFIRMADO)
            </Button>
            <Button
              size="xs"
              variant={decision === 'RECHAZADO' ? 'danger' : 'dashed'}
              onClick={() => setDecision('RECHAZADO')}
              leftIcon={<XCircle size={14} />}
            >
              Rechazar comprobante
            </Button>
          </div>

          {decision === 'APROBADO' && (
            <Input
              label="N° Comprobante / Recibo verificado (opcional)"
              size="small"
              leftIcon={<FileText size={14} />}
              value={paymentReference}
              onChange={(e) => setPaymentReference(e.target.value)}
              placeholder="Ej. REC-2026-00145"
            />
          )}

          {decision === 'RECHAZADO' && (
            <div className="sp-tabs">
              {QUICK_REASONS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className="sp-tab"
                  onClick={() => setObservation(preset)}
                >
                  {preset}
                </button>
              ))}
            </div>
          )}

          <div>
            <label className="sp-field-label">
              {decision === 'RECHAZADO'
                ? 'Motivo del rechazo (obligatorio) *'
                : 'Observación de recaudación (opcional)'}
            </label>
            <textarea
              className="sp-textarea"
              rows={2}
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
              placeholder="Detalle de verificación..."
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
              variant={decision === 'RECHAZADO' ? 'danger' : 'dashed'}
              isLoading={isSaving}
              disabled={missingReason}
              onClick={() => void handleSave()}
              leftIcon={<Save size={14} />}
            >
              {decision === 'APROBADO'
                ? 'Aprobar y confirmar pago'
                : 'Rechazar comprobante'}
            </Button>
          </div>
        </div>
      </Modal>
    );
  };
