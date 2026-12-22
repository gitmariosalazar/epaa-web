import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import { DocumentPreviewModal } from '@/shared/presentation/components/DocumentPreviewModal';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  ExternalLink,
  Eye,
  FileCheck,
  FileText,
  History,
  RefreshCw,
  ShieldCheck,
  Upload,
  Wrench,
  XCircle
} from 'lucide-react';
import type {
  SuspensionHistoryEntryResponseDto,
  SuspensionRequestResponseDto,
  SuspensionStatus
} from '../../domain/dto/suspension-process.dto';
import { useSuspensionProcessContext } from '../context/SuspensionProcessContext';
import {
  SuspensionDocumentStatusBadge,
  SuspensionStatusBadge,
  SuspensionTypeBadge
} from '../components/SuspensionStatusBadge';
import { SuspensionDocumentValidationModal } from '../components/SuspensionDocumentValidationModal';
import { SuspensionDocumentResubmitModal } from '../components/SuspensionDocumentResubmitModal';
import { SuspensionPaymentReceiptUploadModal } from '../components/SuspensionPaymentReceiptUploadModal';
import { SuspensionPaymentReceiptValidationModal } from '../components/SuspensionPaymentReceiptValidationModal';
import { EmitSuspensionCutOrderModal } from '../components/EmitSuspensionCutOrderModal';
import { SuspensionFieldEvidenceModal } from '../components/SuspensionFieldEvidenceModal';
import { SuspensionStatusAdvanceModal } from '../components/SuspensionStatusAdvanceModal';
import { SuspensionKardexTimeline } from '../components/SuspensionKardexTimeline';
import {
  buildKardexEntryPreviewRequest,
  useSuspensionDocumentPreview
} from '../hooks/useSuspensionDocumentPreview';
import {
  extractAdditionalDataString,
  findActivePaymentOrderReceipt,
  formatFileSize,
  formatSuspensionDate,
  SUSPENSION_CHANNEL_LABELS,
  SUSPENSION_TYPE_CONFIG
} from '../config/suspensionProcessConfig';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';
import '../styles/SuspensionProcess.css';
import { Alert } from '@/shared/presentation/components/Alert';

