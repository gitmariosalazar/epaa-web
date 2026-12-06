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
  OwnerDocumentResponseDto,
  OwnerPaymentReceiptDecision,
} from '../../domain/dto/owner-process.dto';
import { useOwnerProcessContext } from '../context/OwnerProcessContext';
import { formatFileSize, formatOwnerDate } from '../config/ownerProcessConfig';
import { OwnerDocumentStatusBadge } from './OwnerProcessStatusBadge';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';

const materializeReceiptPreviewUseCase = new MaterializeDocumentPreviewUseCase(
  new HttpDocumentPreviewTransport()
);

const QUICK_PAYMENT_REJECTION_REASONS: readonly string[] = [
  'Comprobante borroso o ilegible',
  'El monto no coincide con la orden de pago',
  'Número de depósito/transferencia no verificado en recaudación',
  'Comprobante incompleto o cortado',
  'Comprobante corresponde a otro trámite o fecha vencida',
];

interface OwnerPaymentReceiptValidationModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  receiptDocument: OwnerDocumentResponseDto | null;
  defaultPaymentReference?: string;
  onSuccess?: () => void;
}

export const OwnerPaymentReceiptValidationModal: React.FC<
  OwnerPaymentReceiptValidationModalProps
> = ({
  isOpen,
  onClose,
  requestId,
  requestNumber,
  receiptDocument,
  defaultPaymentReference = '',
  onSuccess,
}) => {
    const { validatePaymentReceiptUseCase, getUnifiedDocumentPreviewUseCase } =
      useOwnerProcessContext();

    const [decision, setDecision] =
      useState<OwnerPaymentReceiptDecision>('APROBADO');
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

      getUnifiedDocumentPreviewUseCase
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
            extractOwnerProcessErrorMessage(
              err,
              'No se pudo obtener la vista previa del comprobante.',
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
    }, [isOpen, receiptDocument, getUnifiedDocumentPreviewUseCase]);

    if (!receiptDocument) return null;

    const isPdf = (previewMime ?? '').toLowerCase().includes('pdf');
    const isImage = (previewMime ?? '').toLowerCase().startsWith('image/');
    const isRejectionMissingReason =
      decision === 'RECHAZADO' && observation.trim().length === 0;

    const handleSave = async () => {
      if (isRejectionMissingReason) {
        MessageToastCustom(
          'warning',
          'Debe especificar el motivo del rechazo para notificar al cliente.',
          'Motivo requerido',
        );
        return;
      }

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
            ? 'Comprobante aprobado. La solicitud avanzó automáticamente a PAGO_CONFIRMADO.'
            : 'Comprobante rechazado. El cliente fue notificado para subir un nuevo comprobante.',
          res.paymentConfirmed ? 'Pago confirmado' : 'Comprobante rechazado',
        );
        onSuccess?.();
        onClose();
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          extractOwnerProcessErrorMessage(
            err,
            'No se pudo registrar la validación del comprobante.',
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
        title={`Validar Comprobante de Pago — ${requestNumber}`}
        size="xl"
      >
        <div className="op-stack">
          {/* Metadatos del comprobante */}
          <div className="op-doc-row">
            <div className="op-doc-row__info">
              <div className="op-doc-row__title">
                <FileText size={15} />
                <span>{receiptDocument.documentTypeName}</span>
                <OwnerDocumentStatusBadge status={receiptDocument.status} />
              </div>
              <span className="op-doc-row__sub">
                {receiptDocument.originalName} ·{' '}
                {formatFileSize(receiptDocument.fileSizeBytes)} · Subido{' '}
                {formatOwnerDate(receiptDocument.createdAt)}
              </span>
            </div>
            {previewUrl && (
              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="op-external-link"
              >
                <ExternalLink size={14} /> Abrir archivo
              </a>
            )}
          </div>

          {/* Visor en vivo */}
          <div
            style={{
              border: '1px solid var(--border-color)',
              borderRadius: '10px',
              overflow: 'hidden',
              minHeight: '320px',
              maxHeight: '420px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'var(--bg-subtle, rgba(15,23,42,0.03))',
            }}
          >
            {previewLoading ? (
              <div className="op-empty-box" style={{ border: 'none' }}>
                <Loader2 size={20} className="op-spin" /> Cargando vista previa...
              </div>
            ) : previewError ? (
              <div className="op-alert op-alert--warning" style={{ margin: '1rem' }}>
                <AlertTriangle size={16} />
                <span>{previewError}</span>
              </div>
            ) : previewUrl && isPdf ? (
              <iframe
                src={previewUrl}
                title={receiptDocument.originalName}
                style={{ width: '100%', height: '380px', border: 'none' }}
              />
            ) : previewUrl && isImage ? (
              <img
                src={previewUrl}
                alt={receiptDocument.originalName}
                style={{
                  maxWidth: '100%',
                  maxHeight: '380px',
                  objectFit: 'contain',
                }}
              />
            ) : (
              <div className="op-empty-box" style={{ border: 'none' }}>
                Vista previa no disponible para este tipo de archivo.
              </div>
            )}
          </div>

          {/* Decisión Aprobar / Rechazar */}
          <div className="op-form-grid">
            <button
              type="button"
              className="op-phase-btn"
              style={
                {
                  '--phase-color': '#16a34a',
                  '--phase-bg':
                    decision === 'APROBADO'
                      ? 'rgba(22, 163, 74, 0.22)'
                      : 'rgba(22, 163, 74, 0.08)',
                  borderColor:
                    decision === 'APROBADO' ? '#16a34a' : 'var(--border-color)',
                } as React.CSSProperties
              }
              onClick={() => setDecision('APROBADO')}
            >
              <div className="op-phase-btn__icon">
                <CheckCircle2 size={18} />
              </div>
              <div className="op-phase-btn__body">
                <span className="op-phase-btn__label">Aprobar Comprobante</span>
                <span className="op-phase-btn__desc">
                  Confirma el pago y avanza automáticamente a PAGO_CONFIRMADO
                </span>
              </div>
            </button>

            <button
              type="button"
              className="op-phase-btn"
              style={
                {
                  '--phase-color': '#dc2626',
                  '--phase-bg':
                    decision === 'RECHAZADO'
                      ? 'rgba(220, 38, 38, 0.22)'
                      : 'rgba(220, 38, 38, 0.08)',
                  borderColor:
                    decision === 'RECHAZADO' ? '#dc2626' : 'var(--border-color)',
                } as React.CSSProperties
              }
              onClick={() => setDecision('RECHAZADO')}
            >
              <div className="op-phase-btn__icon">
                <XCircle size={18} />
              </div>
              <div className="op-phase-btn__body">
                <span className="op-phase-btn__label">Rechazar Comprobante</span>
                <span className="op-phase-btn__desc">
                  Mantiene PAGO_PENDIENTE y notifica al cliente para reenviar
                </span>
              </div>
            </button>
          </div>

          {decision === 'APROBADO' && (
            <Input
              label="Número de Comprobante / Recibo Verificado (opcional)"
              size="small"
              leftIcon={<FileText size={14} />}
              value={paymentReference}
              onChange={(e) => setPaymentReference(e.target.value)}
              placeholder="Ej. REC-2026-009845"
            />
          )}

          {decision === 'RECHAZADO' && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {QUICK_PAYMENT_REJECTION_REASONS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className="op-tab"
                  onClick={() => setObservation(preset)}
                >
                  {preset}
                </button>
              ))}
            </div>
          )}

          <div>
            <label className="op-field-label">
              {decision === 'RECHAZADO'
                ? 'Motivo del rechazo (obligatorio) *'
                : 'Observación de recaudación (opcional)'}
            </label>
            <textarea
              className="op-textarea"
              rows={2}
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
              placeholder={
                decision === 'RECHAZADO'
                  ? 'Explique con claridad por qué se rechaza el comprobante...'
                  : 'Ej. Depósito verificado en estado de cuenta EPAA...'
              }
            />
          </div>

          <div className="op-modal-footer">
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
              variant={decision === 'RECHAZADO' ? 'danger' : 'primary'}
              isLoading={isSaving}
              disabled={isRejectionMissingReason}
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
