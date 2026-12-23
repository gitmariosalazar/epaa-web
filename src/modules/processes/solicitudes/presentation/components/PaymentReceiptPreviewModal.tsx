/**
 * PaymentReceiptPreviewModal
 *
 * Layout: left = document preview, right = payment confirmation form.
 *
 * SRP: handles receipt preview display and payment confirmation UI only.
 *      Blob/preview/download concerns are delegated to dedicated hooks.
 * DIP: consumes useDocumentPreview and useDocumentDownload (hook abstractions),
 *      never depends on concrete repositories directly.
 */
import React, { useState, useEffect, useMemo } from 'react';
import {
  FileText,
  Download,
  ExternalLink,
  AlertTriangle,
  Loader2,
  CheckCircle,
  Clock,
  CreditCard,
  Upload,
  Trash2
} from 'lucide-react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Select } from '@/shared/presentation/components/Input/Select';
import type { DocumentoAdjuntoResponse } from '../../domain/models/Solicitud';
import { useDocumentPreview } from '@/modules/documents/presentation/hooks/useDocumentPreview';
import { useDocumentDownload } from '@/modules/documents/presentation/hooks/useDocumentDownload';
import '../styles/PaymentReceiptPreviewModal.css';

// ─── Types ─────────────────────────────────────────────────────────────────────

interface PaymentReceiptPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** The comprobante document — same shape as used in SolicitudDocumentPreviewModal */
  documento: DocumentoAdjuntoResponse | null;
  /** Human-readable label shown in the header */
  facturaLabel?: string;
  /** Invoice number shown in the right panel */
  numeroFactura?: string | null;
  /** Invoice amount shown in the right panel */
  montofactura?: number | null;
  /** Payment method state */
  paymentMethod: string;
  setPaymentMethod: (val: string) => void;
  /** Payment reference state */
  paymentReference: string;
  setPaymentReference: (val: string) => void;
  /** Loading state while confirming payment */
  isConfirmingPayment: boolean;
  /** Confirm payment handler */
  handleConfirmPayment: (file?: File) => void;
  /** Loading state while rejecting payment */
  isRejectingPayment?: boolean;
  /** Reject payment handler */
  handleRejectPayment?: (reason: string) => void;
}

// ─── Inner Content (mounts only while modal is open so state resets cleanly) ───

type PaymentReceiptPreviewModalContentProps = Omit<
  PaymentReceiptPreviewModalProps,
  'isOpen' | 'onClose' | 'facturaLabel'
>;

const PaymentReceiptPreviewModalContent: React.FC<
  PaymentReceiptPreviewModalContentProps
