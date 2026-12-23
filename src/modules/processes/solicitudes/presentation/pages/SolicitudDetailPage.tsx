/**
 * SolicitudDetailPage — Enterprise Portal
 *
 * Clean Architecture:
 *   Presentation layer only. No infrastructure imports or business rules here.
 *   Data loading, refresh and workflow mutations live in useSolicitudDetailViewModel.
 *
 * SOLID:
 *   SRP: page composes layout, header, phase actions and modal state.
 *   OCP: new phases → new modal/action; domain rules live in SolicitudDetailPolicy.
 *   DIP: consumes useSolicitudDetailViewModel and reusable SolicitudDetailHeader.
 *
 * Covered BPMN phases for the analyst/operator:
 *   Fase 3  — Validar documentos      (SolicitudDocumentPreviewModal / AssignAnalystToSolicitudModal)
 *   Fase 4  — Crear factura inspección (CreateInspectionInvoiceModal)
 *   Fase 5  — Confirmar/rechazar pago  (PaymentReceiptPreviewModal)
 *   Fase 6  — Emitir OT inspección     (EmitInspectionOrderModal)
 *   Fase 7  — Iniciar inspección       (inline quick-action)
 *   Fase 8  — Subir informe técnico    (SubmitInspectionReportModal)
 *   Fase 9  — Aprobar/rechazar informe (ApproveInspectionReportModal)
 *   Fase 10 — Generar contrato         (GenerateContractModal)
 *   Fase 11 — Firmar contrato          (SignContractModal)
 *   Fase 12 — Emitir OT instalación    (EmitInstallationOrderModal)
 *   Fase 13 — Iniciar instalación      (inline quick-action)
 *   Fase 14 — Registro catastral       (RegisterCadastralModal)
 */
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { useAuth } from '@/shared/presentation/context/AuthContext';

// ── ViewModel ─────────────────────────────────────────────────────────────────
import { useSolicitudDetailViewModel } from '../hooks/useSolicitudDetailViewModel';
import { extractSolicitudConnectionDiameter } from '../hooks/useSubmitInspectionReportViewModel';

// ── Modals ────────────────────────────────────────────────────────────────────
import { SolicitudDocumentPreviewModal } from '../components/SolicitudDocumentPreviewModal';
import { AssignAnalystToSolicitudModal } from '../components/AssignAnalystToRequestModal';
import { CreateInspectionInvoiceModal } from '../components/CreateInspectionInvoiceModal';
import { PaymentReceiptPreviewModal } from '../components/PaymentReceiptPreviewModal';
import { SubmitCorrectionsModal } from '../components/modals/SubmitCorrectionsModal';
import { CorrectOfficialCroquisModal } from '../components/modals/CorrectOfficialCroquisModal';
import type { DocumentoAdjuntoResponse } from '../../domain/models/Solicitud';
import { EmitInspectionOrderModal } from '../components/EmitInspectionOrderModal';
import { SubmitInspectionReportModal } from '../components/SubmitInspectionReportModal';
import { TechnicalFeasibilitySheetModal } from '../components/inspection-report/TechnicalFeasibilitySheetModal';
import { UploadSignedInspectionReportModal } from '../components/UploadSignedInspectionReportModal';
import { ApproveInspectionReportModal } from '../components/ApproveInspectionReportModal';
import { GenerateContractModal } from '../components/GenerateContractModal';
import { SignContractModal } from '../components/SignContractModal';
import { EmitInstallationOrderModal } from '../components/EmitInstallationOrderModal';
import { RegisterCadastralModal } from '../components/RegisterCadastralModal';

// ── Subcomponents ─────────────────────────────────────────────────────────────
import { SolicitudDetailHeader } from '../components/detail/SolicitudDetailHeader';
import { SolicitudHeroCard } from '../components/detail/SolicitudHeroCard';
import { SolicitudInfoCard } from '../components/detail/SolicitudInfoCard';
import { SolicitudDocsCard } from '../components/detail/SolicitudDocsCard';
import { SolicitudMetricsCard } from '../components/detail/SolicitudMetricsCard';
import { SolicitudTimelineCard } from '../components/detail/SolicitudTimelineCard';
import { SolicitudTechnicalReportCard } from '../components/detail/SolicitudTechnicalReportCard';
import { SolicitudContractCard } from '../components/detail/SolicitudContractCard';
import { SolicitudWorkOrderCard } from '../components/detail/SolicitudWorkOrderCard';

