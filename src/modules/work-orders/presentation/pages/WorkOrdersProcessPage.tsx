/**
 * WorkOrdersProcessPage — Proceso fase-a-fase de una OT
 *
 * Clean Architecture — Presentation layer.
 * Espejo exacto de SolicitudDetailPage para el módulo de work-orders.
 *
 * SOLID:
 *   SRP: orquesta sub-paneles y modales; sin lógica de negocio.
 *   OCP: nueva fase → nuevo modal + nuevo PhaseActionBtn; nada más cambia.
 *   DIP: depende de Use Cases (interfaces), no de repos concretos.
 *
 * BPMN de la OT — fases implementadas:
 *   NOTIFICADA       → Recepcionar OT (inline quick-action)
 *   PENDIENTE        → Asignar técnico responsable (inline WorkersCard)
 *   ASIGNADA         → Iniciar Preparación (inline quick-action)
 *   PREPARACION      → Crear Checklist (CreateChecklistModal)
 *   REVISION_RECHAZADA → informativo / reiniciar
 *   EN_PROCESO       → Iniciar Ejecución en Campo (inline)
 *   EN_PROCESO       → Registrar Material (inline MaterialsCard)
 *   EN_PROCESO       → Registrar Costo (inline MaterialsCard)
 *   EN_PROCESO       → Adjuntar Evidencia (inline AttachmentsCard)
 *   EJECUTADA        → Control de Calidad (CreateQualityControlModal)
 *   EJECUTADA        → Completar OT (inline quick-action)
 *   COMPLETADA       → Encuesta Satisfacción (RegisterSurveyModal)
 */
import React, {
  useState,
  useCallback,
  useMemo,
  useEffect,
  useRef
} from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { useAuth } from '@/shared/presentation/context/AuthContext';
import { DocumentPreviewModal } from '@/shared/presentation/components/DocumentPreviewModal';
import { WorkOrderPdfGenerator } from '../components/templates/pdf/WorkOrderPdfGenerator';

// ── Use Cases ──────────────────────────────────────────────────────────────────
import { GetOrdenTrabajoDetalleByNumeroOrdenUseCase } from '../../application/usecases/GetOrdenTrabajoDetalleByNumeroOrdenUseCase';
import { GetOrdenTrabajoTrackingByNumeroOrdenUseCase } from '../../application/usecases/GetOrdenTrabajoTrackingByNumeroOrdenUseCase';
import { ReceiveWorkOrderUseCase } from '../../application/usecases/ReceiveWorkOrderUseCase';
import { AssignWorkOrderToWorkerUseCase } from '../../application/usecases/AssignWorkOrderToWorkerUseCase';
import { StartPreparationUseCase } from '../../application/usecases/StartPreparationUseCase';
import { CreatePreparationInspectionUseCase } from '../../application/usecases/CreatePreparationInspectionUseCase';
import { ResolvePreparationInspectionUseCase } from '../../application/usecases/ResolvePreparationInspectionUseCase';
import { FinishExecutionUseCase } from '../../application/usecases/FinishExecutionUseCase';
import { AddWorkersBatchToWorkOrderUseCase } from '../../application/usecases/AddWorkersBatchToWorkOrderUseCase';
import { RemoveWorkerFromWorkOrderUseCase } from '../../application/usecases/RemoveWorkerFromWorkOrderUseCase';
import { AddWorkOrderMaterialsBatchUseCase } from '../../application/usecases/AddWorkOrderMaterialsBatchUseCase';
import { AddAdditionalCostsBatchUseCase } from '../../application/usecases/AddAdditionalCostsBatchUseCase';
import { AddWorkOrderAttachmentUseCase } from '../../application/usecases/AddWorkOrderAttachmentUseCase';
import { CreateQualityControlUseCase } from '../../application/usecases/CreateQualityControlUseCase';
import { ExecuteAutoStepUseCase } from '../../application/usecases/ExecuteAutoStepUseCase';
import { CompleteWorkOrderFlowUseCase } from '../../application/usecases/CompleteWorkOrderFlowUseCase';
import { RegisterSatisfactionSurveyUseCase } from '../../application/usecases/RegisterSatisfactionSurveyUseCase';
import { SubmitInstallationReportUseCase } from '../../application/usecases/SubmitInstallationReportUseCase';
import { ProcessWorkOrderRepositoryImpl } from '../../infrastructure/repositories/ProcessWorkOrderRepositoryImpl';
import {
  WorkOrderAutomationPolicy,
  WorkOrderAutoStepResolver
} from '../../domain/automation/WorkOrderAutomationPolicy';
import {
  EVIDENCE_STAGES,
  type EvidenceStageCode
} from '../../domain/constants/evidence-stage';

// ── Request DTO ────────────────────────────────────────────────────────────────
import { ProcessWorkOrderRequest } from '../../domain/schemas/dto/request/process-work-order.request';

// ── Domain types ───────────────────────────────────────────────────────────────
import type { OrdenTrabajoDetalle } from '../../domain/schemas/dto/response/work-orders.get.response';
import type { OrdenTrabajoTracking } from '../../domain/schemas/dto/response/work-orders.get.response';
import type { SubmitInstallationReportCommand } from '../../domain/schemas/dto/commands/submit-installation-report.command';

// ── Sub-components ─────────────────────────────────────────────────────────────
import { WorkOrderHeroCard } from '../components/detail/WorkOrderHeroCard';
import { WorkOrderInfoCard } from '../components/detail/WorkOrderInfoCard';
import { WorkOrderMetricsCard } from '../components/detail/WorkOrderMetricsCard';
import { WorkOrderTimelineCard } from '../components/detail/WorkOrderTimelineCard';
import { WorkOrderMaterialsCard } from '../components/detail/WorkOrderMaterialsCard';
import { WorkOrderAttachmentsCard } from '../components/detail/WorkOrderAttachmentsCard';
import { WorkOrderQualityCard } from '../components/detail/WorkOrderQualityCard';
import { WorkOrderSatisfactionCard } from '../components/detail/WorkOrderSatisfactionCard';
import { WorkOrderPhaseActionBtn } from '../components/WorkOrderPhaseActionBtn';
import { WorkOrderWorkersCard } from '../components/detail/WorkOrderWorkersCard';

// ── Modales ────────────────────────────────────────────────────────────────────
import { AssignToWorkerModal } from '../components/modals/AssignToWorkerModal';
import { CreateChecklistModal } from '../components/modals/CreateChecklistModal';
import { CreateQualityControlModal } from '../components/modals/CreateQualityControlModal';
import { RegisterSurveyModal } from '../components/modals/RegisterSurveyModal';
import { SubmitInspectionReportModal } from '@/modules/processes/solicitudes/presentation/components/SubmitInspectionReportModal';
import { SubmitInstallationReportModal } from '../components/modals/SubmitInstallationReportModal';

// ── Icons ──────────────────────────────────────────────────────────────────────
import {
  Search,
  Inbox,
  User,
  UserCheck,
  Play,
  ClipboardCheck,
  Zap,
  ShieldCheck,
  Star,
  AlertTriangle,
  X,
  FileText,
  Wrench,
  Check,
  ChevronLeft,
  ChevronRight,
  Printer
} from 'lucide-react';
import '../styles/WorkOrdersProcessPage.css';
import {
  resolveCompletionPreStep,
  type CompletionPreStep
} from '../completion/orderCompletionStrategies';
import {
  CompletionPreStepHost,
  type CompletionPreStepResult
} from '../completion/CompletionPreStepHost';
import { syncEvidenceToWorkOrder } from '../completion/syncEvidenceToWorkOrder';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';
import { AutoProcessingView } from '../components/common/AutoProcessingView';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';

const STEPS = [
  { label: 'Recepción', icon: Inbox },
  { label: 'Asignación', icon: User },
  { label: 'Preparación', icon: ClipboardCheck },
  { label: 'Personal y Materiales', icon: Wrench },
  { label: 'Evidencias', icon: FileText },
  { label: 'Calidad', icon: ShieldCheck },
  { label: 'Cierre', icon: Star }
];

