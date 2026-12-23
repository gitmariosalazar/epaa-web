/**
 * useSolicitudDetailViewModel — Enterprise Portal
 *
 * SRP: Gestiona carga inicial, refresco sin parpadeo, estado derivado de dominio
 *      y acciones de flujo (pagos, documentos, inicio de inspección e instalación).
 * DIP: Recibe sus casos de uso vía SolicitudDetailUseCases (inyectable en pruebas).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/shared/presentation/context/AuthContext';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import type {
  DocumentoAdjuntoResponse,
  RequestDetailByClientResponse,
  SolicitudOrdenTrabajoResponse,
  TrackingSolicitudResponse
} from '../../domain/models/Solicitud';
import {
  canEmitInspectionVerdict,
  canReemitInstallationOrder,
  createPaymentReceiptDocument,
  findInspectionWorkOrder,
  findInstallationWorkOrder,
  getRejectedDocuments,
  hasSignedInspectionReport,
  isInspectionReportInReviewPhase,
  isInspectionWorkOrderCompleted,
  isInstallationInProgress
} from '../../domain/policies/SolicitudDetailPolicy';
import {
  defaultSolicitudDetailUseCases,
  type SolicitudDetailUseCases
} from '../di/solicitudDetailDependencies';

interface DetailLoadState {
  loadedId: string | null;
  solicitud: RequestDetailByClientResponse | null;
  matchedTracking: TrackingSolicitudResponse | null;
  workOrders: SolicitudOrdenTrabajoResponse[];
  error: string | null;
}

const INITIAL_DETAIL_STATE: DetailLoadState = {
  loadedId: null,
  solicitud: null,
  matchedTracking: null,
  workOrders: [],
  error: null
};

export interface SolicitudDetailViewModel {
  solicitud: RequestDetailByClientResponse | null;
  matchedTracking: TrackingSolicitudResponse | null;
  workOrders: SolicitudOrdenTrabajoResponse[];
  rejectedDocuments: DocumentoAdjuntoResponse[];
  paymentDocument: DocumentoAdjuntoResponse | null;
  inspectionWorkOrder: SolicitudOrdenTrabajoResponse | undefined;
  installationWorkOrder: SolicitudOrdenTrabajoResponse | undefined;
  isInspectionCompleted: boolean;
  isInstallationInProgress: boolean;
  canReemitInstallationOrder: boolean;
  isReportInReviewPhase: boolean;
  hasSignedReport: boolean;
  canEmitReportVerdict: boolean;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  uploadingDocId: string | null;
  isSubmittingCorrections: boolean;
  isConfirmingPayment: boolean;
  isRejectingPayment: boolean;
  isStartingInspection: boolean;
  isStartingInstallation: boolean;
  paymentMethod: string;
  setPaymentMethod: (value: string) => void;
  paymentReference: string;
  setPaymentReference: (value: string) => void;
  refresh: () => Promise<void>;
  handleConfirmPayment: (localFile?: File) => Promise<boolean>;
  handleRejectPayment: (reason: string) => Promise<boolean>;
  handleDocFileReplace: (
    docId: string,
    file: File,
    documentTypeId: number
  ) => Promise<boolean>;
  handleBulkCorrectionsSubmit: (
    files: File[],
    documentIds: string[]
  ) => Promise<boolean>;
  handleStartInspection: () => Promise<boolean>;
  handleStartInstallation: () => Promise<boolean>;
}

const getErrorMessage = (err: unknown, fallback: string): string =>
  err instanceof Error && err.message ? err.message : fallback;

export const useSolicitudDetailViewModel = (
  id: string,
  useCases: SolicitudDetailUseCases = defaultSolicitudDetailUseCases
): SolicitudDetailViewModel => {
  const { user } = useAuth();
  const userId = user?.userId;

  const [detailState, setDetailState] =
    useState<DetailLoadState>(INITIAL_DETAIL_STATE);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const [uploadingDocId, setUploadingDocId] = useState<string | null>(null);
  const [isSubmittingCorrections, setIsSubmittingCorrections] =
    useState<boolean>(false);
  const [isConfirmingPayment, setIsConfirmingPayment] =
    useState<boolean>(false);
  const [isRejectingPayment, setIsRejectingPayment] = useState<boolean>(false);
  const [isStartingInspection, setIsStartingInspection] =
    useState<boolean>(false);
  const [isStartingInstallation, setIsStartingInstallation] =
    useState<boolean>(false);

  const [paymentMethod, setPaymentMethod] = useState<string>('TRANSFERENCIA');
  const [paymentReference, setPaymentReference] = useState<string>('');

  const isMountedRef = useRef<boolean>(true);
  const requestVersionRef = useRef<number>(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Carga inicial reactiva al cambio de `id` (sin setState síncrono en el effect)
  useEffect(() => {
    if (!id) return;

    const currentVersion = ++requestVersionRef.current;

    const loadInitial = async () => {
      try {
        const aggregate = await useCases.getDetailAggregate.execute(id);

        if (
          !isMountedRef.current ||
          requestVersionRef.current !== currentVersion
        ) {
          return;
        }

        setDetailState({
          loadedId: id,
          solicitud: aggregate.solicitud,
          matchedTracking: aggregate.tracking,
          workOrders: aggregate.workOrders,
          error: null
        });
      } catch (err: unknown) {
        if (
          !isMountedRef.current ||
          requestVersionRef.current !== currentVersion
        ) {
          return;
        }

        setDetailState({
          loadedId: id,
          solicitud: null,
          matchedTracking: null,
          workOrders: [],
          error: getErrorMessage(err, 'Error al cargar el expediente.')
        });
      }
    };

    void loadInitial();
  }, [id, useCases]);

  const isCurrentIdLoaded = Boolean(id) && detailState.loadedId === id;
  const isLoading = Boolean(id) && !isCurrentIdLoaded;
  const solicitud = isCurrentIdLoaded ? detailState.solicitud : null;
  const matchedTracking = isCurrentIdLoaded
    ? detailState.matchedTracking
    : null;
  const workOrders = useMemo(
    () => (isCurrentIdLoaded ? detailState.workOrders : []),
    [isCurrentIdLoaded, detailState.workOrders]
  );
  const error = isCurrentIdLoaded ? detailState.error : null;

  const facturaId = solicitud?.facturaId ?? null;
  const urlComprobante = solicitud?.urlComprobante ?? null;
  const solicitudId = solicitud?.solicitudId ?? null;
  const solicitudNumero = solicitud?.solicitudNumero ?? null;
  const documentos = solicitud?.documentos;

  const refresh = useCallback(async (): Promise<void> => {
    if (!id) return;

    const currentVersion = ++requestVersionRef.current;
    setIsRefreshing(true);

    try {
      const aggregate = await useCases.getDetailAggregate.execute(id);

      if (
        !isMountedRef.current ||
        requestVersionRef.current !== currentVersion
      ) {
        return;
      }

      setDetailState({
        loadedId: id,
        solicitud: aggregate.solicitud,
        matchedTracking: aggregate.tracking,
        workOrders: aggregate.workOrders,
        error: null
      });
    } catch (err: unknown) {
      if (
        !isMountedRef.current ||
        requestVersionRef.current !== currentVersion
      ) {
        return;
      }

      MessageToastCustom(
        'error',
        'Error al Actualizar',
        getErrorMessage(err, 'Error al actualizar los detalles del expediente.')
      );
    } finally {
      if (
        isMountedRef.current &&
        requestVersionRef.current === currentVersion
      ) {
        setIsRefreshing(false);
      }
    }
  }, [id, useCases]);

  // ── Fase 5: Confirmar pago ────────────────────────────────────────────────
  const handleConfirmPayment = useCallback(
    async (localFile?: File): Promise<boolean> => {
      if (!facturaId) {
        MessageToastCustom('error', 'Error', 'ID de factura no encontrado.');
        return false;
      }
      if (!paymentReference.trim()) {
        MessageToastCustom(
          'error',
          'Requerido',
          'Ingrese la referencia de pago.'
        );
        return false;
      }
      if (!userId) {
        MessageToastCustom('error', 'Sesión', 'Inicie sesión nuevamente.');
        return false;
      }

      setIsConfirmingPayment(true);
      try {
        await useCases.confirmPaymentWithOptionalReceipt.execute({
          invoiceId: facturaId,
          paymentMethod,
          paymentReference: paymentReference.trim(),
          proofOfPaymentUrl: urlComprobante || undefined,
          collectorId: userId,
          localFile
        });
        MessageToastCustom(
          'success',
          'Pago Confirmado',
          'El pago fue registrado exitosamente.'
        );
        setPaymentReference('');
        await refresh();
        return true;
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          'Error',
          getErrorMessage(err, 'Error al confirmar el pago.')
        );
        return false;
      } finally {
        if (isMountedRef.current) {
          setIsConfirmingPayment(false);
        }
      }
    },
    [
      facturaId,
      paymentMethod,
      paymentReference,
      urlComprobante,
      userId,
      useCases,
      refresh
    ]
  );

  // ── Fase 5: Rechazar comprobante ──────────────────────────────────────────
  const handleRejectPayment = useCallback(
    async (reason: string): Promise<boolean> => {
      if (!facturaId) {
        MessageToastCustom('error', 'Error', 'ID de factura no encontrado.');
        return false;
      }
      if (!userId) {
        MessageToastCustom('error', 'Sesión', 'Inicie sesión nuevamente.');
        return false;
      }

      setIsRejectingPayment(true);
      try {
        await useCases.rejectPayment.execute({
          invoiceId: facturaId,
          adminId: userId,
          reason: reason.trim()
        });
        MessageToastCustom(
          'success',
          'Comprobante Rechazado',
          'El trámite regresó a Recolección de Pago.'
        );
        await refresh();
        return true;
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          'Error',
          getErrorMessage(err, 'Error al rechazar el pago.')
        );
        return false;
      } finally {
        if (isMountedRef.current) {
          setIsRejectingPayment(false);
        }
      }
    },
    [facturaId, userId, useCases, refresh]
  );

  // ── Reemplazo de documento individual ─────────────────────────────────────
  const handleDocFileReplace = useCallback(
    async (
      docId: string,
      file: File,
      documentTypeId: number
    ): Promise<boolean> => {
      if (!solicitudId || !userId) return false;

      setUploadingDocId(docId);
      try {
        const success = await useCases.updateDocument.execute(
          docId,
          file,
          userId,
          solicitudId,
          documentTypeId
        );
        if (success) {
          MessageToastCustom(
            'success',
            'Documento Actualizado',
            'El documento se subió correctamente.'
          );
          await refresh();
          return true;
        }
        throw new Error('Error al actualizar el documento.');
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          'Error',
          getErrorMessage(err, 'Error al actualizar el documento.')
        );
        return false;
      } finally {
        if (isMountedRef.current) {
          setUploadingDocId(null);
        }
      }
    },
    [solicitudId, userId, useCases, refresh]
  );

  // ── Correcciones en lote ──────────────────────────────────────────────────
  const handleBulkCorrectionsSubmit = useCallback(
    async (files: File[], documentIds: string[]): Promise<boolean> => {
      if (!solicitudId || !documentos || !userId) return false;

      setIsSubmittingCorrections(true);
      try {
        const allSuccess = await useCases.bulkUpdateDocuments.execute({
          solicitudId,
          userId,
          files,
          documentIds,
          existingDocuments: documentos
        });

        if (allSuccess) {
          MessageToastCustom(
            'success',
            'Correcciones Subidas',
            'Los documentos fueron subidos y enviados a revisión correctamente.'
          );
          await refresh();
          return true;
        }
        throw new Error('Error al subir las correcciones en lote.');
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          'Error',
          getErrorMessage(err, 'Error al subir las correcciones en lote.')
        );
        return false;
      } finally {
        if (isMountedRef.current) {
          setIsSubmittingCorrections(false);
        }
      }
    },
    [solicitudId, documentos, userId, useCases, refresh]
  );

  // ── Fase 7: Iniciar inspección ────────────────────────────────────────────
  const handleStartInspection = useCallback(async (): Promise<boolean> => {
    const otInspeccion = workOrders.find((wo) => wo.tipoOrden === 'INSPECCION');
    const workOrderId = otInspeccion?.workOrderId ?? '';
    if (!workOrderId) {
      MessageToastCustom(
        'error',
        'Error',
        'No se encontró el ID de la OT de inspección. Recarga la página.'
      );
      return false;
    }
    if (!userId) {
      MessageToastCustom('error', 'Sesión', 'Inicie sesión nuevamente.');
      return false;
    }

    setIsStartingInspection(true);
    try {
      await useCases.startInspection.execute({
        workOrderId,
        technicianId: userId
      });
      MessageToastCustom(
        'success',
        'Inspección Iniciada',
        'El estado cambió a INSPECCION_EN_PROCESO.'
      );
      await refresh();
      return true;
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        'Error',
        getErrorMessage(err, 'No se pudo iniciar la inspección.')
      );
      return false;
    } finally {
      if (isMountedRef.current) {
        setIsStartingInspection(false);
      }
    }
  }, [workOrders, userId, useCases, refresh]);

  // ── Fase 13: Iniciar instalación ──────────────────────────────────────────
  const handleStartInstallation = useCallback(async (): Promise<boolean> => {
    const otInstalacion = findInstallationWorkOrder(workOrders);
    const workOrderId = otInstalacion?.workOrderId ?? '';
    if (!workOrderId) {
      MessageToastCustom(
        'error',
        'Error',
        'No se encontró el ID de la OT de instalación. Recarga la página.'
      );
      return false;
    }
    if (!userId) {
      MessageToastCustom('error', 'Sesión', 'Inicie sesión nuevamente.');
      return false;
    }

    setIsStartingInstallation(true);
    try {
      await useCases.startInstallation.execute({
        workOrderId,
        technicianId: userId
      });
      MessageToastCustom(
        'success',
        'Instalación Iniciada',
        'El estado cambió a INSTALACION_EN_PROCESO.'
      );
      await refresh();
      return true;
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        'Error',
        getErrorMessage(err, 'No se pudo iniciar la instalación.')
      );
      return false;
    } finally {
      if (isMountedRef.current) {
        setIsStartingInstallation(false);
      }
    }
  }, [workOrders, userId, useCases, refresh]);

  // ── Datos derivados de dominio ────────────────────────────────────────────
  const rejectedDocuments = useMemo(
    () => getRejectedDocuments(documentos),
    [documentos]
  );

  const paymentDocument = useMemo(
    () => createPaymentReceiptDocument(urlComprobante),
    [urlComprobante]
  );

  const inspectionWorkOrder = useMemo(
    () => findInspectionWorkOrder(workOrders, solicitudNumero),
    [workOrders, solicitudNumero]
  );

  const installationWorkOrder = useMemo(
    () => findInstallationWorkOrder(workOrders),
    [workOrders]
  );

  const isInspectionCompleted = useMemo(
    () => isInspectionWorkOrderCompleted(workOrders, solicitudNumero),
    [workOrders, solicitudNumero]
  );

  const installationInProgress = useMemo(
    () => isInstallationInProgress(solicitud),
    [solicitud]
  );

  const reemitInstallationOrderAllowed = useMemo(
    () => canReemitInstallationOrder(solicitud),
    [solicitud]
  );

  const isReportInReviewPhase = useMemo(
    () => isInspectionReportInReviewPhase(solicitud),
    [solicitud]
  );

  const hasSignedReport = useMemo(
    () => hasSignedInspectionReport(solicitud),
    [solicitud]
  );

  const canEmitReportVerdict = useMemo(
    () => canEmitInspectionVerdict(solicitud),
    [solicitud]
  );

  return {
    solicitud,
    matchedTracking,
    workOrders,
    rejectedDocuments,
    paymentDocument,
    inspectionWorkOrder,
    installationWorkOrder,
    isInspectionCompleted,
    isInstallationInProgress: installationInProgress,
    canReemitInstallationOrder: reemitInstallationOrderAllowed,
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
  };
};
