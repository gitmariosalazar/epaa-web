/**
 * SolicitudDocumentPreviewModal
 *
 * SRP: handles document preview display and document validation UI.
 *      All blob/preview/download concerns are delegated to dedicated hooks.
 * DIP: consumes ValidateDocumentsUseCase and document hooks via abstraction,
 *      never depends on concrete repositories directly.
 */
import React, { useState, useMemo } from 'react';
import type { DocumentoAdjuntoResponse } from '../../domain/models/Solicitud';
import { useAuth } from '@/shared/presentation/context/AuthContext';
import { ValidateDocumentsUseCase } from '../../application/usecases/ValidateDocumentsUseCase';
import { SolicitudRepositoryImpl } from '../../infrastructure/repositories/SolicitudRepositoryImpl';
import { useDocumentPreview } from '@/modules/documents/presentation/hooks/useDocumentPreview';
import { useDocumentDownload } from '@/modules/documents/presentation/hooks/useDocumentDownload';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import {
  FileText,
  Download,
  ExternalLink,
  CheckCircle,
  Clock,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  XCircle,
  Loader2,
  Save
} from 'lucide-react';
import '../styles/SolicitudDocumentPreviewModal.css';
import { Divider } from '@/shared/presentation/components/divider/Divider';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';

// ─── Module-level constants ────────────────────────────────────────────────────

const TIPO_DOC_LABELS: Record<number | string, string> = {
  1: 'Cédula de Identidad',
  2: 'Plano del Predio',
  3: 'Escritura Pública',
  4: 'Formulario de Solicitud',
  5: 'Permiso Municipal',
  6: 'Certificado de No Adeudar',
  7: 'RUC / Nombramiento'
};

type EstadoValidacion = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';
type BadgeVariant = 'warning' | 'success' | 'danger';

interface EstadoConfig {
  label: string;
  variant: BadgeVariant;
  color: string;
  bg: string;
  border: string;
  icon: React.ReactNode;
}

const ESTADO_VALIDACION_CONFIG: Record<EstadoValidacion, EstadoConfig> = {
  PENDIENTE: {
    label: 'Pendiente',
    variant: 'warning',
    color: 'var(--warning)',
    bg: 'color-mix(in srgb, var(--warning) 12%, transparent)',
    border: 'color-mix(in srgb, var(--warning) 25%, transparent)',
    icon: <Clock size={12} />
  },
  APROBADO: {
    label: 'Aprobado',
    variant: 'success',
    color: 'var(--success)',
    bg: 'color-mix(in srgb, var(--success) 12%, transparent)',
    border: 'color-mix(in srgb, var(--success) 25%, transparent)',
    icon: <CheckCircle size={12} />
  },
  RECHAZADO: {
    label: 'Rechazado',
    variant: 'danger',
    color: 'var(--danger)',
    bg: 'color-mix(in srgb, var(--danger) 12%, transparent)',
    border: 'color-mix(in srgb, var(--danger) 25%, transparent)',
    icon: <AlertCircle size={12} />
  }
};

const QUICK_OBSERVATIONS = [
  'Documento ilegible o borroso',
  'Documento incompleto (faltan páginas)',
  'Fecha de vigencia expirada',
  'Faltan firmas requeridas',
  'Los datos no coinciden con el titular',
  'Tipo de documento incorrecto'
];

/** Maps a DB validation status to the local UI decision value. */
function mapDbStatusToDecision(
  dbStatus: string
): 'PENDIENTE' | 'APROBADO' | 'RECHAZADO' {
  const upper = (dbStatus || '').toUpperCase();
  if (upper === 'VALIDO' || upper === 'APROBADO') return 'APROBADO';
  if (upper === 'INVALIDO' || upper === 'RECHAZADO') return 'RECHAZADO';
  return 'PENDIENTE';
}

// ─── Types ─────────────────────────────────────────────────────────────────────

interface DecisionEntry {
  status: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';
  observation: string;
}

interface SolicitudDocumentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentos: DocumentoAdjuntoResponse[];
  solicitudNumero: string;
  solicitudId: string;
  onValidationSuccess?: () => void;
  initialActiveId?: string;
}

