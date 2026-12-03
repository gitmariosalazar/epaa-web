import React, { useEffect, useMemo, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import {
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  ExternalLink,
  Loader2,
  Save,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';
import type {
  OwnerDocumentDecisionDto,
  OwnerDocumentResponseDto,
  OwnerDocumentValidationStatus,
} from '../../domain/dto/owner-process.dto';
import { useOwnerProcessContext } from '../context/OwnerProcessContext';
import {
  formatFileSize,
  QUICK_OWNER_REJECTION_OBSERVATIONS,
} from '../config/ownerProcessConfig';
import { OwnerDocumentStatusBadge } from './OwnerProcessStatusBadge';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';

interface DecisionDraft {
  status: OwnerDocumentValidationStatus;
  observation: string;
}

interface OwnerDocumentValidationModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  documents: OwnerDocumentResponseDto[];
  canValidate: boolean;
  initialDocumentId?: string;
  onValidationSuccess?: () => void;
}

function mapStorageStatusToDecision(
  storageStatus: string,
): OwnerDocumentValidationStatus {
  const upper = (storageStatus || '').toUpperCase();
  if (upper === 'APROBADO') return 'APROBADO';
  if (upper === 'RECHAZADO') return 'RECHAZADO';
  return 'PENDIENTE';
}

export const OwnerDocumentValidationModal: React.FC<
  OwnerDocumentValidationModalProps
> = ({
  isOpen,
  onClose,
  requestId,
  requestNumber,
  documents,
  canValidate,
  initialDocumentId,
  onValidationSuccess,
}) => {
  const { validateDocumentsUseCase, getUnifiedDocumentPreviewUseCase } =
    useOwnerProcessContext();

  const [activeIndex, setActiveIndex] = useState(0);
  const [decisions, setDecisions] = useState<Record<string, DecisionDraft>>({});
  const [generalComment, setGeneralComment] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewMime, setPreviewMime] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const initialMap: Record<string, DecisionDraft> = {};
    for (const doc of documents) {
      initialMap[doc.documentId] = {
        status: mapStorageStatusToDecision(doc.status),
        observation: doc.rejectionReason ?? '',
      };
    }
    setDecisions(initialMap);
    setGeneralComment('');

    if (initialDocumentId) {
      const idx = documents.findIndex(
        (d) => d.documentId === initialDocumentId,
      );
      setActiveIndex(idx >= 0 ? idx : 0);
    } else {
      setActiveIndex(0);
    }
  }, [isOpen, documents, initialDocumentId]);

  const activeDoc = documents[activeIndex] ?? null;
  const activeDecision: DecisionDraft = useMemo(() => {
    if (!activeDoc) return { status: 'PENDIENTE', observation: '' };
    return (
      decisions[activeDoc.documentId] ?? {
        status: mapStorageStatusToDecision(activeDoc.status),
        observation: activeDoc.rejectionReason ?? '',
      }
    );
  }, [activeDoc, decisions]);

  useEffect(() => {
    if (!isOpen || !activeDoc) return;
    let cancelled = false;
    setPreviewLoading(true);
    setPreviewError(null);
    setPreviewUrl(null);
    setPreviewMime(activeDoc.mimeType || null);

    getUnifiedDocumentPreviewUseCase
      .execute(activeDoc.documentId)
      .then((meta) => {
        if (cancelled) return;
        setPreviewUrl(meta.downloadUrl ?? null);
        setPreviewMime(meta.mime_type || activeDoc.mimeType || null);
        if (!meta.downloadUrl) {
          setPreviewError(
            'El servicio de documentos no retornó URL de vista previa.',
          );
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setPreviewError(
          extractOwnerProcessErrorMessage(
            err,
            'No se pudo obtener la vista previa del documento.',
          ),
        );
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, activeDoc, getUnifiedDocumentPreviewUseCase]);

  const setActiveDecisionStatus = (status: OwnerDocumentValidationStatus) => {
    if (!activeDoc || !canValidate) return;
    setDecisions((prev) => ({
      ...prev,
      [activeDoc.documentId]: {
        status,
        observation:
          status === 'RECHAZADO'
            ? prev[activeDoc.documentId]?.observation ?? ''
            : '',
      },
    }));
  };

  const setActiveObservation = (observation: string) => {
    if (!activeDoc || !canValidate) return;
    setDecisions((prev) => ({
      ...prev,
      [activeDoc.documentId]: {
        status: prev[activeDoc.documentId]?.status ?? 'RECHAZADO',
        observation,
      },
    }));
  };

  const approveAll = () => {
    if (!canValidate) return;
    const next: Record<string, DecisionDraft> = {};
    for (const doc of documents) {
      next[doc.documentId] = { status: 'APROBADO', observation: '' };
    }
    setDecisions(next);
  };

  const summaryCounts = useMemo(() => {
    let approved = 0;
    let rejected = 0;
    let pending = 0;
    for (const doc of documents) {
      const st =
        decisions[doc.documentId]?.status ??
        mapStorageStatusToDecision(doc.status);
      if (st === 'APROBADO') approved += 1;
      else if (st === 'RECHAZADO') rejected += 1;
      else pending += 1;
    }
    return { approved, rejected, pending };
  }, [documents, decisions]);

  const handleSubmitValidation = async () => {
    if (!canValidate) return;

    const payloadDecisions: OwnerDocumentDecisionDto[] = documents.map(
      (doc) => {
        const entry = decisions[doc.documentId] ?? {
          status: mapStorageStatusToDecision(doc.status),
          observation: doc.rejectionReason ?? '',
        };
        return {
          documentId: doc.documentId,
          validationStatus: entry.status,
          observation:
            entry.status === 'RECHAZADO' ? entry.observation.trim() : undefined,
        };
      },
    );

    const missingObs = payloadDecisions.find(
      (d) => d.validationStatus === 'RECHAZADO' && !d.observation,
    );
    if (missingObs) {
      const targetIdx = documents.findIndex(
        (d) => d.documentId === missingObs.documentId,
      );
      if (targetIdx >= 0) setActiveIndex(targetIdx);
      MessageToastCustom(
        'warning',
        'Debe ingresar una observación obligatoria en cada documento marcado como RECHAZADO.',
        'Observación requerida',
      );
      return;
    }

    setIsSaving(true);
    try {
      const res = await validateDocumentsUseCase.execute(requestId, {
        decisions: payloadDecisions,
        generalComment: generalComment.trim() || undefined,
      });

      MessageToastCustom(
        'success',
        res.statusChanged
          ? `Expediente validado. Estado actualizado a ${res.newStatus}.`
          : 'Decisiones documentales registradas correctamente.',
        'Validación documental',
      );
      onValidationSuccess?.();
      onClose();
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractOwnerProcessErrorMessage(
          err,
          'Error al guardar la validación documental.',
        ),
        'Error de validación',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const isImage = Boolean(previewMime?.startsWith('image/'));
  const isPdf = Boolean(
    previewMime?.includes('pdf') ||
      activeDoc?.originalName.toLowerCase().endsWith('.pdf'),
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      headerColor="orange"
      icon={<FileText size={18} />}
      title={`Expediente Documental — ${requestNumber}`}
      description={
        canValidate
          ? 'Revise cada documento y marque APROBADO o RECHAZADO. Si todos se aprueban el trámite avanza a DOCS_APPROVED.'
          : 'Modo consulta de los documentos adjuntos al expediente de Cambio de Propietario.'
      }
      footer={
        <div className="op-modal-footer">
          <div className="op-modal-footer__summary">
            <span className="op-pill op-pill--success">
              Aprobados: {summaryCounts.approved}
            </span>
            <span className="op-pill op-pill--danger">
              Rechazados: {summaryCounts.rejected}
            </span>
            <span className="op-pill op-pill--warn">
              Pendientes: {summaryCounts.pending}
            </span>
          </div>
          <div className="op-modal-footer__actions">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cerrar
            </Button>
            {canValidate && (
              <>
                <Button
                  variant="subtle"
                  color="green"
                  size="sm"
                  onClick={approveAll}
                  disabled={isSaving}
                >
                  Aprobar todos
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => void handleSubmitValidation()}
                  isLoading={isSaving}
                  leftIcon={<Save size={14} />}
                >
                  Guardar validación
                </Button>
              </>
            )}
          </div>
        </div>
      }
    >
      <div className="op-doc-modal-grid">
        {/* Lista lateral de documentos */}
        <aside className="op-doc-modal-sidebar">
          <div className="op-doc-modal-sidebar__title">
            Documentos ({documents.length})
          </div>
          <div className="op-doc-modal-list">
            {documents.map((doc, idx) => {
              const draft = decisions[doc.documentId];
              const currentDecision =
                draft?.status ?? mapStorageStatusToDecision(doc.status);
              return (
                <button
                  key={doc.documentId}
                  type="button"
                  className={`op-doc-modal-item ${idx === activeIndex ? 'is-active' : ''}`}
                  onClick={() => setActiveIndex(idx)}
                >
                  <div className="op-doc-modal-item__top">
                    <span className="op-doc-modal-item__name">
                      {doc.documentTypeName}
                    </span>
                    <OwnerDocumentStatusBadge
                      status={canValidate ? currentDecision : doc.status}
                    />
                  </div>
                  <span className="op-doc-modal-item__file">
                    {doc.originalName} · {formatFileSize(doc.fileSizeBytes)}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Visor + panel de decisión */}
        <section className="op-doc-modal-viewer">
          {activeDoc ? (
            <>
              <div className="op-doc-modal-toolbar">
                <div>
                  <strong>{activeDoc.documentTypeName}</strong>
                  <span className="op-muted-inline">
                    ({activeDoc.documentTypeCode}) · {activeDoc.originalName}
                  </span>
                </div>
                <div className="op-doc-modal-toolbar__nav">
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={activeIndex <= 0}
                    onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                    leftIcon={<ChevronLeft size={13} />}
                  >
                    Anterior
                  </Button>
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={activeIndex >= documents.length - 1}
                    onClick={() =>
                      setActiveIndex((i) =>
                        Math.min(documents.length - 1, i + 1),
                      )
                    }
                    rightIcon={<ChevronRight size={13} />}
                  >
                    Siguiente
                  </Button>
                  {previewUrl && (
                    <a
                      href={previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="op-external-link"
                    >
                      <ExternalLink size={13} /> Abrir
                    </a>
                  )}
                </div>
              </div>

              <div className="op-doc-preview-box">
                {previewLoading && (
                  <div className="op-doc-preview-empty">
                    <Loader2 size={24} className="op-spin" />
                    <span>Cargando vista previa segura...</span>
                  </div>
                )}
                {!previewLoading && previewError && (
                  <div className="op-doc-preview-empty">
                    <AlertTriangle size={24} />
                    <span>{previewError}</span>
                  </div>
                )}
                {!previewLoading && !previewError && previewUrl && isImage && (
                  <img
                    src={previewUrl}
                    alt={activeDoc.originalName}
                    className="op-doc-preview-img"
                  />
                )}
                {!previewLoading && !previewError && previewUrl && !isImage && isPdf && (
                  <iframe
                    src={previewUrl}
                    title={activeDoc.originalName}
                    className="op-doc-preview-iframe"
                  />
                )}
                {!previewLoading && !previewError && previewUrl && !isImage && !isPdf && (
                  <div className="op-doc-preview-empty">
                    <FileText size={28} />
                    <span>
                      Archivo listo para descarga ({activeDoc.mimeType}).
                    </span>
                    <a
                      href={previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="op-external-link"
                    >
                      <ExternalLink size={14} /> Descargar / Ver archivo
                    </a>
                  </div>
                )}
              </div>

              {canValidate ? (
                <div className="op-decision-panel">
                  <div className="op-decision-buttons">
                    <button
                      type="button"
                      className={`op-decision-btn op-decision-btn--approve ${
                        activeDecision.status === 'APROBADO' ? 'is-selected' : ''
                      }`}
                      onClick={() => setActiveDecisionStatus('APROBADO')}
                    >
                      <CheckCircle2 size={15} /> Aprobar
                    </button>
                    <button
                      type="button"
                      className={`op-decision-btn op-decision-btn--reject ${
                        activeDecision.status === 'RECHAZADO' ? 'is-selected' : ''
                      }`}
                      onClick={() => setActiveDecisionStatus('RECHAZADO')}
                    >
                      <XCircle size={15} /> Rechazar
                    </button>
                    <button
                      type="button"
                      className={`op-decision-btn op-decision-btn--pending ${
                        activeDecision.status === 'PENDIENTE' ? 'is-selected' : ''
                      }`}
                      onClick={() => setActiveDecisionStatus('PENDIENTE')}
                    >
                      <Clock size={15} /> Pendiente
                    </button>
                  </div>

                  {activeDecision.status === 'RECHAZADO' && (
                    <div className="op-rejection-box">
                      <label className="op-field-label">
                        Motivo de rechazo (obligatorio) *
                      </label>
                      <div className="op-quick-chips">
                        {QUICK_OWNER_REJECTION_OBSERVATIONS.map((obs) => (
                          <button
                            key={obs}
                            type="button"
                            className="op-quick-chip"
                            onClick={() => setActiveObservation(obs)}
                          >
                            {obs}
                          </button>
                        ))}
                      </div>
                      <textarea
                        className="op-textarea"
                        rows={2}
                        value={activeDecision.observation}
                        onChange={(e) => setActiveObservation(e.target.value)}
                        placeholder="Explique claramente qué debe corregir el ciudadano..."
                      />
                    </div>
                  )}

                  <div className="op-general-comment">
                    <label className="op-field-label">
                      Comentario general de revisión (opcional)
                    </label>
                    <input
                      type="text"
                      className="op-text-input"
                      value={generalComment}
                      onChange={(e) => setGeneralComment(e.target.value)}
                      placeholder="Nota general para el historial de la solicitud..."
                    />
                  </div>
                </div>
              ) : (
                activeDoc.rejectionReason && (
                  <div className="op-alert op-alert--danger">
                    <AlertTriangle size={15} />
                    <span>
                      <strong>Observación de rechazo:</strong>{' '}
                      {activeDoc.rejectionReason}
                    </span>
                  </div>
                )
              )}
            </>
          ) : (
            <div className="op-doc-preview-empty">
              No hay documentos adjuntos en este expediente.
            </div>
          )}
        </section>
      </div>
    </Modal>
  );
};
