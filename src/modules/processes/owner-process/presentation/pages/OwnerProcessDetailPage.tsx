import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Eye,
  FileCheck,
  FileText,
  History,
  RefreshCw,
  ShieldCheck,
  Upload,
  Users,
  XCircle,
} from 'lucide-react';
import type { OwnerChangeStatus } from '../../domain/dto/owner-process.dto';
import { useOwnerProcessDetailViewModel } from '../hooks/useOwnerProcessDetailViewModel';
import {
  OwnerDocumentStatusBadge,
  OwnerProcessStatusBadge,
} from '../components/OwnerProcessStatusBadge';
import { OwnerDocumentValidationModal } from '../components/OwnerDocumentValidationModal';
import { OwnerDocumentResubmitModal } from '../components/OwnerDocumentResubmitModal';
import { OwnerPaymentReceiptUploadModal } from '../components/OwnerPaymentReceiptUploadModal';
import { OwnerPaymentReceiptValidationModal } from '../components/OwnerPaymentReceiptValidationModal';
import { OwnerStatusAdvanceModal } from '../components/OwnerStatusAdvanceModal';
import { OwnerKardexTimeline } from '../components/OwnerKardexTimeline';
import {
  extractAdditionalDataString,
  formatFileSize,
  formatOwnerDate,
  OWNER_CHANNEL_LABELS,
  OWNER_PERSON_TYPE_LABELS,
} from '../config/ownerProcessConfig';
import '../styles/OwnerProcess.css';