const getActiveStepIndex = (
  estado: string,
  executionSubStep: number,
  isTechnicianAssigned?: boolean
): number => {
  const upper = (estado || '').toUpperCase();
  if (upper === 'NOTIFICADA') return 0;
  if (
    upper === 'PENDIENTE' ||
    ([
      'EN_PROCESO',
      'EN_PROCESO_INSPECCION',
      'EN_PROCESO_INSTALACION'
    ].includes(upper) && isTechnicianAssigned === false)
  ) {
    return 1;
  }
  if (
    ['ASIGNADA', 'PREPARACION', 'REVISION_RECHAZADA'].includes(upper)
  )
    return 2;
  if (
    ['EN_PROCESO', 'EN_PROCESO_INSPECCION', 'EN_PROCESO_INSTALACION'].includes(
      upper
    )
  ) {
    return 3 + executionSubStep;
  }
  if (
    ['EJECUTADA', 'INSPECCION_EJECUTADA', 'INSTALACION_EJECUTADA'].includes(
      upper
    )
  )
    return 5;
  if (
    ['COMPLETADA', 'INSPECCION_COMPLETADA', 'INSTALACION_COMPLETADA'].includes(
      upper
    )
  )
    return 6;
  return 0;
};

interface WorkOrdersProcessPageProps {
  isEmbedded?: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
export const WorkOrdersProcessPage: React.FC<WorkOrdersProcessPageProps> = ({
  isEmbedded = false
}) => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const pickSolicitudId = (source: unknown): string | null => {
    if (!source || typeof source !== 'object') return null;
    const data = source as Record<string, unknown>;
    const metadata =
      data.metadata && typeof data.metadata === 'object'
        ? (data.metadata as Record<string, unknown>)
        : null;

    const candidates = [
      data.idEntidadOrigen,
      data.id_entidad_origen,
      data.solicitudId,
      data.idSolicitud,
      data.id_solicitud,
      metadata?.idEntidadOrigen,
      metadata?.id_entidad_origen,
      metadata?.solicitudId,
      metadata?.idSolicitud,
      metadata?.id_solicitud
    ];

    for (const value of candidates) {
      if (typeof value === 'string' && value.trim().length > 0) {
        return value.trim();
      }
      if (typeof value === 'number' && Number.isFinite(value)) {
        return String(value);
      }
    }
    return null;
  };

  const esOTInspeccionAcometida = (workOrder: OrdenTrabajoDetalle): boolean => {
    const nombre = (workOrder.tipoTrabajo ?? '').toUpperCase();
    const isInspeccion =
      nombre.includes('INSPECCION') ||
      nombre.includes('INSPECCIÓN') ||
      nombre.includes('FACTIBILIDAD');
    const isOrigenSolicitud =
      (workOrder.origen ?? '').toUpperCase() === 'SOLICITUD';
    const solId = pickSolicitudId(workOrder);
    return isInspeccion && isOrigenSolicitud && !!solId;
  };

  const esOTInstalacionAcometida = (
    workOrder: OrdenTrabajoDetalle
  ): boolean => {
    const nombre = (workOrder.tipoTrabajo ?? '').toUpperCase();
    const descripcion = (workOrder.tipoTrabajoDescripcion ?? '').toUpperCase();
    const origen = (workOrder.origen ?? '').toUpperCase();

    const isInstalacion =
      nombre.includes('INSTALACION') ||
      nombre.includes('INSTALACIÓN') ||
      nombre.includes('MEDIDOR') ||
      descripcion.includes('INSTALACION') ||
      descripcion.includes('INSTALACIÓN') ||
      descripcion.includes('MEDIDOR');

    const isOrigenSolicitud =
      origen === 'SOLICITUD' ||
      origen.includes('SOLICITUD DE SERVICIO') ||
      origen.includes('SOLICITUD');
    const solId = pickSolicitudId(workOrder);

    return isInstalacion && isOrigenSolicitud && !!solId;
  };