// ── Icons & Styles ────────────────────────────────────────────────────────────
import {
  FileText,
  Clock,
  FileCheck,
  CreditCard,
  AlertTriangle,
  Search,
  Wrench,
  FileSignature,
  ShieldCheck,
  Zap,
  Play,
  ChevronRight,
  Download,
  Upload,
  FolderOpen
} from 'lucide-react';
import '../styles/SolicitudDetailPage.css';

// ─── Phase Action Button ───────────────────────────────────────────────────────
interface ActionBtnProps {
  color: string;
  bg: string;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  description?: string;
  disabled?: boolean;
  loading?: boolean;
}

const PhaseActionBtn: React.FC<ActionBtnProps> = ({
  color,
  bg,
  icon,
  label,
  description,
  onClick,
  disabled,
  loading
}) => (
  <button
    onClick={onClick}
    disabled={disabled || loading}
    className="sol-phase-action-btn"
    style={{ '--phase-color': color, '--phase-bg': bg } as React.CSSProperties}
  >
    <div className="sol-phase-action-btn__content">
      <div className="sol-phase-action-btn__icon">
        {loading ? (
          <Clock size={18} className="sol-detail-loading__spinner" />
        ) : (
          icon
        )}
      </div>
      <div className="sol-phase-action-btn__main">
        <div className="sol-phase-action-btn__info">
          <span className="sol-phase-action-btn__label">
            {loading ? 'Procesando...' : label}
          </span>
          {description && (
            <span className="sol-phase-action-btn__description">
              {description}
            </span>
          )}
        </div>
      </div>
      <div className="sol-phase-action-btn__arrow">
        <ChevronRight size={18} />
      </div>
    </div>
  </button>
);

// ─── Component ────────────────────────────────────────────────────────────────