> = ({
  documento,
  numeroFactura,
  montofactura,
  paymentMethod,
  setPaymentMethod,
  paymentReference,
  setPaymentReference,
  isConfirmingPayment,
  handleConfirmPayment,
  isRejectingPayment = false,
  handleRejectPayment
}) => {
    const [localFile, setLocalFile] = useState<File | null>(null);
    const [forceUpload, setForceUpload] = useState<boolean>(false);
    const [showRejectForm, setShowRejectForm] = useState<boolean>(false);
    const [rejectReason, setRejectReason] = useState<string>('');

    // Derive object URL for locally uploaded file and revoke it on change/unmount
    const localPreviewUrl = useMemo(
      () => (localFile ? URL.createObjectURL(localFile) : null),
      [localFile]
    );

    useEffect(() => {
      if (!localPreviewUrl) return;
      return () => URL.revokeObjectURL(localPreviewUrl);
    }, [localPreviewUrl]);

    // ── Document preview & download (delegated to dedicated hooks) ───────────────

    const {
      blobUrl: previewBlobUrl,
      mimeType: previewMimeType,
      loading: loadingPreview,
      error: previewError
    } = useDocumentPreview(documento?.id || undefined, documento?.url);

    const { download, isDownloading } = useDocumentDownload();

    const isPdf = localFile
      ? localFile.type.includes('pdf')
      : (previewMimeType?.includes('pdf') ?? false);
    const isImage = localFile
      ? localFile.type.startsWith('image/')
      : (previewMimeType?.startsWith('image/') ?? false);

    const activePreviewUrl = localPreviewUrl || previewBlobUrl;

    const handleDownload = (e: React.MouseEvent) => {
      e.preventDefault();
      if (!documento) return;
      const filename =
        documento.url?.split('/').pop()?.split('.')[0] || 'comprobante';
      download(documento.id, documento.url, filename);
    };

    const hasDocument = (!!documento || !!localFile) && !forceUpload;

    const onRejectSubmit = () => {
      if (handleRejectPayment && rejectReason.trim()) {
        handleRejectPayment(rejectReason);
      }
    };

    const formattedAmount =
      montofactura != null && !Number.isNaN(Number(montofactura))
        ? Number(montofactura).toFixed(2)
        : null;

    return (
      <div className="prm-layout">
        {/* ── LEFT: Document preview ── */}
        <div className="prm-preview">
          <div className="prm-meta-bar">
            <span className="prm-meta-tipo">
              {localFile ? localFile.name : 'Comprobante de Pago'}
            </span>
            <div className="prm-meta-actions">
              {documento && (
                <Button
                  type="button"
                  onClick={handleDownload}
                  title="Descargar"
                  disabled={isDownloading}
                  size="xs"
                >
                  {isDownloading ? (
                    <Loader2 size={14} className="prm-spinner" />
                  ) : (
                    <Download size={14} />
                  )}
                  Descargar
                </Button>
              )}
              {activePreviewUrl && (
                <Button
                  type="button"
                  variant="ghost"
                  color="info"
                  size="xs"
                  title="Abrir en nueva pestaña"
                  onClick={() => window.open(activePreviewUrl, '_blank')}
                >
                  <ExternalLink size={14} /> Abrir
                </Button>
              )}
            </div>
          </div>

          <div className="prm-viewer">
            {!hasDocument ? (
              <div className="prm-empty-state">
                <AlertTriangle size={48} style={{ color: '#f59e0b' }} />
                <p className='prm-empty-state__text'>El comprobante de pago no ha sido cargado aún.</p>

                <label
                  htmlFor="admin-receipt-upload"
                  className="prm-upload-dropzone"
                >
                  <input
                    type="file"
                    id="admin-receipt-upload"
                    style={{ display: 'none' }}
                    accept=".pdf,image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setLocalFile(file);
                        setForceUpload(false);
                      }
                      e.target.value = '';
                    }}
                  />
                  <Upload size={24} style={{ color: 'var(--accent)' }} />
                  <span className="prm-upload-title">Cargar Comprobante</span>
                  <span className="prm-upload-subtitle">
                    Haga clic para seleccionar una imagen o PDF
                  </span>
                </label>
              </div>
            ) : !localFile && loadingPreview ? (
              <div className="prm-empty-state">
                <Loader2
                  size={28}
                  className="prm-spinner"
                  style={{ color: 'var(--accent)' }}
                />
                <p>Cargando vista previa...</p>
              </div>
            ) : activePreviewUrl ? (
              <div className="prm-preview-content">
                {localFile && (
                  <button
                    type="button"
                    className="prm-remove-local-btn"
                    onClick={() => setLocalFile(null)}
                  >
                    <Trash2 size={14} /> Eliminar
                  </button>
                )}
                {isPdf ? (
                  <iframe
                    key={activePreviewUrl}
                    src={`${activePreviewUrl}#toolbar=1&navpanes=0`}
                    title="Comprobante de Pago"
                    className="prm-iframe"
                  />
                ) : isImage ? (
                  <div className="prm-image-wrapper">
                    <img
                      src={activePreviewUrl}
                      alt="Comprobante de Pago"
                      className="prm-image"
                    />
                  </div>
                ) : (
                  <div className="prm-empty-state">
                    <FileText size={48} style={{ color: 'var(--text-muted)' }} />
                    <p>Vista previa no disponible para este tipo de archivo.</p>
                    <small className="prm-empty-hint">
                      Descarga el archivo para visualizarlo.
                    </small>
                  </div>
                )}
              </div>
            ) : previewError ? (
              <div className="prm-empty-state">
                <FileText size={48} style={{ color: 'var(--text-muted)' }} />
                <p>No se pudo cargar la vista previa.</p>
                <small className="prm-empty-hint">{previewError}</small>
                <Button
                  type="button"
                  size="xs"
                  variant="dashed"
                  onClick={() => setForceUpload(true)}
                  leftIcon={<Upload size={14} />}
                >
                  Volver a subir comprobante
                </Button>
              </div>
            ) : (
              <div className="prm-empty-state">
                <FileText size={48} style={{ color: 'var(--text-muted)' }} />
                <p>Vista previa no disponible.</p>
                <Button
                  type="button"
                  size="xs"
                  variant="dashed"
                  onClick={() => setForceUpload(true)}
                  leftIcon={<Upload size={14} />}
                >
                  Subir nuevo comprobante
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT: Payment confirmation panel ── */}
        <div className="prm-panel">
          <div className="prm-panel-header">
            <h4 className="prm-panel-title">
              <CreditCard size={16} /> Confirmar Pago
            </h4>
            <p className="prm-panel-subtitle">
              Revise el comprobante y registre los datos del pago.
            </p>
          </div>

          <div className="prm-panel-form">
            {(numeroFactura || formattedAmount !== null) && (
              <div className="prm-invoice-card">
                {numeroFactura && (
                  <div>
                    <span className="prm-invoice-label">N° Factura</span>
                    <p className="prm-invoice-number">{numeroFactura}</p>
                  </div>
                )}
                {formattedAmount !== null && (
                  <div>
                    <span className="prm-invoice-label">Monto a Validar</span>
                    <p className="prm-invoice-amount">${formattedAmount}</p>
                  </div>
                )}
              </div>
            )}

            <div className="prm-field">
              <Select
                value={paymentMethod}
                label="Método de Pago"
                onChange={(e) => setPaymentMethod(e.target.value)}
                options={[
                  { value: 'TRANSFERENCIA', label: 'Transferencia Bancaria' },
                  { value: 'VENTANILLA', label: 'Depósito en Ventanilla' },
                  { value: 'ONLINE', label: 'Pago en Línea' }
                ]}
              />
            </div>

            <div className="prm-field">
              <label htmlFor="prm-payment-reference" className="prm-label">
                Referencia / N° Transacción
              </label>
              <input
                id="prm-payment-reference"
                type="text"
                className="prm-input"
                placeholder="Ej: DEP-109283"
                value={paymentReference}
                onChange={(e) => setPaymentReference(e.target.value)}
              />
            </div>
          </div>

          <div className="prm-panel-footer">
            {!showRejectForm ? (
              <>
                <Button
                  type="button"
                  disabled={
                    isConfirmingPayment ||
                    !paymentReference.trim() ||
                    !hasDocument
                  }
                  onClick={() => handleConfirmPayment(localFile ?? undefined)}
                  leftIcon={
                    isConfirmingPayment ? (
                      <Clock size={15} className="prm-spinner" />
                    ) : (
                      <CheckCircle size={15} />
                    )
                  }
                  isLoading={isConfirmingPayment}
                  color="green"
                  size="xs"
                  variant='dashed'
                  fullWidth
                >
                  {isConfirmingPayment
                    ? 'Registrando...'
                    : 'Confirmar y Registrar Pago'}
                </Button>

                {handleRejectPayment && hasDocument && (
                  <Button
                    type="button"
                    disabled={isConfirmingPayment}
                    onClick={() => setShowRejectForm(true)}
                    color="red"
                    variant="dashed"
                    size="xs"
                    fullWidth
                  >
                    Rechazar Comprobante
                  </Button>
                )}
              </>
            ) : (
              <div className="prm-reject-box">
                <label
                  htmlFor="prm-reject-reason"
                  className="prm-label prm-label--error"
                >
                  Motivo del Rechazo
                </label>
                <textarea
                  id="prm-reject-reason"
                  className="prm-textarea"
                  rows={3}
                  placeholder="Escriba el motivo (ej. El comprobante está borroso o incompleto)"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  autoFocus
                />
                <div className="prm-reject-actions">
                  <Button
                    type="button"
                    disabled={isRejectingPayment}
                    onClick={() => setShowRejectForm(false)}
                    variant="ghost"
                    size="sm"
                    fullWidth
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="button"
                    disabled={isRejectingPayment || !rejectReason.trim()}
                    onClick={onRejectSubmit}
                    isLoading={isRejectingPayment}
                    color="error"
                    size="xs"
                    fullWidth
                  >
                    {isRejectingPayment ? 'Rechazando...' : 'Rechazar'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

// ─── Component ─────────────────────────────────────────────────────────────────

export const PaymentReceiptPreviewModal: React.FC<
  PaymentReceiptPreviewModalProps
> = ({ isOpen, onClose, facturaLabel, ...contentProps }) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Comprobante de Pago"
      description={
        facturaLabel || 'Revise el comprobante y registre los datos del pago.'
      }
      icon={<FileText size={20} color="#ffffff" />}
      headerColor="green"
      size="xxl"
    >
      {isOpen && <PaymentReceiptPreviewModalContent {...contentProps} />}
    </Modal>
  );
};
