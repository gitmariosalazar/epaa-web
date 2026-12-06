import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Eye,
  FileCheck,
  FileText,
  History,
  RefreshCw,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import type {
  BenefitRecordResponseDto,
  BenefitRequestResponseDto,
  BenefitStatus,
} from '../../domain/dto/benefit-process.dto';
import { useBenefitProcessContext } from '../context/BenefitProcessContext';
import {
  BenefitDocumentStatusBadge,
  BenefitStatusBadge,
  BenefitTypeBadge,
} from '../components/BenefitStatusBadge';
import { BenefitDocumentValidationModal } from '../components/BenefitDocumentValidationModal';
import { BenefitDocumentResubmitModal } from '../components/BenefitDocumentResubmitModal';
import { BenefitStatusAdvanceModal } from '../components/BenefitStatusAdvanceModal';
import { BenefitRecordsTimeline } from '../components/BenefitRecordsTimeline';
import { RevokeBenefitModal } from '../components/RevokeBenefitModal';
import {
  BENEFIT_CHANNEL_LABELS,
  BENEFIT_TYPE_CONFIG,
  formatBenefitDate,
  formatBenefitFileSize,
  formatBenefitOnlyDate,
} from '../config/benefitProcessConfig';
import { extractBenefitProcessErrorMessage } from '../../infrastructure/mappers/benefit-process-error.helper';
import '../styles/BenefitProcess.css';
import '../styles/BenefitRequestDetailPage.css';