export const SuspensionRequestDetailPage: React.FC = () => {
  const { requestId = '' } = useParams<{ requestId: string }>();
  const navigate = useNavigate();
  const { getRequestDetailUseCase, getHistoryByConnectionUseCase } =
    useSuspensionProcessContext();
  const kardexDocumentPreview = useSuspensionDocumentPreview();

  const [request, setRequest] = useState<SuspensionRequestResponseDto | null>(
    null
  );
  const [connectionHistory, setConnectionHistory] = useState<
    SuspensionHistoryEntryResponseDto[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [docsModalOpen, setDocsModalOpen] = useState(false);
  const [selectedDocId, setSelectedDocId] = useState<string | undefined>(
    undefined
  );
  const [resubmitModalOpen, setResubmitModalOpen] = useState(false);
  const [paymentUploadOpen, setPaymentUploadOpen] = useState(false);
  const [paymentValidateOpen, setPaymentValidateOpen] = useState(false);
  const [cutOrderModalOpen, setCutOrderModalOpen] = useState(false);
  const [fieldEvidenceOpen, setFieldEvidenceOpen] = useState(false);
  const [advanceTargetStatus, setAdvanceTargetStatus] =
    useState<SuspensionStatus | null>(null);

  const refresh = useCallback(async () => {
    if (!requestId) return;
    setIsLoading(true);
    setError(null);
    try {
      const detail = await getRequestDetailUseCase.execute(requestId);
      setRequest(detail);
      if (detail.connectionId) {
        const hist = await getHistoryByConnectionUseCase
          .execute(detail.connectionId)
          .catch(() => []);
        setConnectionHistory(hist);
      } else {
        setConnectionHistory([]);
      }
    } catch (err: unknown) {
      setError(
        extractSuspensionProcessErrorMessage(
          err,
          'No se pudo cargar el detalle de la solicitud de suspensión.'
        )
      );
    } finally {
      setIsLoading(false);
    }
  }, [requestId, getRequestDetailUseCase, getHistoryByConnectionUseCase]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const currentStepOrder = useMemo(() => {
    if (!request?.stepper?.length) return 0;
    const match = request.stepper.find(
      (st) => st.statusCode === request.status
    );
    return match?.stepOrder ?? 0;
  }, [request]);

  const { openPreview: openKardexPreview } = kardexDocumentPreview;

  const handlePreviewKardexDocument = useCallback(
    (entry: SuspensionHistoryEntryResponseDto) => {
      const previewRequest = buildKardexEntryPreviewRequest(entry);
      if (!previewRequest) return;
      void openKardexPreview(previewRequest);
    },
    [openKardexPreview]
  );

  if (isLoading) {
    return (
      <PageLayout>
        <div className="sp-page">
          <div className="sp-empty-box">
            <CircularProgress className="circular-progress" />
          </div>
        </div>
      </PageLayout>
    );
  }

  if (error || !request) {
    return (
      <PageLayout>
        <div className="sp-page">
          <div className="sp-alert sp-alert--danger">
            <div className="sp-alert__content">
              <AlertTriangle size={18} />
              <span>{error || 'Solicitud de suspensión no encontrada.'}</span>
            </div>
          </div>
          <Button
            size="xs"
            variant="dashed"
            onClick={() => navigate('/suspension-process/list')}
            leftIcon={<ArrowLeft size={14} />}
          >
            Volver al listado
          </Button>
        </div>
      </PageLayout>
    );
  }

  const isTerminal =
    request.status === 'SUMINISTRO_ACTIVO' || request.status === 'ANULADA';
  const canValidateDocs = request.status === 'DOCS_SUBMITTED';
  const canResubmitDocs = request.status === 'DOCS_REJECTED';

  const paymentOrderRefVal = extractAdditionalDataString(
    request.additionalData,
    'orden_pago_referencia'
  );
  const paymentRefVal = extractAdditionalDataString(
    request.additionalData,
    'referencia_pago'
  );
  const sealNumberVal = extractAdditionalDataString(
    request.additionalData,
    'numero_sello'
  );
  const cutoffReadingVal = extractAdditionalDataString(
    request.additionalData,
    'lectura_corte'
  );
  const workOrderCodeVal = extractAdditionalDataString(
    request.additionalData,
    'orden_trabajo_codigo'
  );
  const workOrderTypeVal = extractAdditionalDataString(
    request.additionalData,
    'orden_trabajo_tipo'
  );
  const scheduledCutDateVal = extractAdditionalDataString(
    request.additionalData,
    'fecha_programada_corte'
  );

  const activePaymentReceipt = findActivePaymentOrderReceipt(
    request.documents,
    request.additionalData
  );
  const paymentReceiptStatus = (
    activePaymentReceipt?.status ?? ''
  ).toUpperCase();
  const canUploadPaymentReceipt =
    request.status === 'PAGO_PENDIENTE' && paymentReceiptStatus !== 'APROBADO';
  const canValidatePaymentReceipt =
    request.status === 'PAGO_PENDIENTE' &&
    activePaymentReceipt !== null &&
    paymentReceiptStatus !== 'APROBADO';

  const canUploadFieldEvidence =
    request.status === 'PAGO_CONFIRMADO' ||
    request.status === 'OT_INSTALACION_EMITIDA' ||
    request.status === 'INSTALACION_EN_PROCESO' ||
    request.status === 'INSTALACION_COMPLETADA';

  const typeCfg = SUSPENSION_TYPE_CONFIG[request.suspensionType];

  const openDocumentModal = (docId?: string) => {
    setSelectedDocId(docId);
    setDocsModalOpen(true);
  };

  return (
    <PageLayout>
      <div className="op-page">
        {/* Header */}
        <header className="op-header">
          <div className="op-header__left">
            <Button
              size="xs"
              variant="dashed"
              onClick={() => navigate('/suspension-process/list')}
              leftIcon={<ArrowLeft size={14} />}
            >
              Volver
            </Button>
            <div className="op-header__icon">
              <XCircle size={14} />
            </div>
            <div>
              <h1 className="op-header__title">{request.requestNumber}</h1>
              <p className="op-header__subtitle">
                Suspensión de Servicio (Trámite 7) · Acometida{' '}
                <strong>{request.connectionId ?? '—'}</strong> · Creada{' '}
                {formatSuspensionDate(request.createdAt)}
              </p>
            </div>
          </div>

          <div className="op-header__actions">
            <SuspensionTypeBadge type={request.suspensionType} />
            <SuspensionStatusBadge status={request.status} />
            <Button
              size="xs"
              variant="dashed"
              onClick={() => void refresh()}
              leftIcon={<RefreshCw size={14} />}
            >
              Actualizar
            </Button>
          </div>
        </header>

        {/* Stepper Dinámico (11 pasos oficiales de PostgreSQL) */}
        {request.stepper.length > 0 && (
          <section className="sp-card">
            <div className="sp-card__body">
              <div className="sp-stepper">
                {request.stepper.map((st) => {
                  const isCurrent = st.statusCode === request.status;
                  const isRejectedStep =
                    st.statusCode === 'DOCS_REJECTED' && isCurrent;
                  const isDone =
                    !isCurrent &&
                    currentStepOrder > 0 &&
                    st.stepOrder < currentStepOrder &&
                    st.statusCode !== 'DOCS_REJECTED' &&
                    st.statusCode !== 'ANULADA';
                  return (
                    <div
                      key={st.statusCode}
                      className={`sp-step ${isRejectedStep
                        ? 'is-rejected'
                        : isCurrent
                          ? 'is-current'
                          : isDone
                            ? 'is-done'
                            : ''
                        }`}
                    >
                      <span className="sp-step__num">{st.stepOrder}</span>
                      <span>{st.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Alertas contextuales */}
        {request.status === 'DOCS_REJECTED' && (
          <div className="sp-alert sp-alert--danger">
            <div className="sp-alert__content">
              <AlertTriangle size={18} />
              <div>
                <strong>Expediente observado:</strong>{' '}
                {request.rejectionReason ||
                  'Uno o más documentos fueron observados.'}
              </div>
            </div>
          </div>
        )}

        {request.status === 'PAGO_PENDIENTE' && (
          <div
            className={`sp-alert ${paymentReceiptStatus === 'RECHAZADO'
              ? 'sp-alert--danger'
              : activePaymentReceipt
                ? 'sp-alert--info'
                : 'sp-alert--warning'
              }`}
          >
            <div className="sp-alert__content">
              <CreditCard size={18} />
              <div>
                {paymentReceiptStatus === 'RECHAZADO' ? (
                  <>
                    <strong>Comprobante de tasa ($25.00) rechazado:</strong>{' '}
                    {activePaymentReceipt?.rejectionReason}
                  </>
                ) : activePaymentReceipt ? (
                  <>
                    <strong>
                      Comprobante de tasa ($25.00) pendiente de verificación:
                    </strong>{' '}
                    <code>{activePaymentReceipt.originalName}</code>
                    {paymentRefVal ? ` (Ref: ${paymentRefVal})` : ''}.
                  </>
                ) : (
                  <>
                    <strong>
                      Orden de pago emitida ($25.00) — Pendiente comprobante:
                    </strong>{' '}
                    {paymentOrderRefVal ? `Orden #${paymentOrderRefVal}. ` : ''}
                    Aún no se ha cargado el comprobante de pago. El cliente o
                    ventanilla puede subirlo para luego validarlo o rechazarlo.
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {request.status === 'SUMINISTRO_ACTIVO' && (
          <Alert
            message={
              <div>
                <strong>Servicio suspendido en Catastro:</strong> la acometida{' '}
                <strong>{request.connectionId}</strong> pasó a estado{' '}
                <strong>
                  {typeCfg.targetStateId}: {typeCfg.targetStateName}
                </strong>
                , se registró el Kardex en{' '}
                <code>acometidas.acometida_estado_historial</code> y se replicó
                el expediente en <code>documents.relacion_acometida</code>.
              </div>
            }
            icon={<ShieldCheck size={22} />}
            type="success"
            dismissible={false}
          />
        )}

        <div className="sp-detail-layout">
          {/* Columna principal */}
          <div className="sp-stack">
            <section className="sp-card">
              <div className="sp-card__header">
                <div className="sp-card__header-left">
                  <XCircle size={16} />
                  <h2 className="sp-card__title">
                    Datos de la Solicitud de Suspensión
                  </h2>
                </div>
                <span className="sp-pill sp-pill--neutral">
                  {SUSPENSION_CHANNEL_LABELS[
                    request.channel as keyof typeof SUSPENSION_CHANNEL_LABELS
                  ] ?? request.channel}
                </span>
              </div>
              <div className="sp-card__body sp-stack">
                <div className="sp-info-grid">
                  <div className="sp-info-item">
                    <span className="sp-info-item__label">Acometida</span>
                    <span className="sp-info-item__value">
                      {request.connectionId ?? '—'}
                    </span>
                  </div>
                  <div className="sp-info-item">
                    <span className="sp-info-item__label">Titular</span>
                    <span className="sp-info-item__value">
                      {request.clientName || request.clientId} (
                      {request.clientId})
                    </span>
                  </div>
                  <div className="sp-info-item">
                    <span className="sp-info-item__label">Modalidad</span>
                    <span className="sp-info-item__value">{typeCfg.label}</span>
                  </div>
                  <div className="sp-info-item">
                    <span className="sp-info-item__label">Estado destino</span>
                    <span className="sp-info-item__value">
                      {typeCfg.targetStateId}: {typeCfg.targetStateName}
                    </span>
                  </div>
                  <div className="sp-info-item">
                    <span className="sp-info-item__label">Clave catastral</span>
                    <span className="sp-info-item__value">
                      {request.cadastralKey ?? '—'}
                    </span>
                  </div>
                  <div className="sp-info-item">
                    <span className="sp-info-item__label">Dirección</span>
                    <span className="sp-info-item__value">
                      {request.address || '—'}
                    </span>
                  </div>
                  {paymentOrderRefVal && (
                    <div className="sp-info-item">
                      <span className="sp-info-item__label">
                        N° Orden de Pago
                      </span>
                      <span className="sp-info-item__value">
                        {paymentOrderRefVal}
                      </span>
                    </div>
                  )}
                  {paymentRefVal && (
                    <div className="sp-info-item">
                      <span className="sp-info-item__label">
                        Referencia de pago
                      </span>
                      <span className="sp-info-item__value">
                        {paymentRefVal}
                      </span>
                    </div>
                  )}
                  {sealNumberVal && (
                    <div className="sp-info-item">
                      <span className="sp-info-item__label">
                        N° Sello / Precinto
                      </span>
                      <span className="sp-info-item__value">
                        {sealNumberVal}
                      </span>
                    </div>
                  )}
                  {cutoffReadingVal && (
                    <div className="sp-info-item">
                      <span className="sp-info-item__label">
                        Lectura de corte
                      </span>
                      <span className="sp-info-item__value">
                        {cutoffReadingVal} m³
                      </span>
                    </div>
                  )}
                  {workOrderCodeVal && (
                    <div className="sp-info-item">
                      <span className="sp-info-item__label">
                        Orden de Trabajo (OT)
                      </span>
                      <span
                        className="sp-info-item__value"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          flexWrap: 'wrap'
                        }}
                      >
                        <strong>{workOrderCodeVal}</strong>
                        {workOrderTypeVal && (
                          <span className="sp-pill sp-pill--neutral">
                            {workOrderTypeVal}
                          </span>
                        )}
                        <Button
                          size="xs"
                          variant="dashed"
                          onClick={() =>
                            navigate(
                              `/work-orders/${encodeURIComponent(workOrderCodeVal)}`
                            )
                          }
                          leftIcon={<ExternalLink size={12} />}
                        >
                          Ver OT
                        </Button>
                      </span>
                    </div>
                  )}
                  {scheduledCutDateVal && (
                    <div className="sp-info-item">
                      <span className="sp-info-item__label">
                        Fecha programada de corte
                      </span>
                      <span className="sp-info-item__value">
                        {scheduledCutDateVal}
                      </span>
                    </div>
                  )}
                </div>

                {request.reason && (
                  <div className="sp-resubmit-card">
                    <span className="sp-info-item__label">
                      Motivo de la suspensión
                    </span>
                    <span style={{ fontSize: '0.86rem' }}>
                      {request.reason}
                    </span>
                  </div>
                )}
              </div>
            </section>

            {/* Expediente documental */}
            <section className="sp-card">
              <div className="sp-card__header">
                <div className="sp-card__header-left">
                  <FileText size={16} />
                  <h2 className="sp-card__title">
                    Expediente Documental ({request.documents.length})
                  </h2>
                </div>
                {canValidateDocs && request.documents.length > 0 && (
                  <Button
                    size="xs"
                    variant="dashed"
                    onClick={() => openDocumentModal()}
                    leftIcon={<FileCheck size={13} />}
                  >
                    Validar expediente
                  </Button>
                )}
              </div>
              <div className="sp-card__body">
                {request.documents.length === 0 ? (
                  <div className="sp-empty-box">Sin documentos adjuntos.</div>
                ) : (
                  <div className="sp-doc-list">
                    {request.documents.map((doc) => (
                      <div key={doc.documentId} className="sp-doc-row">
                        <div className="sp-doc-row__info">
                          <div className="sp-doc-row__title">
                            <span>{doc.documentTypeName}</span>
                            <SuspensionDocumentStatusBadge
                              status={doc.status}
                            />
                            {doc.replacedDocumentId && (
                              <span className="sp-pill sp-pill--neutral">
                                Reemplazo
                              </span>
                            )}
                          </div>
                          <span className="sp-doc-row__sub">
                            {doc.originalName} ·{' '}
                            {formatFileSize(doc.fileSizeBytes)} ·{' '}
                            {formatSuspensionDate(doc.createdAt)}
                          </span>
                          {doc.rejectionReason && (
                            <span className="sp-doc-row__reason">
                              Motivo rechazo: {doc.rejectionReason}
                            </span>
                          )}
                        </div>
                        <Button
                          size="xs"
                          variant="dashed"
                          onClick={() => openDocumentModal(doc.documentId)}
                          leftIcon={<Eye size={13} />}
                        >
                          Ver
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Kardex de la acometida */}
            <section className="sp-card">
              <div className="sp-card__header">
                <div className="sp-card__header-left">
                  <History size={16} />
                  <h2 className="sp-card__title">
                    Kardex de Suspensiones de la Acometida (
                    {connectionHistory.length})
                  </h2>
                </div>
              </div>
              <div className="sp-card__body">
                <SuspensionKardexTimeline
                  entries={connectionHistory}
                  onPreviewDocument={handlePreviewKardexDocument}
                  loadingDocumentId={
                    kardexDocumentPreview.isLoading
                      ? kardexDocumentPreview.activeDocumentId
                      : null
                  }
                />
              </div>
            </section>
          </div>

          {/* Panel lateral: Acciones del Proceso + Historial */}
          <aside className="sp-stack">
            <section className="sp-card">
              <div className="sp-card__header">
                <div className="sp-card__header-left">
                  <CheckCircle2 size={16} />
                  <h2 className="sp-card__title">Acciones del Proceso</h2>
                </div>
              </div>
              <div className="sp-card__body sp-stack">
                {canValidateDocs && (
                  <button
                    type="button"
                    className="sp-phase-btn"
                    style={
                      {
                        '--phase-color': '#2563eb',
                        '--phase-bg': 'rgba(37, 99, 235, 0.12)'
                      } as React.CSSProperties
                    }
                    onClick={() => openDocumentModal()}
                  >
                    <div className="sp-phase-btn__icon">
                      <FileCheck size={18} />
                    </div>
                    <div className="sp-phase-btn__body">
                      <span className="sp-phase-btn__label">
                        Validar Expediente Documental
                      </span>
                      <span className="sp-phase-btn__desc">
                        Verificar solvencia y aprobar o rechazar cada archivo
                      </span>
                    </div>
                  </button>
                )}

                {canResubmitDocs && (
                  <button
                    type="button"
                    className="sp-phase-btn"
                    style={
                      {
                        '--phase-color': '#d97706',
                        '--phase-bg': 'rgba(217, 119, 6, 0.12)'
                      } as React.CSSProperties
                    }
                    onClick={() => setResubmitModalOpen(true)}
                  >
                    <div className="sp-phase-btn__icon">
                      <Upload size={18} />
                    </div>
                    <div className="sp-phase-btn__body">
                      <span className="sp-phase-btn__label">
                        Subsanar Documentos Rechazados
                      </span>
                      <span className="sp-phase-btn__desc">
                        Cargar archivos corregidos en ventanilla
                      </span>
                    </div>
                  </button>
                )}

                {request.status === 'DOCS_APPROVED' && (
                  <>
                    <button
                      type="button"
                      className="sp-phase-btn"
                      style={
                        {
                          '--phase-color': '#d97706',
                          '--phase-bg': 'rgba(217, 119, 6, 0.12)'
                        } as React.CSSProperties
                      }
                      onClick={() => setAdvanceTargetStatus('PAGO_PENDIENTE')}
                    >
                      <div className="sp-phase-btn__icon">
                        <CreditCard size={18} />
                      </div>
                      <div className="sp-phase-btn__body">
                        <span className="sp-phase-btn__label">
                          Emitir Orden de Pago (Tasa $25.00)
                        </span>
                        <span className="sp-phase-btn__desc">
                          Habilita carga y validación de comprobante de pago
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      className="sp-phase-btn"
                      style={
                        {
                          '--phase-color': '#0891b2',
                          '--phase-bg': 'rgba(8, 145, 178, 0.12)'
                        } as React.CSSProperties
                      }
                      onClick={() => setAdvanceTargetStatus('PAGO_CONFIRMADO')}
                    >
                      <div className="sp-phase-btn__icon">
                        <CheckCircle2 size={18} />
                      </div>
                      <div className="sp-phase-btn__body">
                        <span className="sp-phase-btn__label">
                          Confirmar Tasa ya Pagada ($25.00)
                        </span>
                        <span className="sp-phase-btn__desc">
                          Si el comprobante ya fue adjunto y verificado al
                          ingreso
                        </span>
                      </div>
                    </button>
                  </>
                )}

                {request.status === 'PAGO_PENDIENTE' && (
                  <>
                    {canValidatePaymentReceipt && (
                      <button
                        type="button"
                        className="sp-phase-btn"
                        style={
                          {
                            '--phase-color': '#2563eb',
                            '--phase-bg': 'rgba(37, 99, 235, 0.14)'
                          } as React.CSSProperties
                        }
                        onClick={() => setPaymentValidateOpen(true)}
                      >
                        <div className="sp-phase-btn__icon">
                          <FileCheck size={18} />
                        </div>
                        <div className="sp-phase-btn__body">
                          <span className="sp-phase-btn__label">
                            Validar o Rechazar Comprobante ($25.00)
                          </span>
                          <span className="sp-phase-btn__desc">
                            Ver comprobante y confirmar pago o rechazar con
                            motivo
                          </span>
                        </div>
                      </button>
                    )}

                    {canUploadPaymentReceipt && (
                      <button
                        type="button"
                        className="sp-phase-btn"
                        style={
                          {
                            '--phase-color': '#d97706',
                            '--phase-bg': 'rgba(217, 119, 6, 0.12)'
                          } as React.CSSProperties
                        }
                        onClick={() => setPaymentUploadOpen(true)}
                      >
                        <div className="sp-phase-btn__icon">
                          <Upload size={18} />
                        </div>
                        <div className="sp-phase-btn__body">
                          <span className="sp-phase-btn__label">
                            {activePaymentReceipt
                              ? 'Reemplazar Comprobante de Pago'
                              : 'Subir Comprobante de Pago ($25.00)'}
                          </span>
                          <span className="sp-phase-btn__desc">
                            Adjuntar comprobante en ventanilla
                          </span>
                        </div>
                      </button>
                    )}

                    <button
                      type="button"
                      className="sp-phase-btn"
                      style={
                        {
                          '--phase-color': '#0891b2',
                          '--phase-bg': 'rgba(8, 145, 178, 0.12)'
                        } as React.CSSProperties
                      }
                      onClick={() => setAdvanceTargetStatus('PAGO_CONFIRMADO')}
                    >
                      <div className="sp-phase-btn__icon">
                        <CreditCard size={18} />
                      </div>
                      <div className="sp-phase-btn__body">
                        <span className="sp-phase-btn__label">
                          Confirmar Pago Manual (Caja)
                        </span>
                        <span className="sp-phase-btn__desc">
                          Avanza directamente a PAGO_CONFIRMADO
                        </span>
                      </div>
                    </button>
                  </>
                )}

                {request.status === 'PAGO_CONFIRMADO' && (
                  <button
                    type="button"
                    className="sp-phase-btn"
                    style={
                      {
                        '--phase-color': '#4f46e5',
                        '--phase-bg': 'rgba(79, 70, 229, 0.12)'
                      } as React.CSSProperties
                    }
                    onClick={() => setCutOrderModalOpen(true)}
                  >
                    <div className="sp-phase-btn__icon">
                      <Wrench size={18} />
                    </div>
                    <div className="sp-phase-btn__body">
                      <span className="sp-phase-btn__label">
                        Emitir Orden de Corte a Cuadrilla
                      </span>
                      <span className="sp-phase-btn__desc">
                        Genera la Orden de Trabajo en work_orders y asigna
                        técnico
                      </span>
                    </div>
                  </button>
                )}

                {workOrderCodeVal && !isTerminal && (
                  <button
                    type="button"
                    className="sp-phase-btn"
                    style={
                      {
                        '--phase-color': '#0284c7',
                        '--phase-bg': 'rgba(2, 132, 199, 0.12)'
                      } as React.CSSProperties
                    }
                    onClick={() =>
                      navigate(
                        `/work-orders/${encodeURIComponent(workOrderCodeVal)}`
                      )
                    }
                  >
                    <div className="sp-phase-btn__icon">
                      <ClipboardList size={18} />
                    </div>
                    <div className="sp-phase-btn__body">
                      <span className="sp-phase-btn__label">
                        Abrir Orden de Trabajo ({workOrderCodeVal})
                      </span>
                      <span className="sp-phase-btn__desc">
                        Gestionar seguimiento operativo de la OT en campo
                      </span>
                    </div>
                  </button>
                )}

                {request.status === 'OT_INSTALACION_EMITIDA' && (
                  <button
                    type="button"
                    className="sp-phase-btn"
                    style={
                      {
                        '--phase-color': '#7c3aed',
                        '--phase-bg': 'rgba(124, 58, 237, 0.12)'
                      } as React.CSSProperties
                    }
                    onClick={() =>
                      setAdvanceTargetStatus('INSTALACION_EN_PROCESO')
                    }
                  >
                    <div className="sp-phase-btn__icon">
                      <Wrench size={18} />
                    </div>
                    <div className="sp-phase-btn__body">
                      <span className="sp-phase-btn__label">
                        Iniciar Corte en Sitio
                      </span>
                      <span className="sp-phase-btn__desc">
                        Cuadrilla técnica ejecutando corte / precintado
                      </span>
                    </div>
                  </button>
                )}

                {canUploadFieldEvidence && (
                  <button
                    type="button"
                    className="sp-phase-btn"
                    style={
                      {
                        '--phase-color': '#10b981',
                        '--phase-bg': 'rgba(16, 185, 129, 0.12)'
                      } as React.CSSProperties
                    }
                    onClick={() => setFieldEvidenceOpen(true)}
                  >
                    <div className="sp-phase-btn__icon">
                      <Camera size={18} />
                    </div>
                    <div className="sp-phase-btn__body">
                      <span className="sp-phase-btn__label">
                        Subir Acta / Foto de Corte en Campo
                      </span>
                      <span className="sp-phase-btn__desc">
                        Adjunta EVIDENCIA_SUSPENSION (ID 9), sello y lectura
                      </span>
                    </div>
                  </button>
                )}

                {(request.status === 'INSTALACION_COMPLETADA' ||
                  request.status === 'INSTALACION_EN_PROCESO' ||
                  request.status === 'OT_INSTALACION_EMITIDA' ||
                  request.status === 'PAGO_CONFIRMADO') && (
                    <button
                      type="button"
                      className="sp-phase-btn"
                      style={
                        {
                          '--phase-color': '#dc2626',
                          '--phase-bg': 'rgba(220, 38, 38, 0.14)'
                        } as React.CSSProperties
                      }
                      onClick={() => setAdvanceTargetStatus('SUMINISTRO_ACTIVO')}
                    >
                      <div className="sp-phase-btn__icon">
                        <ShieldCheck size={18} />
                      </div>
                      <div className="sp-phase-btn__body">
                        <span className="sp-phase-btn__label">
                          Finalizar y Aplicar Suspensión en Catastro
                        </span>
                        <span className="sp-phase-btn__desc">
                          Pasa acometida a {typeCfg.targetStateName} y sincroniza
                          Legacy
                        </span>
                      </div>
                    </button>
                  )}

                {!isTerminal && (
                  <button
                    type="button"
                    className="sp-phase-btn"
                    style={
                      {
                        '--phase-color': '#64748b',
                        '--phase-bg': 'rgba(100, 116, 139, 0.12)'
                      } as React.CSSProperties
                    }
                    onClick={() => setAdvanceTargetStatus('ANULADA')}
                  >
                    <div className="sp-phase-btn__icon">
                      <XCircle size={18} />
                    </div>
                    <div className="sp-phase-btn__body">
                      <span className="sp-phase-btn__label">
                        Anular Solicitud
                      </span>
                      <span className="sp-phase-btn__desc">
                        Cancela el trámite sin alterar la acometida
                      </span>
                    </div>
                  </button>
                )}

                {isTerminal && (
                  <div className="sp-empty-box">
                    Trámite en estado terminal (
                    <strong>{request.status}</strong>
                    ).
                  </div>
                )}
              </div>
            </section>

            {/* Historial de estados */}
            <section className="sp-card">
              <div className="sp-card__header">
                <div className="sp-card__header-left">
                  <History size={16} />
                  <h2 className="sp-card__title">
                    Historial de Estados ({request.statusHistory.length})
                  </h2>
                </div>
              </div>
              <div className="sp-card__body">
                {request.statusHistory.length === 0 ? (
                  <div className="sp-empty-box">Sin eventos registrados.</div>
                ) : (
                  <div className="sp-timeline">
                    {request.statusHistory.map((item) => (
                      <div key={item.historyId} className="sp-timeline-item">
                        <span className="sp-timeline-item__top">
                          {item.previousStatus
                            ? `${item.previousStatus} → `
                            : ''}
                          {item.newStatus}
                        </span>
                        {item.comment && (
                          <span className="sp-timeline-item__comment">
                            {item.comment}
                          </span>
                        )}
                        <span className="sp-timeline-item__date">
                          {formatSuspensionDate(item.changedAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </aside>
        </div>

        {/* Modales */}
        <SuspensionDocumentValidationModal
          isOpen={docsModalOpen}
          onClose={() => setDocsModalOpen(false)}
          requestId={request.requestId}
          requestNumber={request.requestNumber}
          documents={request.documents}
          canValidate={canValidateDocs}
          initialDocumentId={selectedDocId}
          onValidationSuccess={() => void refresh()}
        />

        <SuspensionDocumentResubmitModal
          isOpen={resubmitModalOpen}
          onClose={() => setResubmitModalOpen(false)}
          requestId={request.requestId}
          requestNumber={request.requestNumber}
          documents={request.documents}
          onResubmitSuccess={() => void refresh()}
        />

        <SuspensionPaymentReceiptUploadModal
          isOpen={paymentUploadOpen}
          onClose={() => setPaymentUploadOpen(false)}
          requestId={request.requestId}
          requestNumber={request.requestNumber}
          existingReceipt={activePaymentReceipt}
          defaultPaymentReference={paymentRefVal ?? ''}
          onSuccess={() => void refresh()}
        />

        <SuspensionPaymentReceiptValidationModal
          isOpen={paymentValidateOpen}
          onClose={() => setPaymentValidateOpen(false)}
          requestId={request.requestId}
          requestNumber={request.requestNumber}
          receiptDocument={activePaymentReceipt}
          defaultPaymentReference={paymentRefVal ?? ''}
          onSuccess={() => void refresh()}
        />

        <EmitSuspensionCutOrderModal
          isOpen={cutOrderModalOpen}
          onClose={() => setCutOrderModalOpen(false)}
          requestId={request.requestId}
          requestNumber={request.requestNumber}
          connectionId={request.connectionId}
          suspensionType={request.suspensionType}
          onSuccess={() => void refresh()}
        />

        <SuspensionFieldEvidenceModal
          isOpen={fieldEvidenceOpen}
          onClose={() => setFieldEvidenceOpen(false)}
          requestId={request.requestId}
          requestNumber={request.requestNumber}
          suspensionType={request.suspensionType}
          onSuccess={() => void refresh()}
        />

        <SuspensionStatusAdvanceModal
          isOpen={advanceTargetStatus !== null}
          onClose={() => setAdvanceTargetStatus(null)}
          requestId={request.requestId}
          requestNumber={request.requestNumber}
          connectionId={request.connectionId}
          suspensionType={request.suspensionType}
          targetStatus={advanceTargetStatus}
          defaultPaymentReference={paymentRefVal ?? ''}
          defaultSealNumber={sealNumberVal ?? ''}
          defaultCutoffReading={cutoffReadingVal ?? ''}
          onSuccess={() => void refresh()}
        />

        <DocumentPreviewModal
          isOpen={kardexDocumentPreview.isOpen}
          onClose={kardexDocumentPreview.closePreview}
          documentUrl={kardexDocumentPreview.documentUrl}
          title={kardexDocumentPreview.title}
          description={kardexDocumentPreview.description}
          fileName={kardexDocumentPreview.fileName}
          mimeType={kardexDocumentPreview.mimeType}
          isLoading={kardexDocumentPreview.isLoading}
          isDownloading={kardexDocumentPreview.isDownloading}
          loadingMessage="Cargando vista previa del documento..."
          errorMessage={kardexDocumentPreview.errorMessage}
          onDownload={() => void kardexDocumentPreview.downloadDocument()}
          onOpenExternal={kardexDocumentPreview.openInNewTab}
          width='md'
        />
      </div>
    </PageLayout>
  );
};