export const SolicitudDetailPage: React.FC = () => {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const {
    solicitud,
    matchedTracking,
    workOrders,
    rejectedDocuments,
    paymentDocument,
    inspectionWorkOrder,
    installationWorkOrder,
    isInspectionCompleted,
    isInstallationInProgress,
    canReemitInstallationOrder,
    isReportInReviewPhase,
    hasSignedReport,
    canEmitReportVerdict,
    isLoading,
    isRefreshing,
    error,
    uploadingDocId,
    isSubmittingCorrections,
    isConfirmingPayment,
    isRejectingPayment,
    isStartingInspection,
    isStartingInstallation,
    paymentMethod,
    setPaymentMethod,
    paymentReference,
    setPaymentReference,
    refresh,
    handleConfirmPayment,
    handleRejectPayment,
    handleDocFileReplace,
    handleBulkCorrectionsSubmit,
    handleStartInspection,
    handleStartInstallation
  } = useSolicitudDetailViewModel(id);

  // ── Modal state (strictly local UI) ────────────────────────────────────────
  const [docsOpen, setDocsOpen] = useState(false);
  const [assignAnalystOpen, setAssignAnalystOpen] = useState(false);
  const [selectedDocId, setSelectedDocId] = useState<string | undefined>(
    undefined
  );
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [submitCorrectionsModalOpen, setSubmitCorrectionsModalOpen] =
    useState(false);
  const [croquisDocToCorrect, setCroquisDocToCorrect] =
    useState<DocumentoAdjuntoResponse | null>(null);
  const [emitInspectionOpen, setEmitInspectionOpen] = useState(false);
  const [submitReportOpen, setSubmitReportOpen] = useState(false);
  const [feasibilitySheetOpen, setFeasibilitySheetOpen] = useState(false);
  const [uploadSignedReportOpen, setUploadSignedReportOpen] = useState(false);
  const [approveReportOpen, setApproveReportOpen] = useState(false);
  const [generateContractOpen, setGenerateContractOpen] = useState(false);
  const [signContractOpen, setSignContractOpen] = useState(false);
  const [emitInstallationOpen, setEmitInstallationOpen] = useState(false);
  const [registerCadastralOpen, setRegisterCadastralOpen] = useState(false);

  const reload = () => {
    void refresh();
  };

  // ── Loading / Error ────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <PageLayout>
        <div className="sol-detail-loading">
          <Clock className="sol-detail-loading__spinner" size={24} />
          <span>Cargando expediente...</span>
        </div>
      </PageLayout>
    );
  }

  if (error || !solicitud) {
    return (
      <PageLayout>
        <div className="sol-detail-error">
          <AlertTriangle
            size={48}
            style={{ color: 'var(--error)', opacity: 0.8 }}
          />
          <h3>Expediente no encontrado</h3>
          <p>{error || 'No se pudo localizar la solicitud.'}</p>
          <Button variant="dashed" size="xs" onClick={() => navigate(-1)}>
            Volver Atrás
          </Button>
        </div>
      </PageLayout>
    );
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <PageLayout
      header={
        <SolicitudDetailHeader
          solicitud={solicitud}
          onBack={() => navigate(-1)}
          onRefresh={reload}
          isRefreshing={isRefreshing}
          extraActions={
            <Button
              variant="dashed"
              size="sm"
              color="primary"
              leftIcon={<FolderOpen size={15} />}
              onClick={() =>
                navigate(`/solicitudes/${solicitud.solicitudId}/documentos`)
              }
            >
              Centro Documental
            </Button>
          }
        />
      }
    >
      <div className="sol-detail-container">
        {/* ══ COLUMNA IZQUIERDA ══ */}
        <div className="sol-detail-main-col">
          {/* Card 1: Estado Hero + Acciones primarias */}
          <SolicitudHeroCard solicitud={solicitud} />

          {/* ══ ACCIONES POR FASE ══ */}
          <div className="sol-detail-phase-actions">
            {/* Fase 3: Asignar analista */}
            {solicitud.estado === 'DOCS_SUBMITTED' &&
              solicitud.analistaUsername === null && (
                <PhaseActionBtn
                  color="#f59e0b"
                  bg="rgba(245,158,11,0.1)"
                  icon={<FileCheck size={18} />}
                  label="Asignar Analista"
                  description="Asigna un analista para revisar los documentos presentados por el cliente"
                  onClick={() => setAssignAnalystOpen(true)}
                />
              )}

            {/* Fase 3: Validar documentos */}
            {solicitud.estado === 'DOCS_SUBMITTED' &&
              solicitud.analistaUsername !== null && (
                <PhaseActionBtn
                  color="#f59e0b"
                  bg="rgba(245,158,11,0.1)"
                  icon={<FileCheck size={18} />}
                  label="Validar Documentos"
                  description="Validar los documentos presentados por el cliente"
                  onClick={() => setDocsOpen(true)}
                />
              )}

            {/* Fase 4: Generar factura de inspección */}
            {solicitud.estado === 'DOCS_APPROVED' && (
              <PhaseActionBtn
                color="#3b82f6"
                bg="rgba(59,130,246,0.1)"
                icon={<CreditCard size={18} />}
                label="Generar Factura de Inspección"
                description="Emitir la factura de cobro por el servicio de inspección técnica"
                onClick={() => setInvoiceModalOpen(true)}
              />
            )}

            {/* Fase 4.5 / 5: Confirmar pago — abre el modal con preview + formulario */}
            {(solicitud.estado === 'FACTURA_INSPECCION_EMITIDA' ||
              solicitud.estado === 'PAGO_PENDIENTE') && (
              <>
                <PhaseActionBtn
                  color="#10b981"
                  bg="rgba(16,185,129,0.1)"
                  icon={<CreditCard size={18} />}
                  label={
                    solicitud.urlComprobante
                      ? 'Validar y Confirmar Pago'
                      : 'Subir y Confirmar Pago'
                  }
                  description={
                    solicitud.urlComprobante
                      ? 'Revise el comprobante del cliente y registre la confirmación del pago'
                      : 'Suba el comprobante de pago entregado por el cliente y confirme el pago en un solo paso'
                  }
                  onClick={() => setReceiptModalOpen(true)}
                />
                {/* Info básica de la factura debajo del botón */}
                <div className="sol-detail-payment-info-card">
                  <div className="sol-detail-payment-info-card__grid">
                    {solicitud.numeroFactura && (
                      <div className="sol-detail-payment-info-card__item">
                        <span className="sol-detail-payment-info-card__label">
                          N° Factura
                        </span>
                        <span className="sol-detail-payment-info-card__value">
                          {solicitud.numeroFactura}
                        </span>
                      </div>
                    )}
                    <div className="sol-detail-payment-info-card__item">
                      <span className="sol-detail-payment-info-card__label">
                        Concepto
                      </span>
                      <span className="sol-detail-payment-info-card__value">
                        Inspección Técnica de Acometida
                      </span>
                    </div>
                    {solicitud.montofactura != null && (
                      <div className="sol-detail-payment-info-card__item">
                        <span className="sol-detail-payment-info-card__label">
                          Monto
                        </span>
                        <span className="sol-detail-payment-info-card__value sol-detail-payment-info-card__value--accent">
                          ${solicitud.montofactura.toFixed(2)}
                        </span>
                      </div>
                    )}
                    {solicitud.fechaVencimiento && (
                      <div className="sol-detail-payment-info-card__item">
                        <span className="sol-detail-payment-info-card__label">
                          Vence
                        </span>
                        <span className="sol-detail-payment-info-card__value">
                          {new Date(
                            solicitud.fechaVencimiento
                          ).toLocaleDateString('es-EC', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </span>
                      </div>
                    )}
                    {solicitud.estadoPago && (
                      <div className="sol-detail-payment-info-card__item">
                        <span className="sol-detail-payment-info-card__label">
                          Estado
                        </span>
                        <span className="sol-detail-payment-info-card__value">
                          {solicitud.estadoPago}
                        </span>
                      </div>
                    )}
                    {solicitud.urlComprobante ? (
                      <div className="sol-detail-payment-info-card__item sol-detail-payment-info-card__item--full">
                        <span className="sol-detail-payment-info-card__label">
                          Comprobante
                        </span>
                        <span
                          className="sol-detail-payment-info-card__value"
                          style={{ color: '#10b981' }}
                        >
                          ✓ Subido por el cliente
                        </span>
                      </div>
                    ) : (
                      <div className="sol-detail-payment-info-card__item sol-detail-payment-info-card__item--full">
                        <span className="sol-detail-payment-info-card__label">
                          Comprobante
                        </span>
                        <span
                          className="sol-detail-payment-info-card__value"
                          style={{
                            color: '#f59e0b',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            flexWrap: 'wrap'
                          }}
                        >
                          ⚠ Pendiente de subir
                          <Button
                            size="xs"
                            variant="dashed"
                            color="primary"
                            onClick={() => setReceiptModalOpen(true)}
                          >
                            Subir por el cliente
                          </Button>
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* Fase 6: Emitir OT de inspección */}
            {solicitud.estado === 'PAGO_CONFIRMADO' && (
              <PhaseActionBtn
                color="#6366f1"
                bg="rgba(99,102,241,0.1)"
                icon={<Search size={18} />}
                label="Emitir Orden de Inspección Técnica"
                description="Crear y asignar la orden de trabajo para la visita de inspección en campo"
                onClick={() => setEmitInspectionOpen(true)}
              />
            )}

            {/* Fase 7: Iniciar inspección */}
            {solicitud.estado === 'ORDEN_INSPECCION_EMITIDA' && (
              <PhaseActionBtn
                color="#8b5cf6"
                bg="rgba(139,92,246,0.1)"
                icon={<Play size={18} />}
                label="Iniciar Inspección Técnica"
                description="Marcar el inicio de la inspección técnica en el predio del solicitante"
                onClick={() => {
                  void handleStartInspection();
                }}
                loading={isStartingInspection}
              />
            )}

            {/* Fase 8: Subir informe técnico */}
            {solicitud.estado === 'INSPECCION_EN_PROCESO' &&
              !solicitud.informeId && (
                <PhaseActionBtn
                  color="#a855f7"
                  bg="rgba(168,85,247,0.1)"
                  icon={<FileText size={18} />}
                  label={`Enviar Informe Técnico de Campo (${isInspectionCompleted ? 'INSPECCION REALIZADA' : 'INSPECCION NO REALIZADA'})`}
                  disabled={!isInspectionCompleted}
                  description="Cargar el informe con los resultados y observaciones de la inspección realizada"
                  onClick={() => setSubmitReportOpen(true)}
                />
              )}

            {/* Fase 9: Generar PDF para firmas -> Subir PDF firmado -> Emitir dictamen */}
            {isReportInReviewPhase && (
              <>
                <PhaseActionBtn
                  color="#6366f1"
                  bg="rgba(99,102,241,0.1)"
                  icon={<Download size={18} />}
                  label="Generar y Descargar Solicitud / Informe PDF para Firmas"
                  description="Generar la Hoja Oficial EPAA-SERV (4 firmas departamentales) en PDF para recabar las firmas correspondientes"
                  onClick={() => setFeasibilitySheetOpen(true)}
                />

                <PhaseActionBtn
                  color={hasSignedReport ? '#10b981' : '#f59e0b'}
                  bg={
                    hasSignedReport
                      ? 'rgba(16,185,129,0.1)'
                      : 'rgba(245,158,11,0.1)'
                  }
                  icon={
                    hasSignedReport ? (
                      <FileCheck size={18} />
                    ) : (
                      <Upload size={18} />
                    )
                  }
                  label={
                    hasSignedReport
                      ? 'Solicitud / Informe PDF Firmado Cargado (Reemplazar)'
                      : 'Subir Solicitud / Informe PDF Firmado'
                  }
                  description={
                    hasSignedReport
                      ? 'El PDF firmado ya fue cargado. Puede visualizarlo o reemplazarlo antes de emitir el dictamen'
                      : 'Adjunte el PDF firmado con las firmas correspondientes para habilitar la emisión del dictamen'
                  }
                  onClick={() => setUploadSignedReportOpen(true)}
                />

                {canEmitReportVerdict && (
                  <PhaseActionBtn
                    color="#06b6d4"
                    bg="rgba(6,182,212,0.1)"
                    icon={<ShieldCheck size={18} />}
                    label="Emitir Dictamen — Aprobar o Rechazar Informe"
                    description="Revisar el informe técnico firmado y emitir la resolución de aprobación o rechazo"
                    onClick={() => setApproveReportOpen(true)}
                  />
                )}
              </>
            )}

            {/* Fase 10: Generar contrato */}
            {solicitud.estado === 'INFORME_APROBADO' && (
              <PhaseActionBtn
                color="#ec4899"
                bg="rgba(236,72,153,0.1)"
                icon={<FileSignature size={18} />}
                label="Generar Contrato de Servicio"
                description="Crear el contrato oficial de suministro de agua potable para el solicitante"
                onClick={() => setGenerateContractOpen(true)}
              />
            )}

            {/* Fase 11: Firmar contrato */}
            {solicitud.estado === 'CONTRATO_GENERADO' &&
              solicitud.contratoId && (
                <PhaseActionBtn
                  color="#10b981"
                  bg="rgba(16,185,129,0.1)"
                  icon={<FileCheck size={18} />}
                  label={
                    solicitud.estadoFirma === 'FIRMADO_USUARIO'
                      ? 'Revisar Contratos Firmados y Contrafirmar (EPAA-AA)'
                      : 'Registrar Firma del Contrato'
                  }
                  description={
                    solicitud.estadoFirma === 'FIRMADO_USUARIO'
                      ? 'El cliente ya subió los contratos firmados. Revíselos y registre la contrafirma de EPAA para avanzar a instalación'
                      : 'Registrar la firma del cliente y/o EPAA para formalizar los contratos de servicio'
                  }
                  onClick={() => setSignContractOpen(true)}
                />
              )}

            {/* Fase 12: Emitir OT de instalación */}
            {solicitud.estado === 'CONTRATO_FIRMADO' && (
              <PhaseActionBtn
                color="#f97316"
                bg="rgba(249,115,22,0.1)"
                icon={<Wrench size={18} />}
                label="Emitir Orden de Trabajo — Instalación"
                description="Generar la orden de trabajo para la instalación de la acometida de agua"
                onClick={() => setEmitInstallationOpen(true)}
              />
            )}

            {/* Fase 13: Iniciar instalación */}
            {solicitud.estado === 'OT_INSTALACION_EMITIDA' && (
              <PhaseActionBtn
                color="#f97316"
                bg="rgba(249,115,22,0.1)"
                icon={<Play size={18} />}
                label="Iniciar Proceso de Instalación"
                description="Iniciar la ejecución de la instalación física de la acometida en el predio"
                onClick={() => {
                  void handleStartInstallation();
                }}
                loading={isStartingInstallation}
              />
            )}

            {/* Fase 13b: Instalación en proceso → acceso directo a OT para informe de instalación */}
            {isInstallationInProgress && (
              <PhaseActionBtn
                color="#0ea5e9"
                bg="rgba(14,165,233,0.1)"
                icon={<Wrench size={18} />}
                label={
                  installationWorkOrder?.codigoOrden
                    ? `Ir a OT ${installationWorkOrder.codigoOrden} — Registrar Informe de Instalación`
                    : 'Ir a Orden de Trabajo — Registrar Informe de Instalación'
                }
                description="Abrir la orden de trabajo de instalación para cargar el informe de campo y finalizar o reportar incidencias"
                onClick={() =>
                  navigate(
                    installationWorkOrder?.codigoOrden
                      ? `/work-orders/search?code=${encodeURIComponent(installationWorkOrder.codigoOrden)}`
                      : '/work-orders/search'
                  )
                }
              />
            )}

            {/* Fase 13c: Instalación fallida → re-emitir OT de instalación */}
            {canReemitInstallationOrder && (
              <PhaseActionBtn
                color="#ef4444"
                bg="rgba(239,68,68,0.1)"
                icon={<Wrench size={18} />}
                label="Re-emitir Orden de Trabajo — Instalación"
                description="La instalación anterior fue reportada como fallida. Reprograme una nueva orden de instalación"
                onClick={() => setEmitInstallationOpen(true)}
              />
            )}

            {/* Fase 14: Registro catastral */}
            {(solicitud.estado === 'INSTALACION_COMPLETADA' ||
              solicitud.estado === 'REGISTRO_CATASTRAL_PENDIENTE') && (
              <PhaseActionBtn
                color="#10b981"
                bg="rgba(16,185,129,0.1)"
                icon={<Zap size={18} />}
                label="Registro Catastral y Activación del Suministro"
                description="Registrar la clave catastral y activar el suministro de agua en el sistema"
                onClick={() => setRegisterCadastralOpen(true)}
              />
            )}
          </div>

          {/* ══ PANEL CONTRATO (cuando aplica) ══ */}
          <SolicitudContractCard solicitud={solicitud} />

          {/* ══ PANEL INFORME (cuando aplica) ══ */}
          <SolicitudTechnicalReportCard solicitud={solicitud} />

          {/* ══ ÓRDENES DE TRABAJO (cuando aplica) ══ */}
          <SolicitudWorkOrderCard
            workOrders={workOrders}
            onViewOrder={(code) =>
              navigate(`/work-orders/search?code=${encodeURIComponent(code)}`)
            }
          />

          {/* Card 2: Información General */}
          <SolicitudInfoCard solicitud={solicitud} />

          {/* Card 3: Documentos */}
          <SolicitudDocsCard
            solicitud={solicitud}
            setDocsOpen={setDocsOpen}
            setSelectedDocId={setSelectedDocId}
            onFileReplace={(docId, file, documentTypeId) => {
              void handleDocFileReplace(docId, file, documentTypeId);
            }}
            onOpenCroquisCorrection={(doc) => setCroquisDocToCorrect(doc)}
            uploadingDocId={uploadingDocId}
            onBulkCorrectionsClick={() => setSubmitCorrectionsModalOpen(true)}
            onOpenDossier={() =>
              navigate(`/solicitudes/${solicitud.solicitudId}/documentos`)
            }
          />
        </div>

        {/* ══ COLUMNA DERECHA ══ */}
        <div className="sol-detail-sidebar-col">
          {/* Métricas del servicio */}
          <SolicitudMetricsCard solicitud={solicitud} />

          {/* Timeline */}
          <SolicitudTimelineCard matchedTracking={matchedTracking} />
        </div>
      </div>

      {/* ══ MODALES ══ */}

      {/* Visor documentos */}
      {docsOpen && (
        <SolicitudDocumentPreviewModal
          isOpen={docsOpen}
          onClose={() => {
            setDocsOpen(false);
            setSelectedDocId(undefined);
          }}
          documentos={solicitud.documentos}
          solicitudNumero={solicitud.solicitudNumero}
          solicitudId={solicitud.solicitudId}
          onValidationSuccess={reload}
          initialActiveId={selectedDocId}
        />
      )}

      {/* Asignar analista */}
      {assignAnalystOpen && (
        <AssignAnalystToSolicitudModal
          isOpen={assignAnalystOpen}
          onClose={() => setAssignAnalystOpen(false)}
          solicitud={solicitud}
          onSubmit={() => {
            setAssignAnalystOpen(false);
            reload();
          }}
        />
      )}

      {/* Crear factura inspección */}
      {invoiceModalOpen && (
        <CreateInspectionInvoiceModal
          isOpen={invoiceModalOpen}
          onClose={() => setInvoiceModalOpen(false)}
          solicitudId={solicitud.solicitudId}
          solicitudNumero={solicitud.solicitudNumero}
          onSuccess={reload}
        />
      )}

      {/* Ver / confirmar comprobante */}
      <PaymentReceiptPreviewModal
        isOpen={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        documento={paymentDocument}
        facturaLabel={
          solicitud.numeroFactura
            ? `Factura ${solicitud.numeroFactura}`
            : solicitud.solicitudNumero
        }
        numeroFactura={solicitud.numeroFactura}
        montofactura={solicitud.montofactura}
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        paymentReference={paymentReference}
        setPaymentReference={setPaymentReference}
        isConfirmingPayment={isConfirmingPayment}
        handleConfirmPayment={(file) => {
          void (async () => {
            const ok = await handleConfirmPayment(file);
            if (ok) {
              setReceiptModalOpen(false);
            }
          })();
        }}
        isRejectingPayment={isRejectingPayment}
        handleRejectPayment={(reason) => {
          void (async () => {
            const ok = await handleRejectPayment(reason);
            if (ok) {
              setReceiptModalOpen(false);
            }
          })();
        }}
      />

      {solicitud.documentos && (
        <SubmitCorrectionsModal
          isOpen={submitCorrectionsModalOpen}
          onClose={() => setSubmitCorrectionsModalOpen(false)}
          rejectedDocuments={rejectedDocuments}
          onSubmitCorrections={async (files, documentIds) => {
            const ok = await handleBulkCorrectionsSubmit(files, documentIds);
            if (ok) {
              setSubmitCorrectionsModalOpen(false);
            }
          }}
          isSubmitting={isSubmittingCorrections}
          solicitud={solicitud}
        />
      )}

      {croquisDocToCorrect && (
        <CorrectOfficialCroquisModal
          isOpen={Boolean(croquisDocToCorrect)}
          onClose={() => setCroquisDocToCorrect(null)}
          solicitud={solicitud}
          document={croquisDocToCorrect}
          isSubmitting={uploadingDocId === croquisDocToCorrect.id}
          onConfirm={async (correctedFile) => {
            const ok = await handleDocFileReplace(
              croquisDocToCorrect.id,
              correctedFile,
              Number(croquisDocToCorrect.tipodocumento)
            );
            if (ok) {
              setCroquisDocToCorrect(null);
            }
          }}
        />
      )}

      {/* Fase 6: Emitir OT Inspección */}
      {emitInspectionOpen && (
        <EmitInspectionOrderModal
          isOpen={emitInspectionOpen}
          onClose={() => setEmitInspectionOpen(false)}
          solicitudId={solicitud.solicitudId}
          solicitudNumero={solicitud.solicitudNumero}
          emitterId={user?.userId ?? ''}
          onSuccess={reload}
        />
      )}

      {/* Fase 8: Subir informe */}
      {submitReportOpen && (
        <SubmitInspectionReportModal
          isOpen={submitReportOpen}
          onClose={() => setSubmitReportOpen(false)}
          solicitudId={solicitud.solicitudId}
          solicitudNumero={solicitud.solicitudNumero}
          workOrderId={inspectionWorkOrder?.workOrderId ?? ''}
          codigoOrden={inspectionWorkOrder?.codigoOrden ?? ''}
          technicianId={user?.userId ?? ''}
          initialConnectionDiameter={extractSolicitudConnectionDiameter(
            solicitud
          )}
          initialServiceType={solicitud.tipoAcometida}
          onSuccess={reload}
        />
      )}

      {/* Fase 9.1: Generar y descargar PDF para firmas (Hoja EPAA-SERV) */}
      {feasibilitySheetOpen && (
        <TechnicalFeasibilitySheetModal
          isOpen={feasibilitySheetOpen}
          onClose={() => setFeasibilitySheetOpen(false)}
          solicitud={solicitud}
        />
      )}

      {/* Fase 9.2: Subir solicitud / informe técnico PDF firmado */}
      {uploadSignedReportOpen && solicitud.informeId && (
        <UploadSignedInspectionReportModal
          isOpen={uploadSignedReportOpen}
          onClose={() => setUploadSignedReportOpen(false)}
          reportId={solicitud.informeId}
          solicitudId={solicitud.solicitudId}
          solicitudNumero={solicitud.solicitudNumero}
          userId={user?.userId ?? ''}
          existingSignedReportUrl={solicitud.urlInformeFirmado}
          onOpenGeneratePdf={() => setFeasibilitySheetOpen(true)}
          onSuccess={reload}
        />
      )}

      {/* Fase 9.3: Aprobar informe (solo habilitado cuando existe el PDF firmado) */}
      {approveReportOpen && canEmitReportVerdict && (
        <ApproveInspectionReportModal
          isOpen={approveReportOpen}
          onClose={() => setApproveReportOpen(false)}
          reportId={solicitud.informeId ?? ''}
          solicitudNumero={solicitud.solicitudNumero}
          approverId={user?.userId ?? ''}
          solicitud={solicitud}
          onSuccess={reload}
        />
      )}

      {/* Fase 10: Generar contrato */}
      {generateContractOpen && (
        <GenerateContractModal
          isOpen={generateContractOpen}
          onClose={() => setGenerateContractOpen(false)}
          solicitudId={solicitud.solicitudId}
          solicitudNumero={solicitud.solicitudNumero}
          generatorId={user?.userId ?? ''}
          propertyUse={solicitud.usoPredio}
          defaultMaterialCost={solicitud.costoMateriales ?? undefined}
          defaultLaborCost={solicitud.costoManoObra ?? undefined}
          solicitud={solicitud}
          onSuccess={reload}
        />
      )}

      {/* Fase 11: Firmar contrato */}
      {signContractOpen && solicitud.contratoId && (
        <SignContractModal
          isOpen={signContractOpen}
          onClose={() => setSignContractOpen(false)}
          contractId={solicitud.contratoId}
          contractNumber={solicitud.numeroContrato}
          solicitudId={solicitud.solicitudId}
          solicitudNumero={solicitud.solicitudNumero}
          userId={user?.userId ?? ''}
          waterGeneratedContractUrl={solicitud.urlContratoAguaGenerado}
          sewerGeneratedContractUrl={solicitud.urlContratoCanalizacionGenerado}
          waterSignedContractUrl={solicitud.urlContratoAguaFirmado}
          sewerSignedContractUrl={solicitud.urlContratoCanalizacionFirmado}
          existingSignedContractUrl={solicitud.urlContratoFirmado}
          currentSignatureStatus={solicitud.estadoFirma}
          currentSignatureObservation={solicitud.observacionFirma}
          onSuccess={reload}
        />
      )}

      {/* Fase 12: Emitir OT Instalación */}
      {emitInstallationOpen && (
        <EmitInstallationOrderModal
          isOpen={emitInstallationOpen}
          onClose={() => setEmitInstallationOpen(false)}
          solicitudId={solicitud.solicitudId}
          solicitudNumero={solicitud.solicitudNumero}
          emitterId={user?.userId ?? ''}
          onSuccess={reload}
        />
      )}

      {/* Fase 14: Registro catastral */}
      {registerCadastralOpen && (
        <RegisterCadastralModal
          isOpen={registerCadastralOpen}
          onClose={() => setRegisterCadastralOpen(false)}
          solicitudId={solicitud.solicitudId}
          solicitudNumero={solicitud.solicitudNumero}
          contractId={solicitud.contratoId ?? undefined}
          registratorId={user?.userId ?? ''}
          solicitud={solicitud}
          defaultCadastralKey={solicitud.claveCatastral ?? undefined}
          defaultAddress={solicitud.direccion}
          onSuccess={reload}
        />
      )}
    </PageLayout>
  );
};