  // ── Data state ──────────────────────────────────────────────────────────────
  const [orden, setOrden] = useState<OrdenTrabajoDetalle | null>(null);
  const [tracking, setTracking] = useState<OrdenTrabajoTracking | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAutoProcessing, setIsAutoProcessing] = useState(false);
  const autoRunningRef = useRef(false);
  const automationPolicy = useMemo(
    () => WorkOrderAutomationPolicy.defaults(),
    []
  );
  const [error, setError] = useState<string | null>(null);
  const [reloadTrigger, setReloadTrigger] = useState(0);
  const [executionSubStep, setExecutionSubStep] = useState(0); // 0: Personal y Materiales, 1: Evidencias

  // ── Search state ────────────────────────────────────────────────────────────
  const [currentCode, setCurrentCode] = useState('');

  // ── Modal state (uno por fase) ──────────────────────────────────────────────
  const [assignWorkerOpen, setAssignWorkerOpen] = useState(false);
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [isResolvingChecklist, setIsResolvingChecklist] = useState(false);
  const [qualityControlOpen, setQualityControlOpen] = useState(false);
  const [registerSurveyOpen, setRegisterSurveyOpen] = useState(false);
  const [submitReportOpen, setSubmitReportOpen] = useState(false);
  const [submitInstallationReportOpen, setSubmitInstallationReportOpen] =
    useState(false);
  const [completionPreStep, setCompletionPreStep] = useState<CompletionPreStep>(
    { type: 'NONE' }
  );

  // ── Document PDF preview state (Single Work Order template) ──
  const [docPreviewUrl, setDocPreviewUrl] = useState<string | null>(null);
  const [isDocPreviewOpen, setIsDocPreviewOpen] = useState(false);
  const [isGeneratingDocPdf, setIsGeneratingDocPdf] = useState(false);
  const [pdfFileName, setPdfFileName] = useState<string>(
    'Orden_de_Trabajo.pdf'
  );

  // ── Quick-action loading (inline buttons) ───────────────────────────────────
  const [isReceiving, setIsReceiving] = useState(false);
  const [isStartingPrep, setIsStartingPrep] = useState(false);
  const [isRestartingPrep, setIsRestartingPrep] = useState(false);
  const [isFinishingExec, setIsFinishingExec] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);

  // ── Modal action loading ────────────────────────────────────────────────────
  const [isModalLoading, setIsModalLoading] = useState(false);

  // ── Status groups (flujo estándar + inspección + instalación) ─────────────
  const isExecutionState = (status?: string | null) =>
    ['EN_PROCESO', 'EN_PROCESO_INSPECCION', 'EN_PROCESO_INSTALACION'].includes(
      status ?? ''
    );

  const isExecutedState = (status?: string | null) =>
    ['EJECUTADA', 'INSPECCION_EJECUTADA', 'INSTALACION_EJECUTADA'].includes(
      status ?? ''
    );

  const isCompletedState = (status?: string | null) =>
    ['COMPLETADA', 'INSPECCION_COMPLETADA', 'INSTALACION_COMPLETADA'].includes(
      status ?? ''
    );

  // ── Use cases (memoized, DIP) ───────────────────────────────────────────────
  const repo = useMemo(() => new ProcessWorkOrderRepositoryImpl(), []);

  const detalleUseCase = useMemo(
    () => new GetOrdenTrabajoDetalleByNumeroOrdenUseCase(repo),
    [repo]
  );
  const trackingUseCase = useMemo(
    () => new GetOrdenTrabajoTrackingByNumeroOrdenUseCase(repo),
    [repo]
  );
  const receiveUseCase = useMemo(
    () => new ReceiveWorkOrderUseCase(repo),
    [repo]
  );
  const assignWorkerUseCase = useMemo(
    () => new AssignWorkOrderToWorkerUseCase(repo),
    [repo]
  );
  const startPrepUseCase = useMemo(
    () => new StartPreparationUseCase(repo),
    [repo]
  );
  const checklistUseCase = useMemo(
    () => new CreatePreparationInspectionUseCase(repo),
    [repo]
  );
  const resolveChecklistUseCase = useMemo(
    () => new ResolvePreparationInspectionUseCase(repo),
    [repo]
  );
  const finishExecUseCase = useMemo(
    () => new FinishExecutionUseCase(repo),
    [repo]
  );
  const addWorkersBatchUseCase = useMemo(
    () => new AddWorkersBatchToWorkOrderUseCase(repo),
    [repo]
  );
  const removeWorkerUseCase = useMemo(
    () => new RemoveWorkerFromWorkOrderUseCase(repo),
    [repo]
  );
  const materialsBatchUseCase = useMemo(
    () => new AddWorkOrderMaterialsBatchUseCase(repo),
    [repo]
  );
  const costsBatchUseCase = useMemo(
    () => new AddAdditionalCostsBatchUseCase(repo),
    [repo]
  );
  const attachmentUseCase = useMemo(
    () => new AddWorkOrderAttachmentUseCase(repo),
    [repo]
  );
  const qcUseCase = useMemo(
    () => new CreateQualityControlUseCase(repo),
    [repo]
  );
  const executeAutoStepUseCase = useMemo(
    () => new ExecuteAutoStepUseCase(repo),
    [repo]
  );
  const completeFlowUseCase = useMemo(
    () => new CompleteWorkOrderFlowUseCase(repo),
    [repo]
  );
  const surveyUseCase = useMemo(
    () => new RegisterSatisfactionSurveyUseCase(repo),
    [repo]
  );
  const submitInstallationReportUseCase = useMemo(
    () => new SubmitInstallationReportUseCase(repo),
    [repo]
  );

  // ── PDF Print Handler ──────────────────────────────────────────────────────
  const handlePrintWorkOrderPdf = useCallback(async () => {
    const targetCode = currentCode || orden?.codigoOrden || '';
    if (!targetCode && !orden) return;

    setIsDocPreviewOpen(true);
    setIsGeneratingDocPdf(true);
    setPdfFileName(`Orden_de_Trabajo_${targetCode || 'OT'}.pdf`);
    try {
      // Clean Architecture: Obtener el detalle completo mediante UseCase o usar el orden cargado
      const detailToUse =
        (targetCode ? await detalleUseCase.execute(targetCode) : null) || orden;


      if (!detailToUse) return;

      const printedBy = user?.username || 'solanoa';
      const inputData = { ...detailToUse, printedBy };

      const generator = new WorkOrderPdfGenerator();
      const url = await generator.generateBlobUrl([inputData]);
      setDocPreviewUrl(url);
    } catch (err) {
      console.error('Error al generar PDF de la Orden de Trabajo:', err);
    } finally {
      setIsGeneratingDocPdf(false);
    }
  }, [currentCode, orden, detalleUseCase, user]);

  const handleCloseDocPreview = useCallback(() => {
    setIsDocPreviewOpen(false);
    setTimeout(() => {
      if (docPreviewUrl) {
        URL.revokeObjectURL(docPreviewUrl);
        setDocPreviewUrl(null);
      }
    }, 300);
  }, [docPreviewUrl]);

  // ── Helpers ─────────────────────────────────────────────────────────────────
  const reload = useCallback(() => setReloadTrigger((p) => p + 1), []);

  const currentUserId = user?.userId ?? '';
  const esFlujoAcometidaSolicitud =
    orden !== null && esOTInspeccionAcometida(orden);
  const requiereInformeSolicitud =
    esFlujoAcometidaSolicitud && orden?.estado === 'EN_PROCESO_INSPECCION';

  const esFlujoAcometidaInstalacion =
    orden !== null && esOTInstalacionAcometida(orden);
  const requiereInformeInstalacionSolicitud =
    esFlujoAcometidaInstalacion && orden?.estado === 'EN_PROCESO_INSTALACION';

  const solicitudOrigenId = useMemo(
    () => pickSolicitudId(orden) ?? pickSolicitudId(tracking),
    [orden, tracking]
  );

  const currentStepGuide = useMemo(() => {
    if (!orden) return null;
    const estado = orden.estado ?? '';
    if (estado === 'NOTIFICADA') {
      return {
        phase: 'Fase 2',
        title: 'Recepción Operativa',
        action: 'Acción actual: Recepcionar Orden de Trabajo.'
      };
    }
    if (estado === 'PENDIENTE') {
      return {
        phase: 'Fase 2',
        title: 'Asignación de Personal',
        action: 'Acción actual: Asignar técnico responsable.'
      };
    }
    if (estado === 'ASIGNADA') {
      return {
        phase: 'Fase 3',
        title: 'Preparación de Campo',
        action: 'Acción actual: Iniciar preparación.'
      };
    }
    if (estado === 'PREPARACION' && !orden.idInspeccion) {
      return {
        phase: 'Fase 3',
        title: 'Checklist de Preparación',
        action: 'Acción actual: Registrar inspección de preparación.'
      };
    }
    if (estado === 'PREPARACION' && orden.idInspeccion) {
      return {
        phase: 'Fase 3',
        title: 'Resolución de Checklist',
        action: 'Acción actual: Aprobar o rechazar inspección.'
      };
    }
    if (estado === 'REVISION_RECHAZADA') {
      return {
        phase: 'Fase 3',
        title: 'Corrección de Preparación',
        action: 'Acción actual: Reiniciar preparación.'
      };
    }
    if (isExecutionState(estado)) {
      if (executionSubStep === 0) {
        return {
          phase: 'Ejecución',
          title: 'Personal y Materiales',
          action:
            'Paso 1: Asigna personal de apoyo y registra materiales o costos adicionales consumidos.'
        };
      }
      return {
        phase: 'Ejecución',
        title: 'Evidencias de Campo',
        action:
          requiereInformeSolicitud || requiereInformeInstalacionSolicitud
            ? 'Paso 2: Sube fotos/documentos de evidencia y envía el informe técnico obligatorio.'
            : 'Paso 2: Sube fotos/documentos de evidencia y finaliza la ejecución.'
      };
    }
    if (isExecutedState(estado)) {
      return {
        phase: 'Fase 5',
        title: 'Control de Calidad y Cierre',
        action: 'Acción actual: Emitir control de calidad y completar OT.'
      };
    }
    if (isCompletedState(estado)) {
      if (!orden.idControl && !orden.idEncuesta) {
        return {
          phase: 'Fase 6',
          title: 'Cierre de Orden',
          action:
            'Acción actual: Emitir control de calidad y registrar encuesta de satisfacción.'
        };
      }
      if (!orden.idControl) {
        return {
          phase: 'Fase 6',
          title: 'Control de Calidad',
          action: 'Acción actual: Emitir control de calidad pendiente.'
        };
      }
      if (!orden.idEncuesta) {
        return {
          phase: 'Fase 6',
          title: 'Cierre con Cliente',
          action: 'Acción actual: Registrar encuesta de satisfacción.'
        };
      }
    }
    return {
      phase: 'Proceso',
      title: 'Orden en Estado Final',
      action: 'No hay acciones pendientes para esta OT.'
    };
  }, [
    orden,
    requiereInformeSolicitud,
    requiereInformeInstalacionSolicitud,
    executionSubStep
  ]);

  // ── Optional prefill from route query (?code=OT-...) ───────────────────────
  useEffect(() => {
    const codeParam = searchParams.get('code')?.trim().toUpperCase();
    if (!codeParam) return;
    setCurrentCode(codeParam);
  }, [searchParams]);

  const runAutoSteps = useCallback(
    async (currentOrder: OrdenTrabajoDetalle) => {
      if (autoRunningRef.current) return;
      const initialStep = WorkOrderAutoStepResolver.nextBackgroundStep(
        currentOrder,
        automationPolicy
      );
      if (!initialStep) return;

      autoRunningRef.current = true;
      setIsAutoProcessing(true);
      try {
        let activeOrder = currentOrder;
        for (let i = 0; i < 8; i++) {
          const step = WorkOrderAutoStepResolver.nextBackgroundStep(
            activeOrder,
            automationPolicy
          );
          if (!step) break;

          const beforeKey = `${activeOrder.estado}|${activeOrder.idInspeccion}`;
          await executeAutoStepUseCase.execute(
            step,
            activeOrder,
            currentUserId
          );

          const [newDet, newTrk] = await Promise.all([
            detalleUseCase.execute(activeOrder.codigoOrden),
            trackingUseCase.execute(activeOrder.codigoOrden)
          ]);

          if (!newDet) break;
          setOrden(newDet);
          setTracking(Array.isArray(newTrk) ? (newTrk[0] ?? null) : newTrk);
          activeOrder = newDet;

          const afterKey = `${activeOrder.estado}|${activeOrder.idInspeccion}`;
          if (beforeKey === afterKey) break;
        }
      } catch (err: any) {
        console.error('Error durante la automatización de la orden:', err);
      } finally {
        autoRunningRef.current = false;
        setIsAutoProcessing(false);
      }
    },
    [
      automationPolicy,
      executeAutoStepUseCase,
      currentUserId,
      detalleUseCase,
      trackingUseCase
    ]
  );

  // ── Load orden (detail + tracking en paralelo) ──────────────────────────────
  useEffect(() => {
    if (!currentCode) return;
    let isMounted = true;
    const isReload = orden !== null;
    const load = async () => {
      if (!isReload) {
        setIsLoading(true);
      }
      setError(null);
      try {
        const [det, trk] = await Promise.all([
          detalleUseCase.execute(currentCode),
          trackingUseCase.execute(currentCode)
        ]);
        if (isMounted) {
          setOrden(det);
          setTracking(Array.isArray(trk) ? (trk[0] ?? null) : trk);
          if (!isReload) {
            setExecutionSubStep(0);
            MessageToastCustom(
              'success',
              'Búsqueda Exitosa',
              'Orden de trabajo encontrada.'
            );
          }
          if (
            det &&
            !autoRunningRef.current &&
            WorkOrderAutoStepResolver.nextBackgroundStep(det, automationPolicy)
          ) {
            void runAutoSteps(det);
          }
        }
      } catch (e: any) {
        if (isMounted) {
          setError(e.message || 'Error al cargar la orden de trabajo.');
          MessageToastCustom(
            'error',
            'Error de Búsqueda',
            e.message || 'No se pudo cargar la orden de trabajo.'
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [
    currentCode,
    detalleUseCase,
    trackingUseCase,
    reloadTrigger,
    automationPolicy,
    runAutoSteps
  ]);

  const fetchWorkOrderDetails = async () => {
    if (!currentCode) return;
    const det = await detalleUseCase.execute(currentCode);
    setOrden(det);
  };

  const fetchTrackingData = async () => {
    if (!currentCode) return;
    const trk = await trackingUseCase.execute(currentCode);
    setTracking(Array.isArray(trk) ? (trk[0] ?? null) : trk);
  };

  const handleReceive = async () => {
    if (!orden) return;
    setIsReceiving(true);
    try {
      await receiveUseCase.execute(
        new ProcessWorkOrderRequest(
          orden.idOrdenTrabajo,
          'PENDIENTE',
          currentUserId,
          'OT recepcionada'
        )
      );
      MessageToastCustom(
        'success',
        'OT Recepcionada',
        'La orden pasó a estado PENDIENTE.'
      );
      reload();
    } catch (e: any) {
      MessageToastCustom(
        'error',
        'Error',
        e.message || 'No se pudo recepcionar la OT.'
      );
    } finally {
      setIsReceiving(false);
    }
  };

  const handleAssignWorker = async (workerId: string, comment: string) => {
    if (!orden) return;
    setIsModalLoading(true);
    try {
      await assignWorkerUseCase.execute({
        workOrderId: orden.idOrdenTrabajo,
        workerId,
        assignedByUserId: currentUserId,
        comment
      });
      MessageToastCustom(
        'success',
        'Técnico Asignado',
        'La OT fue asignada al técnico.'
      );
      setAssignWorkerOpen(false);
      reload();
    } catch (e: any) {
      MessageToastCustom(
        'error',
        'Error',
        e.message || 'No se pudo asignar el técnico.'
      );
    } finally {
      setIsModalLoading(false);
    }
  };

  const handleStartPrep = async () => {
    if (!orden) return;
    setIsStartingPrep(true);
    try {
      await startPrepUseCase.execute(
        new ProcessWorkOrderRequest(
          orden.idOrdenTrabajo,
          'PREPARACION',
          currentUserId,
          'Inicio de preparación'
        )
      );
      MessageToastCustom(
        'success',
        'Preparación Iniciada',
        'La OT pasó a estado PREPARACION.'
      );
      reload();
    } catch (e: any) {
      MessageToastCustom(
        'error',
        'Error',
        e.message || 'No se pudo iniciar la preparación.'
      );
    } finally {
      setIsStartingPrep(false);
    }
  };

  const handleRestartPrep = async () => {
    if (!orden) return;
    setIsRestartingPrep(true);
    try {
      await startPrepUseCase.execute(
        new ProcessWorkOrderRequest(
          orden.idOrdenTrabajo,
          'PREPARACION',
          currentUserId,
          'Reinicio de preparación tras revisión rechazada'
        )
      );
      MessageToastCustom(
        'success',
        'Preparación Reiniciada',
        'La OT volvio al estado PREPARACION.'
      );
      reload();
    } catch (e: any) {
      MessageToastCustom(
        'error',
        'Error',
        e.message || 'No se pudo reiniciar la preparación.'
      );
    } finally {
      setIsRestartingPrep(false);
    }
  };

  const handleCreateChecklist = async (
    passed: boolean,
    observations: string
  ) => {
    if (!orden) return;
    setIsModalLoading(true);
    try {
      await checklistUseCase.execute({
        workOrderId: orden.idOrdenTrabajo,
        createdByUserId: currentUserId,
        passed,
        observations
      });
      MessageToastCustom(
        'success',
        'Checklist Registrado',
        passed ? 'Preparación aprobada.' : 'Preparación rechazada.'
      );
      setChecklistOpen(false);
      reload();
    } catch (e: any) {
      MessageToastCustom(
        'error',
        'Error',
        e.message || 'No se pudo registrar el checklist.'
      );
    } finally {
      setIsModalLoading(false);
    }
  };

  const handleResolveChecklist = async (approved: boolean) => {
    if (!orden) return;
    setIsResolvingChecklist(true);
    const newStatus = approved ? 'EN_PROCESO' : 'REVISION_RECHAZADA';
    try {
      await resolveChecklistUseCase.execute(
        new ProcessWorkOrderRequest(
          orden.idOrdenTrabajo,
          newStatus,
          currentUserId,
          approved
            ? 'Inspección de preparación aprobada — iniciando ejecución'
            : 'Inspección de preparación rechazada'
        )
      );
      MessageToastCustom(
        'success',
        approved ? 'Checklist Aprobado' : 'Checklist Rechazado',
        approved
          ? 'La OT pasó a EN PROCESO.'
          : 'El técnico debe corregir y reiniciar.'
      );
      reload();
    } catch (e: any) {
      MessageToastCustom(
        'error',
        'Error',
        e.message || 'No se pudo resolver el checklist.'
      );
    } finally {
      setIsResolvingChecklist(false);
    }
  };

  const executeFinishExec = async () => {
    if (!orden) return;
    setIsFinishingExec(true);
    const nextStatus =
      orden.estado === 'EN_PROCESO_INSPECCION'
        ? 'INSPECCION_EJECUTADA'
        : orden.estado === 'EN_PROCESO_INSTALACION'
          ? 'INSTALACION_EJECUTADA'
          : 'EJECUTADA';
    try {
      await finishExecUseCase.execute(
        new ProcessWorkOrderRequest(
          orden.idOrdenTrabajo,
          nextStatus,
          currentUserId,
          'Trabajo técnico finalizado en campo'
        )
      );
      MessageToastCustom(
        'success',
        'Ejecución Finalizada',
        'La OT pasó al siguiente estado de ejecución. Procede al control de calidad.'
      );
      reload();
    } catch (e: any) {
      MessageToastCustom(
        'error',
        'Error',
        e.message || 'No se pudo finalizar la ejecución.'
      );
    } finally {
      setIsFinishingExec(false);
    }
  };

  const handleFinishExec = async () => {
    if (!orden) return;
    if (requiereInformeSolicitud) {
      setSubmitReportOpen(true);
      return;
    }
    if (requiereInformeInstalacionSolicitud) {
      setSubmitInstallationReportOpen(true);
      return;
    }
    await executeFinishExec();
  };

  const handleInspectionReportSuccess = async () => {
    await fetchTrackingData();
    await fetchWorkOrderDetails();
    reload();
  };

  const handleInstallationReportSuccess = async () => {
    await fetchTrackingData();
    await fetchWorkOrderDetails();
    reload();
  };

  const handleSaveWorkersBatch = async (
    workers: {
      workerId: string;
      roleId?: number | null;
      isResponsible?: boolean;
    }[]
  ) => {
    if (!orden) return;
    setIsModalLoading(true);
    try {
      await addWorkersBatchUseCase.execute({
        workOrderId: orden.idOrdenTrabajo,
        assignedByUserId: currentUserId,
        workers
      });
      MessageToastCustom(
        'success',
        'Personal Agregado',
        `Se agregaron ${workers.length} trabajador(es) a la OT.`
      );
      reload();
    } catch (e: any) {
      MessageToastCustom(
        'error',
        'Error',
        e.message || 'No se pudo agregar al personal.'
      );
    } finally {
      setIsModalLoading(false);
    }
  };

  const handleRemoveWorker = async (workerId: string) => {
    if (!orden) return;
    setIsModalLoading(true);
    try {
      await removeWorkerUseCase.execute({
        workOrderId: orden.idOrdenTrabajo,
        workerId,
        removedByUserId: currentUserId
      });
      MessageToastCustom(
        'success',
        'Personal Removido',
        'El trabajador fue removido de la OT.'
      );
      reload();
    } catch (e: any) {
      MessageToastCustom(
        'error',
        'Error',
        e.message || 'No se pudo remover al trabajador.'
      );
    } finally {
      setIsModalLoading(false);
    }
  };

  const handleSaveMaterialsBatch = async (
    materials: {
      materialId: number;
      quantity: number;
      unitCost: number;
      codigoMaterial?: string;
      nombreMaterial?: string;
    }[]
  ) => {
    if (!orden) return;
    setIsModalLoading(true);
    try {
      await materialsBatchUseCase.execute({
        workOrderId: orden.idOrdenTrabajo,
        createdByUserId: currentUserId,
        materials
      });
      MessageToastCustom(
        'success',
        'Materiales Registrados',
        `Se agregaron ${materials.length} material(es) a la OT.`
      );
      reload();
    } catch (e: any) {
      MessageToastCustom(
        'error',
        'Error',
        e.message || 'No se pudo registrar los materiales.'
      );
    } finally {
      setIsModalLoading(false);
    }
  };

  const handleSaveCostsBatch = async (
    costs: { concept: string; quantity: number; unitCost: number }[]
  ) => {
    if (!orden) return;
    setIsModalLoading(true);
    try {
      await costsBatchUseCase.execute({
        workOrderId: orden.idOrdenTrabajo,
        createdByUserId: currentUserId,
        costs
      });
      MessageToastCustom(
        'success',
        'Costos Registrados',
        `Se agregaron ${costs.length} costo(s) adicional(es).`
      );
      reload();
    } catch (e: any) {
      MessageToastCustom(
        'error',
        'Error',
        e.message || 'No se pudo registrar los costos.'
      );
    } finally {
      setIsModalLoading(false);
    }
  };

  const handleRemoveMaterial = async (_idDetalle: string | number) => {
    MessageToastCustom(
      'info',
      'En desarrollo',
      'La función para remover materiales está en desarrollo.'
    );
  };

  const handleRemoveCost = async (_idCosto: string | number) => {
    MessageToastCustom(
      'info',
      'En desarrollo',
      'La función para remover costos adicionales está en desarrollo.'
    );
  };

  const handleAddAttachment = async (
    files: File[],
    stage?: EvidenceStageCode
  ) => {
    if (!orden) return;
    setIsModalLoading(true);
    try {
      await attachmentUseCase.execute({
        workOrderId: orden.idOrdenTrabajo,
        files,
        createdByUserId: currentUserId,
        evidenceStageCode: stage ?? EVIDENCE_STAGES.IN_PROGRESS
      });
      MessageToastCustom(
        'success',
        'Evidencia Adjuntada',
        `${files.length} archivo(s) adjuntado(s) a la OT.`
      );
      reload();
    } catch (e: any) {
      MessageToastCustom(
        'error',
        'Error',
        e.message || 'No se pudo adjuntar la evidencia.'
      );
    } finally {
      setIsModalLoading(false);
    }
  };

  const handleQualityControl = async (approved: boolean, comments: string) => {
    if (!orden) return;
    setIsModalLoading(true);
    try {
      await qcUseCase.execute({
        workOrderId: orden.idOrdenTrabajo,
        createdByUserId: currentUserId,
        approved,
        comments
      });
      MessageToastCustom(
        'success',
        'QC Registrado',
        approved ? 'OT aprobada en calidad.' : 'OT rechazada — en revisión.'
      );
      setQualityControlOpen(false);
      reload();
    } catch (e: any) {
      MessageToastCustom(
        'error',
        'Error',
        e.message || 'No se pudo registrar el control de calidad.'
      );
    } finally {
      setIsModalLoading(false);
    }
  };

  /** Tras el paso previo: adjunta evidencias (si hay) y ejecuta el flujo completo de cierre. */
  const handlePreStepConfirmed = async (result: CompletionPreStepResult) => {
    if (!orden) return;
    setIsCompleting(true);
    try {
      // 1. Evidencias en data URLs (desde ResolveIncidentModal)
      if (result.evidenceDataUrls && result.evidenceDataUrls.length > 0) {
        try {
          const sent = await syncEvidenceToWorkOrder(attachmentUseCase, {
            workOrderId: orden.idOrdenTrabajo,
            userId: currentUserId,
            dataUrls: result.evidenceDataUrls,
            evidenceStageCode: EVIDENCE_STAGES.WORK_COMPLETED
          });
          MessageToastCustom(
            'success',
            'Evidencias Adjuntadas',
            `${sent} foto(s) de cierre añadidas a la OT.`
          );
        } catch (e: any) {
          MessageToastCustom(
            'warning',
            'Evidencias',
            e?.message || 'No se pudieron adjuntar las fotos a la OT.'
          );
        }
      }

      // 2. Evidencias en archivos File (desde CompletionDescriptionModal)
      if (result.evidenceFiles && result.evidenceFiles.length > 0) {
        try {
          await attachmentUseCase.execute({
            workOrderId: orden.idOrdenTrabajo,
            createdByUserId: currentUserId,
            files: result.evidenceFiles,
            evidenceStageCode: EVIDENCE_STAGES.WORK_COMPLETED
          });
          MessageToastCustom(
            'success',
            'Evidencias Adjuntadas',
            `${result.evidenceFiles.length} archivo(s) de cierre añadidos a la OT.`
          );
        } catch (e: any) {
          MessageToastCustom(
            'warning',
            'Evidencias',
            e?.message || 'No se pudieron adjuntar las evidencias a la OT.'
          );
        }
      }

      // 3. Ejecución del flujo de finalización (pasos previos automáticos + completeWorkOrder)
      await completeFlowUseCase.execute({
        order: orden,
        finalizationDescription: result.description,
        userId: currentUserId,
        policy: automationPolicy
      });

      MessageToastCustom(
        'success',
        'OT Completada',
        'La orden de trabajo fue finalizada y cerrada exitosamente.'
      );
      reload();
    } catch (e: any) {
      MessageToastCustom(
        'error',
        'Error al completar',
        e.message || 'No se pudo completar la orden.'
      );
    } finally {
      setIsCompleting(false);
    }
  };

  /** Punto de entrada del botón: aplica la estrategia según el origen de la OT. */
  const handleCompleteClick = () => {
    if (!orden) return;
    const step = resolveCompletionPreStep(orden);
    if (step.type === 'BLOCKED') {
      MessageToastCustom('warning', 'No se puede completar', step.reason);
      return;
    }
    setCompletionPreStep(step);
  };

  const handleRegisterSurvey = async (rating: number, comments: string) => {
    if (!orden) return;
    setIsModalLoading(true);
    try {
      await surveyUseCase.execute({
        workOrderId: orden.idOrdenTrabajo,
        rating,
        createdByUserId: currentUserId,
        comments
      });
      MessageToastCustom(
        'success',
        'Encuesta Registrada',
        `Calificación ${rating}/5 registrada.`
      );
      setRegisterSurveyOpen(false);
      reload();
    } catch (e: any) {
      MessageToastCustom(
        'error',
        'Error',
        e.message || 'No se pudo registrar la encuesta.'
      );
    } finally {
      setIsModalLoading(false);
    }
  };

  const renderStepper = (estado: string) => {
    const isTechnicianAssigned = !!orden?.inspectorUsername;
    let activeIndex = getActiveStepIndex(estado, executionSubStep, isTechnicianAssigned);
    if (activeIndex === 6 && orden?.idEncuesta) {
      activeIndex = 7;
    }
    return (
      <div
        className="wo-stepper"
        role="progressbar"
        aria-label="Progreso de la Orden de Trabajo"
      >
        {STEPS.map((step, idx) => {
          const StepIcon = step.icon;
          const isCompleted = idx < activeIndex;
          const isActive = idx === activeIndex;
          const isPending = idx > activeIndex;

          let statusClass = 'wo-step-item--pending';
          if (isCompleted) statusClass = 'wo-step-item--completed';
          if (isActive) statusClass = 'wo-step-item--active';

          return (
            <div key={idx} className={`wo-step-item ${statusClass}`}>
              <div className="wo-step-container">
                <div className="wo-step-circle">
                  <StepIcon size={18} />
                  {isCompleted && (
                    <div className="wo-step-badge wo-step-badge--completed">
                      <Check size={8} strokeWidth={3} />
                    </div>
                  )}
                  {isPending && (
                    <div className="wo-step-badge wo-step-badge--pending">
                      <X size={8} strokeWidth={3} />
                    </div>
                  )}
                </div>
                <span className="wo-step-label">{step.label}</span>
              </div>
              {idx < STEPS.length - 1 && (
                <div
                  className={`wo-step-line ${idx < activeIndex ? 'wo-step-line--completed' : ''}`}
                />
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderStepContent = (estado: string) => {
    if (!orden) return null;

    const isTechnicianAssigned = !!orden.inspectorUsername;

    const stepIndex = getActiveStepIndex(estado, executionSubStep, isTechnicianAssigned);

    switch (stepIndex) {
      case 0:
        return (
          <>
            <div className="wo-process-phase-actions">
              <Tooltip
                content={
                  orden.estado === 'NOTIFICADA' ||
                    orden.estado === 'PENDIENTE_ASIGNACION'
                    ? 'De clic para recepcionar la orden de trabajo'
                    : 'La orden de trabajo ya no está en estado para recepcionar'
                }
                themeColor={
                  orden.estado === 'NOTIFICADA' ||
                    orden.estado === 'PENDIENTE_ASIGNACION'
                    ? 'info'
                    : 'error'
                }
              >
                <WorkOrderPhaseActionBtn
                  id="wo-btn-recepcionar"
                  color="#3b82f6"
                  bg="rgba(59,130,246,0.1)"
                  icon={<Inbox size={18} />}
                  label="Recepcionar Orden de Trabajo"
                  sublabel="Confirmar recepción operativa"
                  onClick={handleReceive}
                  loading={isReceiving}
                  disabled={
                    orden?.estado !== 'NOTIFICADA' &&
                    orden?.estado !== 'PENDIENTE_ASIGNACION'
                  }
                />
              </Tooltip>
            </div>
            <WorkOrderInfoCard orden={orden} />
          </>
        );

      case 1:
        return (
          <>
            <div
              className="wo-process-info-banner wo-process-info-banner--warn"
              style={{ cursor: 'pointer' }}
              onClick={() => setAssignWorkerOpen(true)}
            >
              <User size={16} />
              <div style={{ flex: 1 }}>
                <strong>Asignación Pendiente</strong>
                <span>
                  Haz clic aquí o en el botón superior para asignar al Técnico
                  Responsable de la orden de trabajo.
                </span>
              </div>
            </div>
            <WorkOrderInfoCard orden={orden} />
            <WorkOrderWorkersCard
              codigoOrden={orden.codigoOrden}
              personalAsignado={orden.personalAsignado ?? []}
              onSaveWorkersBatch={async (workers) => {
                if (workers.length > 0) {
                  await handleSaveWorkersBatch(workers);
                  const responsible =
                    workers.find((w) => w.isResponsible || w.roleId === 1) ||
                    workers[0];
                  await handleAssignWorker(
                    responsible.workerId,
                    'Asignación de personal y transición a estado ASIGNADA'
                  );
                }
              }}
              isLoading={isModalLoading}
            />
          </>
        );

      case 2:
        return (
          <>
            <div className="wo-process-phase-actions">
              {orden.estado === 'ASIGNADA' && (
                <WorkOrderPhaseActionBtn
                  id="wo-btn-start-prep"
                  color="#8b5cf6"
                  bg="rgba(139,92,246,0.1)"
                  icon={<Play size={18} />}
                  label="Iniciar Preparación de Campo"
                  sublabel="Checklist de alistamiento"
                  onClick={handleStartPrep}
                  loading={isStartingPrep}
                />
              )}
              {orden.estado === 'PREPARACION' && (
                <>
                  {!orden.idInspeccion && (
                    <WorkOrderPhaseActionBtn
                      id="wo-btn-checklist"
                      color="#8b5cf6"
                      bg="rgba(139,92,246,0.1)"
                      icon={<ClipboardCheck size={18} />}
                      label="Registrar Inspección de Preparación"
                      sublabel="Checklist de preparación"
                      onClick={() => setChecklistOpen(true)}
                    />
                  )}
                  {orden.idInspeccion && (
                    <>
                      <WorkOrderPhaseActionBtn
                        id="wo-btn-approve-checklist"
                        color="#10b981"
                        bg="rgba(16,185,129,0.1)"
                        icon={<ShieldCheck size={18} />}
                        label="Aprobar Inspección"
                        sublabel="Pasar a ejecución"
                        onClick={() => handleResolveChecklist(true)}
                        loading={isResolvingChecklist}
                      />
                      <WorkOrderPhaseActionBtn
                        id="wo-btn-reject-checklist"
                        color="#ef4444"
                        bg="rgba(239,68,68,0.08)"
                        icon={<AlertTriangle size={18} />}
                        label="Rechazar Inspección"
                        sublabel="Requiere correcciones"
                        onClick={() => handleResolveChecklist(false)}
                        loading={isResolvingChecklist}
                      />
                    </>
                  )}
                </>
              )}
              {orden.estado === 'REVISION_RECHAZADA' && (
                <>
                  <div className="wo-process-info-banner wo-process-info-banner--warn">
                    <AlertTriangle size={16} />
                    <div>
                      <strong>Preparación Rechazada</strong>
                      <span>
                        Corrige las deficiencias y vuelve a iniciar la
                        preparación de campo.
                      </span>
                    </div>
                  </div>
                  <WorkOrderPhaseActionBtn
                    id="wo-btn-restart-prep"
                    color="#f59e0b"
                    bg="rgba(245,158,11,0.1)"
                    icon={<Play size={18} />}
                    label="Reiniciar Preparación"
                    sublabel="Volver a preparación de campo"
                    onClick={handleRestartPrep}
                    loading={isRestartingPrep}
                  />
                </>
              )}
            </div>
            <WorkOrderInfoCard orden={orden} />
            <WorkOrderWorkersCard
              codigoOrden={orden.codigoOrden}
              personalAsignado={orden.personalAsignado ?? []}
              onSaveWorkersBatch={handleSaveWorkersBatch}
              onRemoveWorker={handleRemoveWorker}
              isLoading={isModalLoading}
            />
          </>
        );

      case 3:
        return (
          <>
            <div
              className="wo-process-substep-tabs"
              style={{ display: 'flex', gap: '0.5rem', marginBottom: '0rem' }}
            >
              <Button
                variant={executionSubStep === 0 ? 'primary' : 'outline'}
                onClick={() => setExecutionSubStep(0)}
                leftIcon={<Wrench size={16} />}
                style={{ flex: 1 }}
              >
                1. Personal y Materiales
              </Button>
              <Button
                variant={executionSubStep === 1 ? 'primary' : 'outline'}
                onClick={() => setExecutionSubStep(1)}
                leftIcon={<FileText size={16} />}
                style={{ flex: 1 }}
              >
                2. Evidencias de Campo
              </Button>
            </div>

            <div className="wo-process-phase-actions">
              {automationPolicy.isAuto('finishExecution') && (
                <WorkOrderPhaseActionBtn
                  id="wo-btn-complete-exec-3"
                  color="#10b981"
                  bg="rgba(16,185,129,0.12)"
                  icon={<Zap size={18} />}
                  label="Completar Orden"
                  sublabel="Finalizar Orden - Por favor suba todas las evidencias de la orden antes de finalizar, asegúrese de que todo este correcto y terminado correctamente el trabajo en campo."
                  onClick={handleCompleteClick}
                  loading={isCompleting}
                />
              )}
              {(requiereInformeSolicitud ||
                requiereInformeInstalacionSolicitud ||
                !automationPolicy.isAuto('finishExecution')) && (
                  <WorkOrderPhaseActionBtn
                    id="wo-btn-finish-exec-3"
                    color={
                      requiereInformeSolicitud ||
                        requiereInformeInstalacionSolicitud
                        ? '#a855f7'
                        : '#10b981'
                    }
                    bg={
                      requiereInformeSolicitud ||
                        requiereInformeInstalacionSolicitud
                        ? 'rgba(168,85,247,0.1)'
                        : 'rgba(16,185,129,0.12)'
                    }
                    icon={
                      requiereInformeSolicitud ||
                        requiereInformeInstalacionSolicitud ? (
                        <FileText size={18} />
                      ) : (
                        <Zap size={18} />
                      )
                    }
                    label={
                      requiereInformeSolicitud
                        ? 'Enviar Informe Técnico'
                        : requiereInformeInstalacionSolicitud
                          ? 'Enviar Informe Instalación'
                          : 'Finalizar Ejecución'
                    }
                    sublabel="Finalizar Ejecución - Por favor suba todas las evidencias de la orden antes de finalizar, asegúrese de que todo este correcto y terminado correctamente el trabajo en campo."
                    onClick={handleFinishExec}
                    loading={
                      !(
                        requiereInformeSolicitud ||
                        requiereInformeInstalacionSolicitud
                      ) && isFinishingExec
                    }
                  />
                )}
            </div>

            <WorkOrderInfoCard orden={orden} />
            <WorkOrderWorkersCard
              codigoOrden={orden.codigoOrden}
              personalAsignado={orden.personalAsignado ?? []}
              onSaveWorkersBatch={handleSaveWorkersBatch}
              onRemoveWorker={handleRemoveWorker}
              isLoading={isModalLoading}
            />
            <WorkOrderMaterialsCard
              materiales={orden.materiales ?? []}
              costosAdicionales={orden.costosAdicionales ?? []}
              onSaveMaterialsBatch={handleSaveMaterialsBatch}
              onRemoveMaterial={handleRemoveMaterial}
              onSaveCostsBatch={handleSaveCostsBatch}
              onRemoveCost={handleRemoveCost}
              isLoading={isModalLoading}
            />
            <div
              className="wo-substep-nav"
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '0.5rem',
                marginTop: '1rem'
              }}
            >
              <Button
                variant="primary"
                onClick={() => setExecutionSubStep(1)}
                rightIcon={<ChevronRight size={14} />}
              >
                Siguiente: Registrar Evidencias
              </Button>
            </div>
          </>
        );

      case 4:
        return (
          <>
            <div
              className="wo-process-substep-tabs"
              style={{ display: 'flex', gap: '0.5rem', marginBottom: '0rem' }}
            >
              <Button
                variant={executionSubStep === 0 ? 'primary' : 'outline'}
                onClick={() => setExecutionSubStep(0)}
                leftIcon={<Wrench size={16} />}
                style={{ flex: 1 }}
              >
                1. Personal y Materiales
              </Button>
              <Button
                variant={executionSubStep === 1 ? 'primary' : 'outline'}
                onClick={() => setExecutionSubStep(1)}
                leftIcon={<FileText size={16} />}
                style={{ flex: 1 }}
              >
                2. Evidencias de Campo
              </Button>
            </div>

            <div className="wo-process-phase-actions">
              {automationPolicy.isAuto('finishExecution') && (
                <WorkOrderPhaseActionBtn
                  id="wo-btn-complete-exec-4"
                  color="#10b981"
                  bg="rgba(16,185,129,0.12)"
                  icon={<Zap size={18} />}
                  label="Completar Orden"
                  sublabel="Finalizar Orden - Por favor suba todas las evidencias de la orden antes de finalizar, asegúrese de que todo este correcto y terminado correctamente el trabajo en campo."
                  onClick={handleCompleteClick}
                  loading={isCompleting}
                />
              )}
              {(requiereInformeSolicitud ||
                requiereInformeInstalacionSolicitud ||
                !automationPolicy.isAuto('finishExecution')) && (
                  <WorkOrderPhaseActionBtn
                    id="wo-btn-finish-exec-4"
                    color={
                      requiereInformeSolicitud ||
                        requiereInformeInstalacionSolicitud
                        ? '#a855f7'
                        : '#10b981'
                    }
                    bg={
                      requiereInformeSolicitud ||
                        requiereInformeInstalacionSolicitud
                        ? 'rgba(168,85,247,0.1)'
                        : 'rgba(16,185,129,0.12)'
                    }
                    icon={
                      requiereInformeSolicitud ||
                        requiereInformeInstalacionSolicitud ? (
                        <FileText size={18} />
                      ) : (
                        <Zap size={18} />
                      )
                    }
                    label={
                      requiereInformeSolicitud
                        ? 'Enviar Informe Técnico'
                        : requiereInformeInstalacionSolicitud
                          ? 'Enviar Informe Instalación'
                          : 'Finalizar Ejecución'
                    }
                    sublabel="Marcar trabajo técnico completado"
                    onClick={handleFinishExec}
                    loading={
                      !(
                        requiereInformeSolicitud ||
                        requiereInformeInstalacionSolicitud
                      ) && isFinishingExec
                    }
                  />
                )}
            </div>

            <WorkOrderInfoCard orden={orden} />
            <WorkOrderAttachmentsCard
              adjuntos={orden.adjuntos ?? []}
              onAddAttachment={handleAddAttachment}
              isLoading={isModalLoading}
            />
            <div
              className="wo-substep-nav"
              style={{
                display: 'flex',
                justifyContent: 'flex-start',
                gap: '0.5rem',
                marginTop: '1rem'
              }}
            >
              <Button
                variant="outline"
                onClick={() => setExecutionSubStep(0)}
                leftIcon={<ChevronLeft size={14} />}
              >
                Anterior: Personal y Materiales
              </Button>
            </div>
          </>
        );

      case 5:
        return (
          <>
            <div className="wo-process-phase-actions">
              {!orden.idControl &&
                !automationPolicy.isAuto('qualityControl') && (
                  <WorkOrderPhaseActionBtn
                    id="wo-btn-quality"
                    color="#ec4899"
                    bg="rgba(236,72,153,0.1)"
                    icon={<ShieldCheck size={18} />}
                    label="Emitir Control de Calidad"
                    sublabel="Dictamen técnico"
                    onClick={() => setQualityControlOpen(true)}
                  />
                )}
              <WorkOrderPhaseActionBtn
                id="wo-btn-complete"
                color="#10b981"
                bg="rgba(16,185,129,0.1)"
                icon={<Zap size={18} />}
                label="Completar Orden de Trabajo"
                sublabel="Cierre administrativo"
                onClick={handleCompleteClick}
                loading={isCompleting}
              />
            </div>
            <WorkOrderInfoCard orden={orden} />
            <WorkOrderWorkersCard
              codigoOrden={orden.codigoOrden}
              personalAsignado={orden.personalAsignado ?? []}
            />
            <WorkOrderMaterialsCard
              materiales={orden.materiales ?? []}
              costosAdicionales={orden.costosAdicionales ?? []}
            />
            <WorkOrderAttachmentsCard adjuntos={orden.adjuntos ?? []} />
            <WorkOrderQualityCard orden={orden} />
          </>
        );

      case 6:
        return (
          <>
            <div className="wo-process-phase-actions">
              {!orden.idControl && (
                <WorkOrderPhaseActionBtn
                  id="wo-btn-quality"
                  color="#ec4899"
                  bg="rgba(236,72,153,0.1)"
                  icon={<ShieldCheck size={18} />}
                  label="Emitir Control de Calidad"
                  sublabel="Dictamen técnico"
                  onClick={() => setQualityControlOpen(true)}
                />
              )}
              {!orden.idEncuesta && (
                <WorkOrderPhaseActionBtn
                  id="wo-btn-survey"
                  color="#f59e0b"
                  bg="rgba(245,158,11,0.1)"
                  icon={<Star size={18} />}
                  label="Registrar Encuesta de Satisfacción"
                  sublabel="Cierre con el cliente"
                  onClick={() => setRegisterSurveyOpen(true)}
                />
              )}
              {orden.idEncuesta && (
                <div className="wo-process-info-banner wo-process-info-banner--success">
                  <Zap size={16} />
                  <div>
                    <strong>Proceso Completado ✓</strong>
                    <span>
                      Encuesta de satisfacción registrada. La OT está cerrada.
                    </span>
                  </div>
                </div>
              )}
            </div>
            <WorkOrderInfoCard orden={orden} />
            <WorkOrderWorkersCard
              codigoOrden={orden.codigoOrden}
              personalAsignado={orden.personalAsignado ?? []}
            />
            <WorkOrderMaterialsCard
              materiales={orden.materiales ?? []}
              costosAdicionales={orden.costosAdicionales ?? []}
            />
            <WorkOrderAttachmentsCard adjuntos={orden.adjuntos ?? []} />
            <WorkOrderQualityCard orden={orden} />
            <WorkOrderSatisfactionCard orden={orden} />
          </>
        );

      default:
        return null;
    }
  };

  const updatedStr = orden?.updatedAt
    ? new Date(orden.updatedAt).toLocaleDateString('es-EC', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
    : '—';

  const content = (
    <>
      {!currentCode && !isLoading && !isEmbedded && (
        <div className="wo-process-empty">
          <EmptyState
            icon={
              <div className="wo-process-empty__icon">
                <Search size={48} opacity={0.3} />
              </div>
            }
            message="No se ha especificado una Orden de Trabajo"
            description="Por favor, usa la vista de 'Buscar OT' o 'Ver todas las OTs' para procesar una orden."
          />
        </div>
      )}
      {error && (
        <div className="wo-process-error">
          <AlertTriangle size={40} />
          <h3>No se pudo cargar la OT</h3>
          <p>{error}</p>
          <Button variant="primary" onClick={reload}>
            Reintentar
          </Button>
        </div>
      )}
      {isLoading && (
        <div className="loading">
          <CircularProgress label="Cargando orden de trabajo..." />
        </div>
      )}
      {!isLoading && isAutoProcessing && <AutoProcessingView />}
      {!isLoading && !isAutoProcessing && !error && orden && (
        <div className="wo-process-container">
          <div className="wo-process-main-col">
            {renderStepper(orden.estado ?? '')}
            <WorkOrderHeroCard orden={orden} updatedStr={updatedStr} />
            {currentStepGuide && (
              <div
                className={`wo-process-step-guide ${orden.estado === 'PENDIENTE' ? 'wo-process-step-guide--clickable' : ''}`}
                role="status"
                aria-live="polite"
                onClick={
                  orden.estado === 'PENDIENTE'
                    ? () => setAssignWorkerOpen(true)
                    : undefined
                }
                title={
                  orden.estado === 'PENDIENTE'
                    ? 'Haz clic para asignar el técnico responsable'
                    : undefined
                }
              >
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.15rem'
                  }}
                >
                  <span className="wo-process-step-guide__phase">
                    {currentStepGuide.phase}
                  </span>
                  <strong className="wo-process-step-guide__title">
                    {currentStepGuide.title}
                  </strong>
                  <span className="wo-process-step-guide__action">
                    {currentStepGuide.action}
                  </span>
                </div>
                {orden.estado === 'PENDIENTE' ||
                  (orden.inspectorUsername === null && (
                    <Button
                      size="xs"
                      variant="primary"
                      style={{
                        background: '#6366f1',
                        borderColor: '#6366f1',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        flexShrink: 0
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setAssignWorkerOpen(true);
                      }}
                    >
                      <UserCheck size={14} />
                      Asignar Técnico
                    </Button>
                  ))}
              </div>
            )}
            {renderStepContent(orden.estado ?? '')}
          </div>
          <div className="wo-process-sidebar-col">
            <WorkOrderMetricsCard orden={orden} />
            <WorkOrderTimelineCard
              historial={tracking?.historial ?? null}
              title="Historial de Estados"
            />
          </div>
        </div>
      )}

      {assignWorkerOpen && orden && (
        <AssignToWorkerModal
          isOpen={assignWorkerOpen}
          onClose={() => setAssignWorkerOpen(false)}
          workOrderId={orden.idOrdenTrabajo}
          workOrder={orden}
          onSubmit={handleAssignWorker}
          isLoading={isModalLoading}
        />
      )}

      {checklistOpen && orden && (
        <CreateChecklistModal
          isOpen={checklistOpen}
          onClose={() => setChecklistOpen(false)}
          workOrderId={orden.idOrdenTrabajo}
          onSubmit={handleCreateChecklist}
          isLoading={isModalLoading}
        />
      )}
      {qualityControlOpen && orden && (
        <CreateQualityControlModal
          isOpen={qualityControlOpen}
          onClose={() => setQualityControlOpen(false)}
          workOrderId={orden.idOrdenTrabajo}
          onSubmit={handleQualityControl}
          isLoading={isModalLoading}
        />
      )}
      {registerSurveyOpen && orden && (
        <RegisterSurveyModal
          isOpen={registerSurveyOpen}
          onClose={() => setRegisterSurveyOpen(false)}
          workOrderId={orden.idOrdenTrabajo}
          onSubmit={handleRegisterSurvey}
          isLoading={isModalLoading}
        />
      )}
      {submitReportOpen && orden && (
        <SubmitInspectionReportModal
          isOpen={submitReportOpen}
          onClose={() => setSubmitReportOpen(false)}
          solicitudId={solicitudOrigenId ?? ''}
          solicitudNumero={orden.codigoOrden}
          codigoOrden={orden.codigoOrden}
          workOrderId={orden.idOrdenTrabajo}
          technicianId={currentUserId}
          allowInconsistentSuccess
          onSuccess={() => {
            setSubmitReportOpen(false);
            void handleInspectionReportSuccess();
          }}
        />
      )}
      {submitInstallationReportOpen && orden && (
        <SubmitInstallationReportModal
          isOpen={submitInstallationReportOpen}
          onClose={() => setSubmitInstallationReportOpen(false)}
          orderCode={orden.codigoOrden}
          workOrderId={orden.idOrdenTrabajo}
          solicitudId={solicitudOrigenId}
          isLoading={isModalLoading}
          onSubmit={async (cmd: SubmitInstallationReportCommand) => {
            setIsModalLoading(true);
            try {
              await submitInstallationReportUseCase.execute(cmd);
              setSubmitInstallationReportOpen(false);
              void handleInstallationReportSuccess();
            } catch (err: unknown) {
              const message =
                err instanceof Error && err.message.trim()
                  ? err.message
                  : 'No se pudo enviar el informe de instalación.';
              MessageToastCustom('error', 'Error', message);
              throw err;
            } finally {
              setIsModalLoading(false);
            }
          }}
        />
      )}
      <CompletionPreStepHost
        step={completionPreStep}
        onCancel={() => setCompletionPreStep({ type: 'NONE' })}
        onConfirmed={async (result) => {
          setCompletionPreStep({ type: 'NONE' });
          await handlePreStepConfirmed(result);
        }}
      />
    </>
  );

  if (isEmbedded) {
    return (
      <>
        {content}
        <DocumentPreviewModal
          isOpen={isDocPreviewOpen}
          onClose={handleCloseDocPreview}
          documentUrl={docPreviewUrl}
          isLoading={isGeneratingDocPdf}
          title="Vista Previa - Orden de Trabajo"
          fileName={pdfFileName}
        />
      </>
    );
  }

  return (
    <>
      <PageLayout
        header={
          <div className="wo-process-header">
            <div className="wo-process-header__info">
              <h2 className="wo-process-header__title">
                Proceso de Órdenes de Trabajo
              </h2>
              <p className="wo-process-header__subtitle">
                {currentCode
                  ? `Procesando OT: ${currentCode}`
                  : 'Avanza cada fase del flujo de la orden de trabajo'}
              </p>
            </div>

            {currentCode && (
              <div className="wo-process-header__actions">
                <Button
                  variant="dashed"
                  size="sm"
                  leftIcon={<Printer size={16} />}
                  onClick={handlePrintWorkOrderPdf}
                >
                  Imprimir Orden de Trabajo
                </Button>
              </div>
            )}
          </div>
        }
      >
        {content}
      </PageLayout>

      {/* ── Document Preview Modal ── */}
      <DocumentPreviewModal
        isOpen={isDocPreviewOpen}
        onClose={handleCloseDocPreview}
        documentUrl={docPreviewUrl}
        isLoading={isGeneratingDocPdf}
        title="Vista Previa - Orden de Trabajo"
        fileName={pdfFileName}
      />
    </>
  );
};
