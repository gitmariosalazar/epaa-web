import { useState, useEffect, useCallback } from 'react';
import { SubmitInspectionReportUseCase } from '../../application/usecases/SubmitInspectionReportUseCase';
import { GetRequestDetailByRequestIdOrNumberUseCase } from '../../application/usecases/GetRequestDetailByRequestIdOrNumberUseCase';
import {
  normalizeReportServiceType,
  type ReportServiceType,
  type RoadSurfaceType,
  type SewerCollectorMaterial,
  type SewerSystemType,
  type WaterMainMaterial
} from '../../domain/enums/ReportServiceEnums';
import { buildSubmitInspectionReportDto } from '../../domain/policies/InspectionReportFormPolicy';
import { extractSolicitudConnectionDiameter } from '../../domain/policies/SolicitudConnectionDiameterPolicy';
import { SolicitudRepositoryImpl } from '../../infrastructure/repositories/SolicitudRepositoryImpl';
import { ProcessWorkOrderRepositoryImpl } from '@/modules/work-orders/infrastructure/repositories/ProcessWorkOrderRepositoryImpl';
import type { OrdenTrabajoDetalle } from '@/modules/work-orders/domain/schemas/dto/response/work-orders.get.response';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';

export { extractSolicitudConnectionDiameter };

export interface InspectionReportSuccessPayload {
  readonly result: string;
  readonly observations: string;
  readonly serviceType: ReportServiceType;
  readonly evidenceFiles: File[];
}

interface UseSubmitInspectionReportViewModelProps {
  solicitudId: string;
  solicitudNumero: string;
  workOrderId: string;
  codigoOrden?: string;
  technicianId: string;
  initialConnectionDiameter?: string | null;
  initialServiceType?: string | null;
  isOpen: boolean;
  onSuccess: (payload?: InspectionReportSuccessPayload) => void;
  onClose: () => void;
  allowInconsistentSuccess?: boolean;
}

interface FetchedSolicitudSnapshot {
  readonly solicitudId: string;
  readonly diameter: string;
  readonly serviceType: ReportServiceType | null;
}

const getErrorMessage = (error: unknown, fallback: string): string => {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof error.message === 'string' &&
    error.message.trim()
  ) {
    return error.message;
  }
  return fallback;
};