export const OwnerProcessDetailPage: React.FC = () => {
  const { requestId = '' } = useParams<{ requestId: string }>();
  const navigate = useNavigate();

  const { request, connectionHistory, isLoading, error, refresh } =
    useOwnerProcessDetailViewModel(requestId);

  const [docsModalOpen, setDocsModalOpen] = useState(false);
  const [selectedDocId, setSelectedDocId] = useState<string | undefined>(
    undefined,
  );
  const [resubmitModalOpen, setResubmitModalOpen] = useState(false);
  const [paymentUploadOpen, setPaymentUploadOpen] = useState(false);
  const [paymentValidateOpen, setPaymentValidateOpen] = useState(false);
  const [advanceTargetStatus, setAdvanceTargetStatus] =
    useState<OwnerChangeStatus | null>(null);

  const currentStepOrder = useMemo(() => {
    if (!request?.stepper?.length) return 0;
    const match = request.stepper.find(
      (st) => st.statusCode === request.status,
    );
    return match?.stepOrder ?? 0;
  }, [request]);

  if (isLoading) {
    return (
      <PageLayout>
        <div className="op-page">
          <div className="op-empty-box">
            <CircularProgress />
          </div>
        </div>
      </PageLayout>
    );
  }

  if (error || !request) {
    return (
      <PageLayout>
        <div className="op-page">
          <div className="op-alert op-alert--danger">
            <AlertTriangle size={18} />
            <span>{error || 'No se encontró la solicitud solicitada.'}</span>
          </div>
          <div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate('/owner-process/list')}
              leftIcon={<ArrowLeft size={14} />}
            >
              Volver al listado
            </Button>
          </div>
        </div>
      </PageLayout>
    );
  }

  const canValidateDocs = request.status === 'DOCS_SUBMITTED';
  const canResubmitDocs = request.status === 'DOCS_REJECTED';
  const isTerminal =
    request.status === 'SUMINISTRO_ACTIVO' || request.status === 'ANULADA';

  const cutoffReadingVal = extractAdditionalDataString(
    request.additionalData,
    'lectura_corte',
  );
  const supportDocVal = extractAdditionalDataString(
    request.additionalData,
    'documento_respaldo',
  );
  const paymentRefVal = extractAdditionalDataString(
    request.additionalData,
    'referencia_pago',
  );

  const rejectedCount = request.documents.filter(
    (d) => d.status.toUpperCase() === 'RECHAZADO',
  ).length;
  const approvedCount = request.documents.filter(
    (d) => d.status.toUpperCase() === 'APROBADO',
  ).length;

  const activePaymentReceipt =
    request.documents.find(
      (d) => d.documentTypeCode.toUpperCase() === 'COMPROBANTE_PAGO',
    ) ?? null;
  const paymentReceiptStatus = (
    activePaymentReceipt?.status ?? ''
  ).toUpperCase();
  const canUploadPaymentReceipt =
    request.status === 'PAGO_PENDIENTE' && paymentReceiptStatus !== 'APROBADO';
  const canValidatePaymentReceipt =
    request.status === 'PAGO_PENDIENTE' &&
    activePaymentReceipt !== null &&
    paymentReceiptStatus !== 'APROBADO';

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
              size="sm"
              variant="outline"
              onClick={() => navigate('/owner-process/list')}
              leftIcon={<ArrowLeft size={14} />}
            >
              Volver
            </Button>
            <div className="op-header__icon">
              <Users size={22} />
            </div>
            <div>
              <h1 className="op-header__title">{request.requestNumber}</h1>
              <p className="op-header__subtitle">
                Cambio de Propietario (Trámite 3) · Acometida{' '}
                <strong>{request.connectionId ?? '—'}</strong> · Creada{' '}
                {formatOwnerDate(request.createdAt)}
              </p>
            </div>
          </div>

          <div className="op-header__actions">
            <OwnerProcessStatusBadge status={request.status} />
            <Button
              size="sm"
              variant="outline"
              onClick={() => void refresh()}
              leftIcon={<RefreshCw size={14} />}
            >
              Actualizar
            </Button>
          </div>
        </header>

        {/* Stepper Dinámico */}
        {request.stepper.length > 0 && (
          <section className="op-card">
            <div className="op-card__body">
              <div className="op-stepper">
                {request.stepper.map((step) => {
                  const isCurrent = step.statusCode === request.status;
                  const isRejectedStep =
                    step.statusCode === 'DOCS_REJECTED' && isCurrent;
                  const isDone =
                    !isCurrent &&
                    currentStepOrder > 0 &&
                    step.stepOrder < currentStepOrder &&
                    step.statusCode !== 'DOCS_REJECTED' &&
                    step.statusCode !== 'ANULADA';

                  return (
                    <div
                      key={step.statusCode}
                      className={`op-step ${
                        isRejectedStep
                          ? 'is-rejected'
                          : isCurrent
                            ? 'is-current'
                            : isDone
                              ? 'is-done'
                              : ''
                      }`}
                    >
                      <span className="op-step__num">{step.stepOrder}</span>
                      <span className="op-step__label">{step.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Alerta de rechazo si aplica */}
        {request.status === 'DOCS_REJECTED' && (
          <div className="op-alert op-alert--danger">
            <AlertTriangle size={18} />
            <div>
              <strong>Expediente observado / rechazado:</strong>{' '}
              {request.rejectionReason ||
                'Uno o más documentos presentan observaciones. Suba los archivos corregidos para devolver el trámite a revisión.'}
            </div>
          </div>
        )}

        {request.status === 'PAGO_PENDIENTE' && (
          <div
            className={`op-alert ${
              paymentReceiptStatus === 'RECHAZADO'
                ? 'op-alert--danger'
                : activePaymentReceipt
                  ? 'op-alert--info'
                  : 'op-alert--warning'
            }`}
          >
            <CreditCard size={18} />
            <div>
              {paymentReceiptStatus === 'RECHAZADO' ? (
                <>
                  <strong>Comprobante de pago rechazado:</strong>{' '}
                  {activePaymentReceipt?.rejectionReason ||
                    'Se rechazó el comprobante previo. El cliente o ventanilla puede subir un nuevo comprobante.'}
                </>
              ) : activePaymentReceipt ? (
                <>
                  <strong>Comprobante de pago cargado y pendiente de verificación:</strong>{' '}
                  archivo <code>{activePaymentReceipt.originalName}</code>
                  {paymentRefVal ? ` (Ref: ${paymentRefVal})` : ''}. Revise el
                  comprobante para aprobar o rechazar el pago.
                </>
              ) : (
                <>
                  <strong>Orden de pago emitida (PAGO_PENDIENTE):</strong> a la
                  espera de que el cliente o ventanilla adjunte el comprobante
                  de pago para su validación.
                </>
              )}
            </div>
          </div>
        )}

        {request.status === 'SUMINISTRO_ACTIVO' && (
          <div className="op-alert op-alert--success">
            <ShieldCheck size={18} />
            <div>
              <strong>Titularidad transferida con éxito:</strong> el cambio de
              propietario fue aplicado en <code>public.acometida</code>, el
              Kardex histórico fue actualizado y los documentos fueron
              replicados a la acometida.
            </div>
          </div>
        )}

        {/* Layout 2 columnas */}
        <div className="op-detail-layout">
          {/* Columna Principal */}
          <div className="op-stack">
            {/* Comparativa de Titulares + Datos */}
            <section className="op-card">
              <div className="op-card__header">
                <div className="op-card__header-left">
                  <Users size={16} />
                  <h2 className="op-card__title">
                    Transferencia de Titularidad
                  </h2>
                </div>
                <span className="op-pill op-pill--neutral">
                  {OWNER_PERSON_TYPE_LABELS[
                    request.personType as 'NATURAL' | 'JURIDICA'
                  ] ?? request.personType}
                </span>
              </div>
              <div className="op-card__body op-stack">
                <div className="op-owners-compare">
                  <div className="op-owner-box">
                    <span className="op-owner-box__tag">
                      Titular saliente (anterior)
                    </span>
                    <span className="op-owner-box__name">
                      {request.previousClientName ||
                        request.previousClientId ||
                        'No registrado'}
                    </span>
                    <span className="op-owner-box__id">
                      ID: {request.previousClientId || '—'}
                    </span>
                  </div>

                  <ArrowRight size={22} />

                  <div className="op-owner-box op-owner-box--new">
                    <span className="op-owner-box__tag">
                      Nuevo titular (receptor)
                    </span>
                    <span className="op-owner-box__name">
                      {request.newClientName || request.newClientId}
                    </span>
                    <span className="op-owner-box__id">
                      ID: {request.newClientId}
                    </span>
                  </div>
                </div>

                <div className="op-info-grid">
                  <div className="op-info-item">
                    <span className="op-info-item__label">Acometida</span>
                    <span className="op-info-item__value">
                      {request.connectionId ?? '—'}
                    </span>
                  </div>
                  <div className="op-info-item">
                    <span className="op-info-item__label">Clave catastral</span>
                    <span className="op-info-item__value">
                      {request.cadastralKey ?? '—'}
                    </span>
                  </div>
                  <div className="op-info-item">
                    <span className="op-info-item__label">Dirección</span>
                    <span className="op-info-item__value">
                      {request.address || '—'}
                    </span>
                  </div>
                  <div className="op-info-item">
                    <span className="op-info-item__label">Canal</span>
                    <span className="op-info-item__value">
                      {OWNER_CHANNEL_LABELS[
                        request.channelCode as keyof typeof OWNER_CHANNEL_LABELS
                      ] ??
                        request.channelCode ??
                        '—'}
                    </span>
                  </div>
                  <div className="op-info-item">
                    <span className="op-info-item__label">
                      Lectura de corte
                    </span>
                    <span className="op-info-item__value">
                      {cutoffReadingVal ? `${cutoffReadingVal} m³` : '—'}
                    </span>
                  </div>
                  <div className="op-info-item">
                    <span className="op-info-item__label">
                      Documento respaldo
                    </span>
                    <span className="op-info-item__value">
                      {supportDocVal ?? '—'}
                    </span>
                  </div>
                  {paymentRefVal && (
                    <div className="op-info-item">
                      <span className="op-info-item__label">
                        Referencia de pago
                      </span>
                      <span className="op-info-item__value">
                        {paymentRefVal}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Documentos del Expediente */}
            <section className="op-card">
              <div className="op-card__header">
                <div className="op-card__header-left">
                  <FileText size={16} />
                  <h2 className="op-card__title">
                    Expediente Documental ({request.documents.length})
                  </h2>
                </div>
                <div className="op-modal-footer__actions">
                  <span className="op-pill op-pill--success">
                    {approvedCount} aprobados
                  </span>
                  {rejectedCount > 0 && (
                    <span className="op-pill op-pill--danger">
                      {rejectedCount} rechazados
                    </span>
                  )}
                  {canValidateDocs && request.documents.length > 0 && (
                    <Button
                      size="xs"
                      variant="primary"
                      onClick={() => openDocumentModal()}
                      leftIcon={<FileCheck size={13} />}
                    >
                      Validar documentos
                    </Button>
                  )}
                  {canResubmitDocs && rejectedCount > 0 && (
                    <Button
                      size="xs"
                      variant="warning"
                      onClick={() => setResubmitModalOpen(true)}
                      leftIcon={<Upload size={13} />}
                    >
                      Subsanar rechazados
                    </Button>
                  )}
                </div>
              </div>

              <div className="op-card__body">
                {request.documents.length === 0 ? (
                  <div className="op-empty-box">
                    No existen documentos adjuntos en este expediente.
                  </div>
                ) : (
                  <div className="op-doc-list">
                    {request.documents.map((doc) => (
                      <div key={doc.documentId} className="op-doc-row">
                        <div className="op-doc-row__info">
                          <div className="op-doc-row__title">
                            <span>{doc.documentTypeName}</span>
                            <OwnerDocumentStatusBadge status={doc.status} />
                            {doc.replacedDocumentId && (
                              <span className="op-pill op-pill--neutral">
                                Corregido
                              </span>
                            )}
                          </div>
                          <span className="op-doc-row__sub">
                            {doc.originalName} ·{' '}
                            {formatFileSize(doc.fileSizeBytes)} · Subido{' '}
                            {formatOwnerDate(doc.createdAt)}
                          </span>
                          {doc.rejectionReason && (
                            <span className="op-doc-row__reason">
                              Observación: {doc.rejectionReason}
                            </span>
                          )}
                        </div>
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => openDocumentModal(doc.documentId)}
                          leftIcon={<Eye size={13} />}
                        >
                          {canValidateDocs ? 'Revisar' : 'Ver'}
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Kardex Histórico de la Acometida */}
            {request.connectionId && (
              <section className="op-card">
                <div className="op-card__header">
                  <div className="op-card__header-left">
                    <History size={16} />
                    <h2 className="op-card__title">
                      Kardex de Propietarios — Acometida {request.connectionId}
                    </h2>
                  </div>
                </div>
                <div className="op-card__body">
                  <OwnerKardexTimeline
                    entries={connectionHistory}
                    emptyMessage="Aún no existen traspasos registrados en el Kardex de esta acometida."
                  />
                </div>
              </section>
            )}
          </div>

          {/* Columna Lateral: Acciones de Fase + Timeline */}
          <aside className="op-stack">
            <section className="op-card">
              <div className="op-card__header">
                <div className="op-card__header-left">
                  <CheckCircle2 size={16} />
                  <h2 className="op-card__title">Acciones del Proceso</h2>
                </div>
              </div>
              <div className="op-card__body op-stack">
                {canValidateDocs && (
                  <button
                    type="button"
                    className="op-phase-btn"
                    style={
                      {
                        '--phase-color': '#2563eb',
                        '--phase-bg': 'rgba(37, 99, 235, 0.12)',
                      } as React.CSSProperties
                    }
                    onClick={() => openDocumentModal()}
                  >
                    <div className="op-phase-btn__icon">
                      <FileCheck size={18} />
                    </div>
                    <div className="op-phase-btn__body">
                      <span className="op-phase-btn__label">
                        Validar Expediente Documental
                      </span>
                      <span className="op-phase-btn__desc">
                        Aprobar o rechazar cada archivo y notificar al cliente
                      </span>
                    </div>
                  </button>
                )}

                {canResubmitDocs && (
                  <button
                    type="button"
                    className="op-phase-btn"
                    style={
                      {
                        '--phase-color': '#d97706',
                        '--phase-bg': 'rgba(217, 119, 6, 0.12)',
                      } as React.CSSProperties
                    }
                    onClick={() => setResubmitModalOpen(true)}
                  >
                    <div className="op-phase-btn__icon">
                      <Upload size={18} />
                    </div>
                    <div className="op-phase-btn__body">
                      <span className="op-phase-btn__label">
                        Subsanar Documentos Rechazados
                      </span>
                      <span className="op-phase-btn__desc">
                        Cargar correcciones en ventanilla y devolver a revisión
                      </span>
                    </div>
                  </button>
                )}

                {request.status === 'DOCS_APPROVED' && (
                  <>
                    <button
                      type="button"
                      className="op-phase-btn"
                      style={
                        {
                          '--phase-color': '#d97706',
                          '--phase-bg': 'rgba(217, 119, 6, 0.12)',
                        } as React.CSSProperties
                      }
                      onClick={() => setAdvanceTargetStatus('PAGO_PENDIENTE')}
                    >
                      <div className="op-phase-btn__icon">
                        <CreditCard size={18} />
                      </div>
                      <div className="op-phase-btn__body">
                        <span className="op-phase-btn__label">
                          Emitir Orden de Pago (Formulario)
                        </span>
                        <span className="op-phase-btn__desc">
                          Pasa a PAGO_PENDIENTE ($3 PN / $5 PJ)
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      className="op-phase-btn"
                      style={
                        {
                          '--phase-color': '#0891b2',
                          '--phase-bg': 'rgba(8, 145, 178, 0.12)',
                        } as React.CSSProperties
                      }
                      onClick={() => setAdvanceTargetStatus('PAGO_CONFIRMADO')}
                    >
                      <div className="op-phase-btn__icon">
                        <CheckCircle2 size={18} />
                      </div>
                      <div className="op-phase-btn__body">
                        <span className="op-phase-btn__label">
                          Confirmar Pago Inmediato
                        </span>
                        <span className="op-phase-btn__desc">
                          Registrar comprobante pagado en ventanilla
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      className="op-phase-btn"
                      style={
                        {
                          '--phase-color': '#16a34a',
                          '--phase-bg': 'rgba(22, 163, 74, 0.14)',
                        } as React.CSSProperties
                      }
                      onClick={() =>
                        setAdvanceTargetStatus('SUMINISTRO_ACTIVO')
                      }
                    >
                      <div className="op-phase-btn__icon">
                        <ShieldCheck size={18} />
                      </div>
                      <div className="op-phase-btn__body">
                        <span className="op-phase-btn__label">
                          Finalizar y Transferir Titularidad
                        </span>
                        <span className="op-phase-btn__desc">
                          Ejecuta cambio de propietario directo (sin costo
                          pendiente)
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
                        className="op-phase-btn"
                        style={
                          {
                            '--phase-color': '#2563eb',
                            '--phase-bg': 'rgba(37, 99, 235, 0.14)',
                          } as React.CSSProperties
                        }
                        onClick={() => setPaymentValidateOpen(true)}
                      >
                        <div className="op-phase-btn__icon">
                          <FileCheck size={18} />
                        </div>
                        <div className="op-phase-btn__body">
                          <span className="op-phase-btn__label">
                            Validar o Rechazar Comprobante de Pago
                          </span>
                          <span className="op-phase-btn__desc">
                            Ver comprobante adjunto y aprobar (PAGO_CONFIRMADO) o
                            rechazar con motivo
                          </span>
                        </div>
                      </button>
                    )}

                    {canUploadPaymentReceipt && (
                      <button
                        type="button"
                        className="op-phase-btn"
                        style={
                          {
                            '--phase-color': '#d97706',
                            '--phase-bg': 'rgba(217, 119, 6, 0.12)',
                          } as React.CSSProperties
                        }
                        onClick={() => setPaymentUploadOpen(true)}
                      >
                        <div className="op-phase-btn__icon">
                          <Upload size={18} />
                        </div>
                        <div className="op-phase-btn__body">
                          <span className="op-phase-btn__label">
                            {activePaymentReceipt
                              ? 'Reemplazar Comprobante de Pago'
                              : 'Subir Comprobante de Pago'}
                          </span>
                          <span className="op-phase-btn__desc">
                            Adjuntar comprobante de depósito/caja en ventanilla
                          </span>
                        </div>
                      </button>
                    )}

                    <button
                      type="button"
                      className="op-phase-btn"
                      style={
                        {
                          '--phase-color': '#0891b2',
                          '--phase-bg': 'rgba(8, 145, 178, 0.12)',
                        } as React.CSSProperties
                      }
                      onClick={() => setAdvanceTargetStatus('PAGO_CONFIRMADO')}
                    >
                      <div className="op-phase-btn__icon">
                        <CreditCard size={18} />
                      </div>
                      <div className="op-phase-btn__body">
                        <span className="op-phase-btn__label">
                          Confirmar Pago Manual (Caja)
                        </span>
                        <span className="op-phase-btn__desc">
                          Avanza directamente a PAGO_CONFIRMADO con referencia
                        </span>
                      </div>
                    </button>
                  </>
                )}

                {request.status === 'PAGO_CONFIRMADO' && (
                  <button
                    type="button"
                    className="op-phase-btn"
                    style={
                      {
                        '--phase-color': '#16a34a',
                        '--phase-bg': 'rgba(22, 163, 74, 0.14)',
                      } as React.CSSProperties
                    }
                    onClick={() => setAdvanceTargetStatus('SUMINISTRO_ACTIVO')}
                  >
                    <div className="op-phase-btn__icon">
                      <ShieldCheck size={18} />
                    </div>
                    <div className="op-phase-btn__body">
                      <span className="op-phase-btn__label">
                        Finalizar y Transferir Titularidad
                      </span>
                      <span className="op-phase-btn__desc">
                        Dispara fn_cambiar_propietario_acometida atómicamente
                      </span>
                    </div>
                  </button>
                )}

                {!isTerminal && (
                  <button
                    type="button"
                    className="op-phase-btn"
                    style={
                      {
                        '--phase-color': '#dc2626',
                        '--phase-bg': 'rgba(220, 38, 38, 0.10)',
                      } as React.CSSProperties
                    }
                    onClick={() => setAdvanceTargetStatus('ANULADA')}
                  >
                    <div className="op-phase-btn__icon">
                      <XCircle size={18} />
                    </div>
                    <div className="op-phase-btn__body">
                      <span className="op-phase-btn__label">
                        Anular Solicitud
                      </span>
                      <span className="op-phase-btn__desc">
                        Cancela el trámite sin modificar el titular vigente
                      </span>
                    </div>
                  </button>
                )}

                {isTerminal && (
                  <div className="op-empty-box">
                    Trámite en estado terminal (<strong>{request.status}</strong>
                    ). No hay acciones pendientes.
                  </div>
                )}
              </div>
            </section>

            {/* Historial de Estados */}
            <section className="op-card">
              <div className="op-card__header">
                <div className="op-card__header-left">
                  <History size={16} />
                  <h2 className="op-card__title">
                    Historial de Estados ({request.statusHistory.length})
                  </h2>
                </div>
              </div>
              <div className="op-card__body">
                {request.statusHistory.length === 0 ? (
                  <div className="op-empty-box">Sin eventos registrados.</div>
                ) : (
                  <div className="op-timeline">
                    {request.statusHistory.map((item) => (
                      <div key={item.historyId} className="op-timeline-item">
                        <div className="op-timeline-item__top">
                          <span>
                            {item.previousStatus
                              ? `${item.previousStatus} → `
                              : ''}
                            {item.newStatus}
                          </span>
                        </div>
                        {item.comment && (
                          <span className="op-timeline-item__comment">
                            {item.comment}
                          </span>
                        )}
                        <span className="op-timeline-item__date">
                          {formatOwnerDate(item.changedAt)}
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
        <OwnerDocumentValidationModal
          isOpen={docsModalOpen}
          onClose={() => setDocsModalOpen(false)}
          requestId={request.requestId}
          requestNumber={request.requestNumber}
          documents={request.documents}
          canValidate={canValidateDocs}
          initialDocumentId={selectedDocId}
          onValidationSuccess={() => void refresh()}
        />

        <OwnerDocumentResubmitModal
          isOpen={resubmitModalOpen}
          onClose={() => setResubmitModalOpen(false)}
          requestId={request.requestId}
          requestNumber={request.requestNumber}
          documents={request.documents}
          onResubmitSuccess={() => void refresh()}
        />

        <OwnerPaymentReceiptUploadModal
          isOpen={paymentUploadOpen}
          onClose={() => setPaymentUploadOpen(false)}
          requestId={request.requestId}
          requestNumber={request.requestNumber}
          existingReceipt={activePaymentReceipt}
          defaultPaymentReference={paymentRefVal ?? ''}
          onSuccess={() => void refresh()}
        />

        <OwnerPaymentReceiptValidationModal
          isOpen={paymentValidateOpen}
          onClose={() => setPaymentValidateOpen(false)}
          requestId={request.requestId}
          requestNumber={request.requestNumber}
          receiptDocument={activePaymentReceipt}
          defaultPaymentReference={paymentRefVal ?? ''}
          onSuccess={() => void refresh()}
        />

        <OwnerStatusAdvanceModal
          isOpen={advanceTargetStatus !== null}
          onClose={() => setAdvanceTargetStatus(null)}
          requestId={request.requestId}
          requestNumber={request.requestNumber}
          connectionId={request.connectionId}
          targetStatus={advanceTargetStatus}
          defaultCutoffReading={cutoffReadingVal}
          defaultSupportDocument={supportDocVal}
          onSuccess={() => void refresh()}
        />
      </div>
    </PageLayout>
  );
};