type SolicitudDocumentPreviewModalContentProps = Omit<
  SolicitudDocumentPreviewModalProps,
  'isOpen' | 'solicitudNumero'
>;

// ─── Inner Content (mounts only while modal is open so state resets cleanly) ───

const SolicitudDocumentPreviewModalContent: React.FC<
  SolicitudDocumentPreviewModalContentProps
> = ({
  onClose,
  documentos,
  solicitudId,
  onValidationSuccess,
  initialActiveId
}) => {
    const { user } = useAuth();
    const [activeIdx, setActiveIdx] = useState<number>(() => {
      if (initialActiveId) {
        const idx = documentos.findIndex((d) => d.id === initialActiveId);
        if (idx !== -1) return idx;
      }
      return 0;
    });
    const [isSaving, setIsSaving] = useState(false);

    const safeActiveIdx = Math.min(activeIdx, Math.max(documentos.length - 1, 0));
    const doc = documentos[safeActiveIdx] ?? null;

    // ── Document preview & download (delegated to dedicated hooks) ───────────────

    const {
      blobUrl: previewBlobUrl,
      mimeType: previewMimeType,
      loading: loadingPreview,
      error: previewError
    } = useDocumentPreview(doc?.id, doc?.url);

    const { download, isDownloading } = useDocumentDownload();

    const isPdf = previewMimeType?.includes('pdf') ?? false;
    const isImage = previewMimeType?.startsWith('image/') ?? false;

    const tipoLabel =
      doc?.descripcionAdicional?.trim() ||
      TIPO_DOC_LABELS[Number(doc?.tipodocumento)] ||
      `Documento tipo ${doc?.tipodocumento ?? ''}`;

    const handleDownload = (e: React.MouseEvent) => {
      e.preventDefault();
      if (!doc) return;
      const filename =
        TIPO_DOC_LABELS[Number(doc.tipodocumento)] ?? `Documento-${doc.id}`;
      download(doc.id, doc.url, filename);
    };

    // ── Validation decisions (local state, analyst-only) ─────────────────────────

    const [localDecisions, setLocalDecisions] = useState<
      Record<string, DecisionEntry>
    >(() => {
      const initial: Record<string, DecisionEntry> = {};
      documentos.forEach((d) => {
        initial[d.id] = {
          status: mapDbStatusToDecision(d.estadoValidacion),
          observation: d.observacion || ''
        };
      });
      return initial;
    });

    const isAnalyst = useMemo(() => {
      return (
        user?.roles?.some((role) => {
          const roleName = typeof role === 'string' ? role : role.name;
          const upper = roleName.toUpperCase();
          return (
            upper === 'ADMINISTRADOR COMERCIAL' ||
            upper === 'SUPER ADMINISTRADOR' ||
            upper === 'INSPECTOR MICRO MEDICION'
          );
        }) ?? false
      );
    }, [user]);

    const hasChanges = useMemo(() => {
      return documentos.some((d) => {
        const dec = localDecisions[d.id];
        if (!dec) return false;
        const expected = mapDbStatusToDecision(d.estadoValidacion);
        return (
          dec.status !== expected || dec.observation !== (d.observacion || '')
        );
      });
    }, [documentos, localDecisions]);

    const hasErrors = useMemo(() => {
      return Object.values(localDecisions).some(
        (dec) => dec.status === 'RECHAZADO' && !dec.observation.trim()
      );
    }, [localDecisions]);

    const hasPending = useMemo(() => {
      return Object.values(localDecisions).some(
        (dec) => dec.status === 'PENDIENTE'
      );
    }, [localDecisions]);

    const validateUseCase = useMemo(
      () => new ValidateDocumentsUseCase(new SolicitudRepositoryImpl()),
      []
    );

    // ── Decision handlers ─────────────────────────────────────────────────────────

    const handleStatusChange = (status: 'APROBADO' | 'RECHAZADO') => {
      if (!doc) return;
      setLocalDecisions((prev) => ({
        ...prev,
        [doc.id]: { ...prev[doc.id], status }
      }));
    };

    const handleObservationChange = (observation: string) => {
      if (!doc) return;
      setLocalDecisions((prev) => ({
        ...prev,
        [doc.id]: { ...prev[doc.id], observation }
      }));
    };

    const handleQuickObs = (text: string) => {
      if (!doc) return;
      setLocalDecisions((prev) => ({
        ...prev,
        [doc.id]: { ...prev[doc.id], observation: text }
      }));
    };

    const handleSaveValidation = async () => {
      if (!hasChanges || hasErrors || hasPending || isSaving || !user?.userId) {
        return;
      }

      setIsSaving(true);
      try {
        const payloadDecisions = Object.entries(localDecisions).map(
          ([id, dec]) => ({
            documentId: id,
            validationStatus: dec.status as 'APROBADO' | 'RECHAZADO',
            observation: dec.observation.trim() || undefined
          })
        );

        await validateUseCase.execute(solicitudId, payloadDecisions, user.userId);

        MessageToastCustom(
          'success',
          'Éxito',
          'La validación de documentos ha sido guardada correctamente.'
        );

        onValidationSuccess?.();
        onClose();
      } catch (err) {
        const error = err as Error;
        console.error(
          '[SolicitudDocumentPreviewModal] Error saving validation:',
          error
        );
        MessageToastCustom(
          'error',
          'Error',
          error.message || 'No se pudo guardar la validación de los documentos.'
        );
      } finally {
        setIsSaving(false);
      }
    };

    if (!doc) return null;

    const activeDecision: DecisionEntry = localDecisions[doc.id] ?? {
      status: 'PENDIENTE',
      observation: ''
    };

    const activeEstadoCfg =
      ESTADO_VALIDACION_CONFIG[activeDecision.status] ||
      ESTADO_VALIDACION_CONFIG.PENDIENTE;

    return (
      <div className="sdp-layout">
        {/* ── Sidebar: document list ── */}
        <div className="sdp-sidebar">
          <div className="sdp-sidebar-title-content">
            <p className="sdp-sidebar-title">
              {documentos.length} documento{documentos.length !== 1 ? 's' : ''}
            </p>
          </div>

          <Divider thickness="thin" variant="dashed" />

          {documentos.map((d, idx) => {
            const label =
              d.descripcionAdicional?.trim() ||
              TIPO_DOC_LABELS[Number(d.tipodocumento)] ||
              `Doc. ${idx + 1}`;
            const expectedStatus = mapDbStatusToDecision(d.estadoValidacion);
            const localDec = localDecisions[d.id] ?? {
              status: expectedStatus,
              observation: d.observacion || ''
            };
            const ev =
              ESTADO_VALIDACION_CONFIG[localDec.status] ??
              ESTADO_VALIDACION_CONFIG.PENDIENTE;
            const isEdited =
              localDec.status !== expectedStatus ||
              localDec.observation !== (d.observacion || '');

            return (
              <Tooltip
                key={d.id}
                content={label}
                followCursor={false}
                position="top"
                themeColor={ev.variant}
              >
                <button
                  type="button"
                  className={`sdp-sidebar-doc-item sdp-doc-item${idx === safeActiveIdx ? ' sdp-doc-item--active' : ''}`}
                  onClick={() => setActiveIdx(idx)}
                >
                  <div className="sdp-doc-item-header">
                    <div className="sdp-doc-item-title">
                      <FileText size={15} style={{ flexShrink: 0 }} />
                      <span className="sdp-doc-name">{label}</span>
                    </div>
                    {isEdited && (
                      <span
                        className={`sdp-edited-dot sdp-edited-dot--${ev.variant}`}
                        title="Cambios sin guardar"
                      />
                    )}
                  </div>
                  <span
                    className="sdp-doc-estado"
                    style={{ color: ev.color, background: ev.bg }}
                  >
                    {ev.icon} {ev.label}
                  </span>
                </button>
              </Tooltip>
            );
          })}
        </div>

        {/* ── Preview area ── */}
        <div className="sdp-preview">
          {/* Metadata bar */}
          <div className="sdp-meta-bar">
            <span className="sdp-meta-tipo">{tipoLabel}</span>

            <span
              className="sdp-meta-estado"
              style={{
                color: activeEstadoCfg.color,
                background: activeEstadoCfg.bg,
                border: `1px solid ${activeEstadoCfg.border}`
              }}
            >
              {activeEstadoCfg.icon} {activeEstadoCfg.label}
            </span>

            <div className="sdp-meta-actions">
              <Button
                type="button"
                onClick={handleDownload}
                title="Descargar"
                variant='dashed'
                disabled={isDownloading}
                size="xs"
              >
                {isDownloading ? (
                  <Loader2 size={14} className="sdp-spinner" />
                ) : (
                  <Download size={14} />
                )}
                Descargar
              </Button>
              {previewBlobUrl && (
                <Button
                  type="button"
                  variant="dashed"
                  color="info"
                  size="xs"
                  title="Abrir en nueva pestaña"
                  onClick={() => window.open(previewBlobUrl, '_blank')}
                >
                  <ExternalLink size={14} /> Abrir
                </Button>
              )}
            </div>

            {activeDecision.observation && (
              <span className="sdp-meta-obs">
                <AlertCircle size={12} /> {activeDecision.observation}
              </span>
            )}
          </div>

          {/* PDF / Image / fallback viewer */}
          <div className="sdp-viewer">
            {loadingPreview ? (
              <div className="sdp-no-preview">
                <Loader2
                  size={28}
                  className="sdp-spinner"
                  style={{ color: 'var(--accent)' }}
                />
                <p>Cargando vista previa...</p>
              </div>
            ) : previewBlobUrl ? (
              isPdf ? (
                <iframe
                  key={previewBlobUrl}
                  src={`${previewBlobUrl}#toolbar=1&navpanes=0`}
                  title={tipoLabel}
                  className="sdp-iframe"
                />
              ) : isImage ? (
                <div className="sdp-no-preview">
                  <img
                    src={previewBlobUrl}
                    alt={tipoLabel}
                    className="sdp-image"
                  />
                </div>
              ) : (
                <div className="sdp-no-preview">
                  <FileText size={48} style={{ color: 'var(--text-muted)' }} />
                  <p>Vista previa no disponible para este tipo de archivo.</p>
                  <small className="sdp-no-preview-hint">
                    Descarga el archivo para visualizarlo.
                  </small>
                </div>
              )
            ) : previewError ? (
              <div className="sdp-no-preview">
                <FileText size={48} style={{ color: 'var(--text-muted)' }} />
                <p>No se pudo cargar la vista previa.</p>
                <small className="sdp-no-preview-hint">{previewError}</small>
              </div>
            ) : (
              <div className="sdp-no-preview">
                <FileText size={48} style={{ color: 'var(--text-muted)' }} />
                <p>Vista previa no disponible para este documento.</p>
              </div>
            )}
          </div>

          {/* Navigation arrows if multiple docs */}
          {documentos.length > 1 && (
            <div className="sdp-nav">
              <button
                type="button"
                className="sdp-nav-btn"
                disabled={safeActiveIdx === 0}
                onClick={() => setActiveIdx((i) => Math.max(i - 1, 0))}
                aria-label="Anterior"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="sdp-nav-info">
                {safeActiveIdx + 1} / {documentos.length}
              </span>
              <button
                type="button"
                className="sdp-nav-btn"
                disabled={safeActiveIdx === documentos.length - 1}
                onClick={() =>
                  setActiveIdx((i) => Math.min(i + 1, documentos.length - 1))
                }
                aria-label="Siguiente"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>

        {/* ── Validation Panel (Analysts only) ── */}
        {isAnalyst && (
          <div className="sdp-validation-panel">
            <div className="sdp-validation-header">
              <h4 className="sdp-validation-title">Validación de Documento</h4>
              <p className="sdp-validation-subtitle">{tipoLabel}</p>
            </div>

            <div className="sdp-validation-form">
              <label className="sdp-validation-label">
                Decisión de Validación
              </label>
              <div className="sdp-validation-buttons">
                <Button
                  type="button"
                  className={`sdp-validation-btn sdp-validation-btn--approve${activeDecision.status === 'APROBADO' ? ' active' : ''}`}
                  onClick={() => handleStatusChange('APROBADO')}
                >
                  <CheckCircle size={15} />
                  <span>Aprobar</span>
                </Button>
                <Button
                  type="button"
                  className={`sdp-validation-btn sdp-validation-btn--reject${activeDecision.status === 'RECHAZADO' ? ' active' : ''}`}
                  onClick={() => handleStatusChange('RECHAZADO')}
                >
                  <XCircle size={15} />
                  <span>Rechazar</span>
                </Button>
              </div>

              <div className="sdp-observation-section">
                <div className="sdp-observation-header">
                  <label className="sdp-validation-label">
                    Observación{' '}
                    {activeDecision.status === 'RECHAZADO' && (
                      <span className="sdp-required-star">*</span>
                    )}
                  </label>
                  <span className="sdp-char-count">
                    {activeDecision.observation.length} / 300
                  </span>
                </div>
                <textarea
                  className="sdp-textarea"
                  value={activeDecision.observation}
                  onChange={(e) => handleObservationChange(e.target.value)}
                  placeholder={
                    activeDecision.status === 'RECHAZADO'
                      ? 'Explique claramente el motivo del rechazo (obligatorio)...'
                      : 'Añada una observación opcional...'
                  }
                  maxLength={300}
                />

                {/* Quick observation templates */}
                <div className="sdp-quick-obs">
                  <span className="sdp-quick-obs-title">Plantillas rápidas:</span>
                  <div className="sdp-quick-obs-tags">
                    {QUICK_OBSERVATIONS.map((obsText) => (
                      <button
                        key={obsText}
                        type="button"
                        className="sdp-quick-tag"
                        onClick={() => handleQuickObs(obsText)}
                      >
                        {obsText}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Panel Footer: Save and summary */}
            <div className="sdp-validation-footer">
              <div className="sdp-validation-summary">
                {hasChanges ? (
                  <span className="sdp-summary-text">
                    Tiene cambios pendientes por guardar.
                  </span>
                ) : (
                  <span className="sdp-summary-text sdp-summary-text--empty">
                    No hay cambios sin guardar.
                  </span>
                )}
                {hasErrors && (
                  <span className="sdp-error-text">
                    * Ingrese observación para los documentos rechazados.
                  </span>
                )}
                {hasPending && (
                  <span className="sdp-error-text">
                    * Debe validar todos los documentos.
                  </span>
                )}
              </div>

              <Button
                type="button"
                disabled={!hasChanges || hasErrors || hasPending || isSaving}
                onClick={handleSaveValidation}
                leftIcon={<Save size={15} />}
                variant="dashed"
                isLoading={isSaving}
                color="primary"
                size="xs"
                fullWidth
              >
                {isSaving ? (
                  <div className="sdp-saving-label">
                    <Loader2 className="sdp-spinner" size={15} />
                    <span>Guardando...</span>
                  </div>
                ) : (
                  <span>Guardar Validación</span>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  };

// ─── Component ─────────────────────────────────────────────────────────────────

export const SolicitudDocumentPreviewModal: React.FC<
  SolicitudDocumentPreviewModalProps
> = ({ isOpen, onClose, documentos, solicitudNumero, ...contentProps }) => {
  const shouldOpen = isOpen && documentos.length > 0;

  return (
    <Modal
      isOpen={shouldOpen}
      onClose={onClose}
      title="Documentos adjuntos"
      description={solicitudNumero}
      icon={<FileText size={20} color="#ffffff" />}
      headerColor="indigo"
      size="full"
    >
      {shouldOpen && (
        <SolicitudDocumentPreviewModalContent
          onClose={onClose}
          documentos={documentos}
          {...contentProps}
        />
      )}
    </Modal>
  );
};