export const useSubmitInspectionReportViewModel = ({
  solicitudId,
  solicitudNumero,
  workOrderId,
  codigoOrden,
  technicianId,
  initialConnectionDiameter,
  initialServiceType,
  isOpen,
  onSuccess,
  onClose,
  allowInconsistentSuccess = false
}: UseSubmitInspectionReportViewModelProps) => {
  const [solicitudRepo] = useState(() => new SolicitudRepositoryImpl());
  const [useCase] = useState(
    () => new SubmitInspectionReportUseCase(solicitudRepo)
  );
  const [getRequestDetailUseCase] = useState(
    () => new GetRequestDetailByRequestIdOrNumberUseCase(solicitudRepo)
  );
  const [woRepo] = useState(() => new ProcessWorkOrderRepositoryImpl());

  // Common parent fields
  const [result, setResult] = useState('FACTIBLE');
  const [manualServiceType, setManualServiceType] =
    useState<ReportServiceType>('AGUA_POTABLE');
  const [roadSurfaceType, setRoadSurfaceType] =
    useState<RoadSurfaceType>('TIERRA');
  const [requiresStreetCrossing, setRequiresStreetCrossing] = useState(false);
  const [networkDistanceM, setNetworkDistanceM] = useState('');
  const [observations, setObservations] = useState('');
  const [terrainConditions, setTerrainConditions] = useState('');
  const [materialCost, setMaterialCost] = useState('');
  const [laborCost, setLaborCost] = useState('');
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);

  // Water detail fields (AGUA_POTABLE)
  const [manualConnectionDiameter, setManualConnectionDiameter] = useState('');
  const [waterMainMaterial, setWaterMainMaterial] = useState<
    WaterMainMaterial | ''
  >('');
  const [estimatedPressurePsi, setEstimatedPressurePsi] = useState('');

  // Sewer detail fields (ALCANTARILLADO)
  const [sewerSystemType, setSewerSystemType] =
    useState<SewerSystemType>('SANITARIO');
  const [sewerPipeDiameter, setSewerPipeDiameter] = useState('');
  const [collectorDepthMeters, setCollectorDepthMeters] = useState('');
  const [gravityDischarge, setGravityDischarge] = useState(true);
  const [requiresInspectionBox, setRequiresInspectionBox] = useState(true);
  const [collectorMainMaterial, setCollectorMainMaterial] = useState<
    SewerCollectorMaterial | ''
  >('');

  const [fetchedSnapshot, setFetchedSnapshot] =
    useState<FetchedSolicitudSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [detalleSnapshot, setDetalleSnapshot] = useState<{
    readonly targetCodigo: string;
    readonly detalle: OrdenTrabajoDetalle | null;
  } | null>(null);

  const normalizedInitialDiameter = initialConnectionDiameter?.trim() ?? '';
  const normalizedInitialServiceType =
    normalizeReportServiceType(initialServiceType);

  const snapshotMatches =
    Boolean(solicitudId) && fetchedSnapshot?.solicitudId === solicitudId;
  const fetchedDiameter = snapshotMatches
    ? (fetchedSnapshot?.diameter ?? '')
    : '';
  const fetchedServiceType = snapshotMatches
    ? (fetchedSnapshot?.serviceType ?? null)
    : null;

  const solicitudServiceType =
    normalizedInitialServiceType ?? fetchedServiceType;
  const isServiceTypeFromSolicitud = solicitudServiceType !== null;
  const serviceType: ReportServiceType =
    solicitudServiceType ?? manualServiceType;

  const solicitudDiameter = normalizedInitialDiameter || fetchedDiameter;
  const isDiameterFromSolicitud = Boolean(solicitudDiameter);
  const needsSolicitudLookup = Boolean(
    isOpen &&
      solicitudId &&
      (!normalizedInitialDiameter || !normalizedInitialServiceType) &&
      !snapshotMatches
  );
  const loadingSolicitudDiameter = needsSolicitudLookup;
  const connectionDiameter = solicitudDiameter || manualConnectionDiameter;

  const setServiceType = useCallback(
    (value: ReportServiceType) => {
      if (isServiceTypeFromSolicitud) return;
      setManualServiceType(value);
    },
    [isServiceTypeFromSolicitud]
  );

  const setConnectionDiameter = useCallback(
    (value: string) => {
      if (isDiameterFromSolicitud) return;
      setManualConnectionDiameter(value);
    },
    [isDiameterFromSolicitud]
  );

  const targetCodigo =
    codigoOrden || (solicitudNumero.startsWith('OT-') ? solicitudNumero : null);
  const detalleMatches =
    Boolean(targetCodigo) && detalleSnapshot?.targetCodigo === targetCodigo;
  const detalle = detalleMatches ? (detalleSnapshot?.detalle ?? null) : null;
  const loadingDetalle = Boolean(isOpen && targetCodigo && !detalleMatches);

  const resetForm = useCallback(() => {
    setResult('FACTIBLE');
    setManualServiceType('AGUA_POTABLE');
    setRoadSurfaceType('TIERRA');
    setRequiresStreetCrossing(false);
    setNetworkDistanceM('');
    setManualConnectionDiameter('');
    setWaterMainMaterial('');
    setEstimatedPressurePsi('');
    setSewerSystemType('SANITARIO');
    setSewerPipeDiameter('');
    setCollectorDepthMeters('');
    setGravityDischarge(true);
    setRequiresInspectionBox(true);
    setCollectorMainMaterial('');
    setTerrainConditions('');
    setObservations('');
    setMaterialCost('');
    setLaborCost('');
    setEvidenceFiles([]);
  }, []);

  const handleClose = useCallback(() => {
    resetForm();
    onClose();
  }, [onClose, resetForm]);

  // Auto-load connection diameter and service type from solicitud when not passed via props
  useEffect(() => {
    if (!needsSolicitudLookup) return;

    let cancelled = false;
    getRequestDetailUseCase
      .execute(solicitudId)
      .then((solicitudData) => {
        if (cancelled) return;
        setFetchedSnapshot({
          solicitudId,
          diameter: extractSolicitudConnectionDiameter(solicitudData),
          serviceType: normalizeReportServiceType(solicitudData?.tipoAcometida)
        });
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!cancelled) {
          setFetchedSnapshot({
            solicitudId,
            diameter: '',
            serviceType: null
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [needsSolicitudLookup, solicitudId, getRequestDetailUseCase]);

  // Load work order details
  useEffect(() => {
    if (!isOpen || !targetCodigo || detalleMatches) return;

    let cancelled = false;
    woRepo
      .getOrdenTrabajoDetalleByNumeroOrden(targetCodigo)
      .then((res) => {
        if (cancelled) return;
        setDetalleSnapshot({ targetCodigo, detalle: res });
        if (res) {
          const sumMateriales =
            res.materiales?.reduce((acc, m) => acc + (m.subtotal || 0), 0) || 0;
          const sumAdicionales =
            res.costosAdicionales?.reduce(
              (acc, c) => acc + (c.total || 0),
              0
            ) || 0;

          if (sumMateriales > 0) {
            setMaterialCost(String(sumMateriales));
          } else if (res.costoTotalMateriales > 0) {
            setMaterialCost(String(res.costoTotalMateriales));
          }

          if (sumAdicionales > 0) {
            setLaborCost(String(sumAdicionales));
          } else if (res.costoTotalAdicionales > 0) {
            setLaborCost(String(res.costoTotalAdicionales));
          }
        }
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!cancelled) {
          setDetalleSnapshot({ targetCodigo, detalle: null });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, targetCodigo, detalleMatches, woRepo]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      const buildResult = buildSubmitInspectionReportDto({
        workOrderId,
        solicitudId,
        technicianId,
        serviceType,
        roadSurfaceType,
        requiresStreetCrossing,
        result,
        networkDistanceM,
        terrainConditions,
        observations,
        materialCost,
        laborCost,
        completedStatus: 'INSPECCION_EJECUTADA',
        connectionDiameter,
        waterMainMaterial,
        estimatedPressurePsi,
        sewerSystemType,
        sewerPipeDiameter,
        collectorDepthMeters,
        gravityDischarge,
        requiresInspectionBox,
        collectorMainMaterial
      });

      if (!buildResult.ok) {
        MessageToastCustom('error', 'Validación', buildResult.error);
        return;
      }

      setLoading(true);
      try {
        await useCase.execute(buildResult.dto);
        MessageToastCustom(
          'success',
          'Informe Enviado',
          'El informe técnico fue subido y está en revisión.'
        );
        onSuccess({
          result,
          observations: observations.trim(),
          serviceType,
          evidenceFiles
        });
        handleClose();
      } catch (err: unknown) {
        const message = getErrorMessage(err, 'No se pudo enviar el informe.');
        const looksInconsistent =
          /transici|estado|already|duplicate|duplicad|ya existe|P0001/i.test(
            message
          );

        if (allowInconsistentSuccess && looksInconsistent) {
          MessageToastCustom(
            'warning',
            'Informe registrado',
            'El backend devolvió una respuesta inconsistente. Se actualizará el estado de la OT.'
          );
          onSuccess({
            result,
            observations: observations.trim(),
            serviceType,
            evidenceFiles
          });
          handleClose();
        } else {
          MessageToastCustom('error', 'Error', message);
        }
      } finally {
        setLoading(false);
      }
    },
    [
      useCase,
      workOrderId,
      solicitudId,
      technicianId,
      serviceType,
      roadSurfaceType,
      requiresStreetCrossing,
      result,
      networkDistanceM,
      terrainConditions,
      observations,
      materialCost,
      laborCost,
      connectionDiameter,
      waterMainMaterial,
      estimatedPressurePsi,
      sewerSystemType,
      sewerPipeDiameter,
      collectorDepthMeters,
      gravityDischarge,
      requiresInspectionBox,
      collectorMainMaterial,
      evidenceFiles,
      allowInconsistentSuccess,
      onSuccess,
      handleClose
    ]
  );

  return {
    state: {
      result,
      serviceType,
      isServiceTypeFromSolicitud,
      roadSurfaceType,
      requiresStreetCrossing,
      networkDistanceM,
      connectionDiameter,
      isDiameterFromSolicitud,
      loadingSolicitudDiameter,
      waterMainMaterial,
      estimatedPressurePsi,
      sewerSystemType,
      sewerPipeDiameter,
      collectorDepthMeters,
      gravityDischarge,
      requiresInspectionBox,
      collectorMainMaterial,
      terrainConditions,
      observations,
      materialCost,
      laborCost,
      evidenceFiles,
      loading,
      detalle,
      loadingDetalle
    },
    setters: {
      setResult,
      setServiceType,
      setRoadSurfaceType,
      setRequiresStreetCrossing,
      setNetworkDistanceM,
      setConnectionDiameter,
      setWaterMainMaterial,
      setEstimatedPressurePsi,
      setSewerSystemType,
      setSewerPipeDiameter,
      setCollectorDepthMeters,
      setGravityDischarge,
      setRequiresInspectionBox,
      setCollectorMainMaterial,
      setTerrainConditions,
      setObservations,
      setMaterialCost,
      setLaborCost,
      setEvidenceFiles
    },
    handlers: {
      handleClose,
      handleSubmit
    }
  };
};