export const BenefitRequestDetailPage: React.FC = () => {
  const { requestId = '' } = useParams<{ requestId: string }>();
  const navigate = useNavigate();
  const { getRequestDetailUseCase, getRecordsByConnectionUseCase } =
    useBenefitProcessContext();

  const [request, setRequest] = useState<BenefitRequestResponseDto | null>(
    null,
  );
  const [connectionRecords, setConnectionRecords] = useState<
    BenefitRecordResponseDto[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [docsModalOpen, setDocsModalOpen] = useState(false);
  const [selectedDocId, setSelectedDocId] = useState<string | undefined>(
    undefined,
  );
  const [resubmitModalOpen, setResubmitModalOpen] = useState(false);
  const [advanceTargetStatus, setAdvanceTargetStatus] =
    useState<BenefitStatus | null>(null);
  const [revokeTarget, setRevokeTarget] =
    useState<BenefitRecordResponseDto | null>(null);

  const refresh = useCallback(async () => {
    if (!requestId) return;
    setIsLoading(true);
    setError(null);
    try {
      const detail = await getRequestDetailUseCase.execute(requestId);
      setRequest(detail);
      if (detail.connectionId) {
        const recs = await getRecordsByConnectionUseCase
          .execute(detail.connectionId)
          .catch(() => []);
        setConnectionRecords(recs);
      } else {
        setConnectionRecords([]);
      }
    } catch (err: unknown) {
      setError(
        extractBenefitProcessErrorMessage(
          err,
          'No se pudo cargar el detalle de la solicitud de beneficio.',
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [requestId, getRequestDetailUseCase, getRecordsByConnectionUseCase]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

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
        <div className="bp-page">
          <div className="bp-empty-box">
            <CircularProgress />
          </div>
        </div>
      </PageLayout>
    );
  }

  if (error || !request) {
    return (
      <PageLayout>
        <div className="bp-page">
          <div className="bp-alert bp-alert--danger">
            <div className="bp-alert__content">
              <AlertTriangle size={18} />
              <span>{error || 'Solicitud de beneficio no encontrada.'}</span>
            </div>
          </div>
          <Button
            size="xs"
            variant="dashed"
            onClick={() => navigate('/benefit-process/list')}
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
  const canActivateBenefit = request.status === 'DOCS_APPROVED';
  const typeCfg = BENEFIT_TYPE_CONFIG[request.benefitType];

  const openDocumentModal = (docId?: string) => {
    setSelectedDocId(docId);
    setDocsModalOpen(true);
  };

  return (
    <PageLayout>
      <div className="bp-page">
        <header className="bp-header">
          <div className="bp-header__left">
            <Button
              size="xs"
              variant="dashed"
              onClick={() => navigate('/benefit-process/list')}
              leftIcon={<ArrowLeft size={14} />}
            >
              Volver
            </Button>
            <div className="bp-header__icon">
              <Award size={22} />
            </div>
            <div>
              <h1 className="bp-header__title">{request.requestNumber}</h1>
              <p className="bp-header__subtitle">
                {typeCfg.label} (Trámite {request.requestTypeId}) · Acometida{' '}
                <strong>{request.connectionId ?? '—'}</strong> · Creada{' '}
                {formatBenefitDate(request.createdAt)}
              </p>
            </div>
          </div>

          <div className="bp-header__actions">
            <BenefitTypeBadge type={request.benefitType} />
            <BenefitStatusBadge status={request.status} />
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

        {/* Stepper Oficial (6 pasos de PostgreSQL) */}
        {request.stepper.length > 0 && (
          <section className="bp-card">
            <div className="bp-card__body">
              <div className="bp-stepper">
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
                      className={`bp-step ${isRejectedStep
                          ? 'is-rejected'
                          : isCurrent
                            ? 'is-current'
                            : isDone
                              ? 'is-done'
                              : ''
                        }`}
                    >
                      <span className="bp-step__num">{st.stepOrder}</span>
                      <span>{st.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {request.status === 'DOCS_REJECTED' && (
          <div className="bp-alert bp-alert--danger">
            <div className="bp-alert__content">
              <AlertTriangle size={18} />
              <div>
                <strong>Expediente observado:</strong>{' '}
                {request.rejectionReason ||
                  'Uno o más documentos fueron observados.'}
              </div>
            </div>
          </div>
        )}

        {request.status === 'SUMINISTRO_ACTIVO' && (
          <div className="bp-alert bp-alert--success">
            <div className="bp-alert__content">
              <ShieldCheck size={18} />
              <div>
                <strong>Beneficio activo en Catastro y Facturación:</strong> se
                insertó el registro activo en{' '}
                <code>public.acometida_beneficio</code> para la acometida{' '}
                <strong>{request.connectionId}</strong> y los respaldos quedaron
                archivados en <code>documents.relacion_acometida</code>.
                {request.appliedBenefit && (
                  <>
                    {' '}
                    Vigencia desde{' '}
                    <strong>
                      {formatBenefitOnlyDate(request.appliedBenefit.startDate)}
                    </strong>
                    .
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="bp-detail-layout">
          <div className="bp-stack">
            <section className="bp-card">
              <div className="bp-card__header">
                <div className="bp-card__header-left">
                  <Award size={16} />
                  <h2 className="bp-card__title">
                    Datos de la Solicitud de Beneficio
                  </h2>
                </div>
                <span className="bp-pill bp-pill--neutral">
                  {BENEFIT_CHANNEL_LABELS[
                    request.channel as keyof typeof BENEFIT_CHANNEL_LABELS
                  ] ?? request.channel}
                </span>
              </div>
              <div className="bp-card__body bp-stack">
                <div className="bp-info-grid">
                  <div className="bp-info-item">
                    <span className="bp-info-item__label">Acometida</span>
                    <span className="bp-info-item__value">
                      {request.connectionId ?? '—'}
                    </span>
                  </div>
                  <div className="bp-info-item">
                    <span className="bp-info-item__label">Beneficiario</span>
                    <span className="bp-info-item__value">
                      {request.clientName || request.clientId} (
                      {request.clientId})
                    </span>
                  </div>
                  <div className="bp-info-item">
                    <span className="bp-info-item__label">Modalidad</span>
                    <span className="bp-info-item__value">{typeCfg.label}</span>
                  </div>
                  <div className="bp-info-item">
                    <span className="bp-info-item__label">Base Legal</span>
                    <span className="bp-info-item__value">
                      {typeCfg.lawReference}
                    </span>
                  </div>
                  <div className="bp-info-item">
                    <span className="bp-info-item__label">Clave Catastral</span>
                    <span className="bp-info-item__value">
                      {request.cadastralKey ?? '—'}
                    </span>
                  </div>
                  <div className="bp-info-item">
                    <span className="bp-info-item__label">Dirección</span>
                    <span className="bp-info-item__value">
                      {request.address || '—'}
                    </span>
                  </div>
                  {request.benefitType === 'DISCAPACIDAD' && (
                    <>
                      <div className="bp-info-item">
                        <span className="bp-info-item__label">
                          Carnet CONADIS / MSP
                        </span>
                        <span className="bp-info-item__value">
                          {request.conadisCard ?? '—'}
                        </span>
                      </div>
                      <div className="bp-info-item">
                        <span className="bp-info-item__label">
                          Porcentaje Discapacidad
                        </span>
                        <span className="bp-info-item__value">
                          {request.disabilityPercentage !== null
                            ? `${request.disabilityPercentage}%`
                            : '—'}
                        </span>
                      </div>
                      {request.expirationDate && (
                        <div className="bp-info-item">
                          <span className="bp-info-item__label">
                            Vencimiento Carnet
                          </span>
                          <span className="bp-info-item__value">
                            {request.expirationDate}
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {request.observation && (
                  <div className="bp-detail-observation">
                    <span className="bp-info-item__label">Observación</span>
                    <span className="bp-detail-observation__text">
                      {request.observation}
                    </span>
                  </div>
                )}
              </div>
            </section>

            {/* Expediente documental */}
            <section className="bp-card">
              <div className="bp-card__header">
                <div className="bp-card__header-left">
                  <FileText size={16} />
                  <h2 className="bp-card__title">
                    Expediente Documental ({request.documents.length})
                  </h2>
                </div>
                {canValidateDocs && request.documents.length > 0 && (
                  <Button
                    size="xs"
                    variant="primary"
                    onClick={() => openDocumentModal()}
                    leftIcon={<FileCheck size={13} />}
                  >
                    Validar expediente
                  </Button>
                )}
              </div>
              <div className="bp-card__body">
                {request.documents.length === 0 ? (
                  <div className="bp-empty-box">Sin documentos adjuntos.</div>
                ) : (
                  <div className="bp-doc-list">
                    {request.documents.map((doc) => (
                      <div key={doc.documentId} className="bp-doc-row">
                        <div className="bp-doc-row__info">
                          <div className="bp-doc-row__title">
                            <span>{doc.documentTypeName}</span>
                            <BenefitDocumentStatusBadge status={doc.status} />
                            {doc.replacedDocumentId && (
                              <span className="bp-pill bp-pill--neutral">
                                Reemplazo
                              </span>
                            )}
                          </div>
                          <span className="bp-doc-row__sub">
                            {doc.originalName} ·{' '}
                            {formatBenefitFileSize(doc.fileSizeBytes)} ·{' '}
                            {formatBenefitDate(doc.createdAt)}
                          </span>
                          {doc.rejectionReason && (
                            <span className="bp-doc-row__reason">
                              Motivo rechazo: {doc.rejectionReason}
                            </span>
                          )}
                        </div>
                        <Button
                          size="xs"
                          variant="outline"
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

            {/* Historial de beneficios de la acometida */}
            <section className="bp-card">
              <div className="bp-card__header">
                <div className="bp-card__header-left">
                  <History size={16} />
                  <h2 className="bp-card__title">
                    Beneficios Registrados en la Acometida (
                    {connectionRecords.length})
                  </h2>
                </div>
              </div>
              <div className="bp-card__body">
                <BenefitRecordsTimeline
                  records={connectionRecords}
                  onRevoke={(rec) => setRevokeTarget(rec)}
                />
              </div>
            </section>
          </div>

          {/* Lateral: Acciones + Historial */}
          <aside className="bp-stack">
            <section className="bp-card">
              <div className="bp-card__header">
                <div className="bp-card__header-left">
                  <CheckCircle2 size={16} />
                  <h2 className="bp-card__title">Acciones del Proceso</h2>
                </div>
              </div>
              <div className="bp-card__body bp-stack">
                {canValidateDocs && (
                  <button
                    type="button"
                    className="bp-phase-btn bp-phase-btn--validate"
                    onClick={() => openDocumentModal()}
                  >
                    <div className="bp-phase-btn__icon">
                      <FileCheck size={18} />
                    </div>
                    <div className="bp-phase-btn__body">
                      <span className="bp-phase-btn__label">
                        Validar Expediente Documental
                      </span>
                      <span className="bp-phase-btn__desc">
                        Revisar cédula, planilla, carnet CONADIS y formulario
                      </span>
                    </div>
                  </button>
                )}

                {canResubmitDocs && (
                  <button
                    type="button"
                    className="bp-phase-btn bp-phase-btn--resubmit"
                    onClick={() => setResubmitModalOpen(true)}
                  >
                    <div className="bp-phase-btn__icon">
                      <Upload size={18} />
                    </div>
                    <div className="bp-phase-btn__body">
                      <span className="bp-phase-btn__label">
                        Subsanar Documentos Rechazados
                      </span>
                      <span className="bp-phase-btn__desc">
                        Cargar archivos corregidos en ventanilla
                      </span>
                    </div>
                  </button>
                )}

                {canActivateBenefit && (
                  <button
                    type="button"
                    className="bp-phase-btn bp-phase-btn--activate"
                    onClick={() => setAdvanceTargetStatus('SUMINISTRO_ACTIVO')}
                  >
                    <div className="bp-phase-btn__icon">
                      <ShieldCheck size={18} />
                    </div>
                    <div className="bp-phase-btn__body">
                      <span className="bp-phase-btn__label">
                        Aprobar y Activar Beneficio en Catastro
                      </span>
                      <span className="bp-phase-btn__desc">
                        Inserta registro ACTIVO en public.acometida_beneficio
                      </span>
                    </div>
                  </button>
                )}

                {!isTerminal && (
                  <button
                    type="button"
                    className="bp-phase-btn bp-phase-btn--cancel"
                    onClick={() => setAdvanceTargetStatus('ANULADA')}
                  >
                    <div className="bp-phase-btn__icon">
                      <XCircle size={18} />
                    </div>
                    <div className="bp-phase-btn__body">
                      <span className="bp-phase-btn__label">
                        Anular Solicitud
                      </span>
                      <span className="bp-phase-btn__desc">
                        Cancela el trámite sin activar beneficio
                      </span>
                    </div>
                  </button>
                )}

                {isTerminal && (
                  <div className="bp-empty-box">
                    Trámite en estado terminal (<strong>{request.status}</strong>
                    ).
                  </div>
                )}
              </div>
            </section>

            {/* Historial de estados */}
            <section className="bp-card">
              <div className="bp-card__header">
                <div className="bp-card__header-left">
                  <History size={16} />
                  <h2 className="bp-card__title">
                    Historial de Estados ({request.statusHistory.length})
                  </h2>
                </div>
              </div>
              <div className="bp-card__body">
                {request.statusHistory.length === 0 ? (
                  <div className="bp-empty-box">Sin eventos registrados.</div>
                ) : (
                  <div className="bp-timeline">
                    {request.statusHistory.map((item) => (
                      <div key={item.historyId} className="bp-timeline-item">
                        <span className="bp-timeline-item__top">
                          {item.previousStatus
                            ? `${item.previousStatus} → `
                            : ''}
                          {item.newStatus}
                        </span>
                        {item.comment && (
                          <span className="bp-timeline-item__comment">
                            {item.comment}
                          </span>
                        )}
                        <span className="bp-timeline-item__date">
                          {formatBenefitDate(item.changedAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </aside>
        </div>

        <BenefitDocumentValidationModal
          isOpen={docsModalOpen}
          onClose={() => setDocsModalOpen(false)}
          requestId={request.requestId}
          requestNumber={request.requestNumber}
          documents={request.documents}
          canValidate={canValidateDocs}
          initialDocumentId={selectedDocId}
          onValidationSuccess={() => void refresh()}
        />

        <BenefitDocumentResubmitModal
          isOpen={resubmitModalOpen}
          onClose={() => setResubmitModalOpen(false)}
          requestId={request.requestId}
          requestNumber={request.requestNumber}
          documents={request.documents}
          onResubmitSuccess={() => void refresh()}
        />

        <BenefitStatusAdvanceModal
          isOpen={advanceTargetStatus !== null}
          onClose={() => setAdvanceTargetStatus(null)}
          requestId={request.requestId}
          requestNumber={request.requestNumber}
          connectionId={request.connectionId}
          benefitType={request.benefitType}
          targetStatus={advanceTargetStatus}
          defaultConadisCard={request.conadisCard ?? ''}
          defaultDisabilityPercentage={
            request.disabilityPercentage !== null
              ? String(request.disabilityPercentage)
              : ''
          }
          defaultExpirationDate={request.expirationDate ?? ''}
          onSuccess={() => void refresh()}
        />

        <RevokeBenefitModal
          isOpen={revokeTarget !== null}
          onClose={() => setRevokeTarget(null)}
          record={revokeTarget}
          onSuccess={() => void refresh()}
        />
      </div>
    </PageLayout>
  );
};
