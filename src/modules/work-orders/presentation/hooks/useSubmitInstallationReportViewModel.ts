import { useState, useEffect, useCallback } from 'react';
import { GetRequestDetailByRequestIdOrNumberUseCase } from '@/modules/processes/solicitudes/application/usecases/GetRequestDetailByRequestIdOrNumberUseCase';
import {
  normalizeReportServiceType,
  type BoxCoverMaterial,
  type JunctionType,
  type MeterLocation,
  type PipeMaterial,
  type ReportServiceType,
  type RoadSurfaceType,
  type SewerSystemType
} from '@/modules/processes/solicitudes/domain/enums/ReportServiceEnums';
import { extractSolicitudConnectionDiameter } from '@/modules/processes/solicitudes/domain/policies/SolicitudConnectionDiameterPolicy';
import { SolicitudRepositoryImpl } from '@/modules/processes/solicitudes/infrastructure/repositories/SolicitudRepositoryImpl';
import { useGeolocation } from '@/shared/presentation/components/GeoLocation';
import {
  buildSubmitInstallationReportCommand,
  type InstallationResult
} from '../../domain/policies/InstallationReportFormPolicy';
import type { SubmitInstallationReportCommand } from '../../domain/schemas/dto/commands/submit-installation-report.command';

export type { InstallationResult };

export interface SubmitInstallationReportViewModelDependencies {
  readonly getRequestDetailUseCase?: GetRequestDetailByRequestIdOrNumberUseCase;
}

export interface UseSubmitInstallationReportViewModelProps {
  readonly isOpen: boolean;
  readonly workOrderId: string;
  readonly solicitudId?: string | null;
  readonly initialConnectionDiameter?: string | null;
  readonly initialServiceType?: string | null;
  readonly onSubmit: (
    cmd: SubmitInstallationReportCommand,
    evidenceFiles?: File[]
  ) => Promise<void>;
  readonly onClose: () => void;
  readonly dependencies?: SubmitInstallationReportViewModelDependencies;
}

interface FetchedSolicitudSnapshot {
  readonly solicitudId: string;
  readonly diameter: string;
  readonly serviceType: ReportServiceType | null;
}

/**
 * useSubmitInstallationReportViewModel — Presentation ViewModel (MVVM + SRP + DIP)
 *
 * Manages polymorphic installation report form state (AGUA_POTABLE / ALCANTARILLADO),
 * automatically resolving `serviceType` and `connectionDiameter` from the origin solicitud
 * and delegating validation/DTO construction to `InstallationReportFormPolicy`. Zero `any`.
 */
export const useSubmitInstallationReportViewModel = ({
  isOpen,
  workOrderId,
  solicitudId,
  initialConnectionDiameter,
  initialServiceType,
  onSubmit,
  onClose,
  dependencies
}: UseSubmitInstallationReportViewModelProps) => {
  const [getRequestDetailUseCase] = useState(
    () =>
      dependencies?.getRequestDetailUseCase ??
      new GetRequestDetailByRequestIdOrNumberUseCase(
        new SolicitudRepositoryImpl()
      )
  );

  // Common fields
  const [result, setResult] = useState<InstallationResult>('EXITOSO');
  const [manualServiceType, setManualServiceType] =
    useState<ReportServiceType>('AGUA_POTABLE');
  const [finalConditions, setFinalConditions] = useState('');
  const [observations, setObservations] = useState('');
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Water detail fields (AGUA_POTABLE)
  const [meterNumber, setMeterNumber] = useState('');
  const [meterBrand, setMeterBrand] = useState('');
  const [meterModel, setMeterModel] = useState('');
  const [initialReading, setInitialReading] = useState('');
  const [securitySeal, setSecuritySeal] = useState('');
  const [manualConnectionDiameter, setManualConnectionDiameter] = useState('');
  const [networkPressurePsi, setNetworkPressurePsi] = useState('');
  const [meterLocation, setMeterLocation] = useState<MeterLocation>('ACERA');

  // Sewer detail fields (ALCANTARILLADO)
  const [sewerSystemType, setSewerSystemType] =
    useState<SewerSystemType>('SANITARIO');
  const [sewerPipeDiameter, setSewerPipeDiameter] = useState('');
  const [pipeMaterial, setPipeMaterial] = useState<PipeMaterial>('PVC');
  const [connectionLengthMeters, setConnectionLengthMeters] = useState('');
  const [junctionDepthMeters, setJunctionDepthMeters] = useState('');
  const [junctionType, setJunctionType] = useState<JunctionType>('SILLETA');
  const [hasInspectionBox, setHasInspectionBox] = useState(true);
  const [inspectionBoxDimension, setInspectionBoxDimension] = useState('');
  const [boxCoverMaterial, setBoxCoverMaterial] = useState<
    BoxCoverMaterial | ''
  >('');
  const [intervenedSurfaceType, setIntervenedSurfaceType] =
    useState<RoadSurfaceType>('TIERRA');
  const [requiresSurfaceRestoration, setRequiresSurfaceRestoration] =
    useState(false);
  const [junctionLongitude, setJunctionLongitude] = useState('');
  const [junctionLatitude, setJunctionLatitude] = useState('');

  const [fetchedSnapshot, setFetchedSnapshot] =
    useState<FetchedSolicitudSnapshot | null>(null);

  const geo = useGeolocation();

  const normalizedInitialDiameter = initialConnectionDiameter?.trim() ?? '';
  const normalizedInitialServiceType =
    normalizeReportServiceType(initialServiceType);
  const normalizedSolicitudId = solicitudId?.trim() ?? '';

  const snapshotMatches =
    Boolean(normalizedSolicitudId) &&
    fetchedSnapshot?.solicitudId === normalizedSolicitudId;
  const needsSolicitudLookup = Boolean(
    isOpen &&
      normalizedSolicitudId &&
      (!normalizedInitialDiameter || !normalizedInitialServiceType) &&
      !snapshotMatches
  );

  useEffect(() => {
    if (!needsSolicitudLookup) return;

    let cancelled = false;

    getRequestDetailUseCase
      .execute(normalizedSolicitudId)
      .then((solicitudDetail) => {
        if (cancelled) return;
        setFetchedSnapshot({
          solicitudId: normalizedSolicitudId,
          diameter: extractSolicitudConnectionDiameter(solicitudDetail),
          serviceType: normalizeReportServiceType(
            solicitudDetail?.tipoAcometida
          )
        });
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!cancelled) {
          setFetchedSnapshot({
            solicitudId: normalizedSolicitudId,
            diameter: '',
            serviceType: null
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [getRequestDetailUseCase, needsSolicitudLookup, normalizedSolicitudId]);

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
  const loadingSolicitudData = needsSolicitudLookup;
  const connectionDiameter = solicitudDiameter || manualConnectionDiameter;

  const setServiceType = useCallback(
    (value: ReportServiceType) => {
      if (isServiceTypeFromSolicitud) return;
      setManualServiceType(value);
      setValidationError(null);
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

  const resetForm = useCallback(() => {
    setResult('EXITOSO');
    setManualServiceType('AGUA_POTABLE');
    setFinalConditions('');
    setObservations('');
    setEvidenceFiles([]);
    setValidationError(null);
    setMeterNumber('');
    setMeterBrand('');
    setMeterModel('');
    setInitialReading('');
    setSecuritySeal('');
    setManualConnectionDiameter('');
    setNetworkPressurePsi('');
    setMeterLocation('ACERA');
    setSewerSystemType('SANITARIO');
    setSewerPipeDiameter('');
    setPipeMaterial('PVC');
    setConnectionLengthMeters('');
    setJunctionDepthMeters('');
    setJunctionType('SILLETA');
    setHasInspectionBox(true);
    setInspectionBoxDimension('');
    setBoxCoverMaterial('');
    setIntervenedSurfaceType('TIERRA');
    setRequiresSurfaceRestoration(false);
    setJunctionLongitude('');
    setJunctionLatitude('');
    geo.clear();
  }, [geo]);

  const handleClose = useCallback(() => {
    resetForm();
    onClose();
  }, [onClose, resetForm]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setValidationError(null);

      const buildResult = buildSubmitInstallationReportCommand({
        workOrderId,
        serviceType,
        result,
        finalConditions,
        observations,
        gpsLongitude:
          geo.address && typeof geo.address.longitude === 'number'
            ? geo.address.longitude
            : null,
        gpsLatitude:
          geo.address && typeof geo.address.latitude === 'number'
            ? geo.address.latitude
            : null,
        meterNumber,
        meterBrand,
        meterModel,
        initialReading,
        securitySeal,
        connectionDiameter,
        networkPressurePsi,
        meterLocation,
        sewerSystemType,
        sewerPipeDiameter,
        pipeMaterial,
        connectionLengthMeters,
        junctionDepthMeters,
        junctionType,
        hasInspectionBox,
        inspectionBoxDimension,
        boxCoverMaterial,
        intervenedSurfaceType,
        requiresSurfaceRestoration,
        junctionLongitude,
        junctionLatitude
      });

      if (!buildResult.ok) {
        setValidationError(buildResult.error);
        return;
      }

      try {
        await onSubmit(buildResult.command, evidenceFiles);
        resetForm();
      } catch (err: unknown) {
        const message =
          err instanceof Error && err.message.trim()
            ? err.message
            : 'No se pudo enviar el informe de instalación.';
        setValidationError(message);
      }
    },
    [
      workOrderId,
      serviceType,
      result,
      finalConditions,
      observations,
      geo.address,
      meterNumber,
      meterBrand,
      meterModel,
      initialReading,
      securitySeal,
      connectionDiameter,
      networkPressurePsi,
      meterLocation,
      sewerSystemType,
      sewerPipeDiameter,
      pipeMaterial,
      connectionLengthMeters,
      junctionDepthMeters,
      junctionType,
      hasInspectionBox,
      inspectionBoxDimension,
      boxCoverMaterial,
      intervenedSurfaceType,
      requiresSurfaceRestoration,
      junctionLongitude,
      junctionLatitude,
      evidenceFiles,
      onSubmit,
      resetForm
    ]
  );

  return {
    state: {
      result,
      serviceType,
      isServiceTypeFromSolicitud,
      loadingSolicitudData,
      loadingSolicitudDiameter: loadingSolicitudData,
      validationError,
      // Agua potable
      meterNumber,
      meterBrand,
      meterModel,
      initialReading,
      securitySeal,
      connectionDiameter,
      isDiameterFromSolicitud,
      networkPressurePsi,
      meterLocation,
      // Alcantarillado
      sewerSystemType,
      sewerPipeDiameter,
      pipeMaterial,
      connectionLengthMeters,
      junctionDepthMeters,
      junctionType,
      hasInspectionBox,
      inspectionBoxDimension,
      boxCoverMaterial,
      intervenedSurfaceType,
      requiresSurfaceRestoration,
      junctionLongitude,
      junctionLatitude,
      // Comunes
      finalConditions,
      observations,
      evidenceFiles,
      geo
    },
    setters: {
      setResult,
      setServiceType,
      setMeterNumber,
      setMeterBrand,
      setMeterModel,
      setInitialReading,
      setSecuritySeal,
      setConnectionDiameter,
      setNetworkPressurePsi,
      setMeterLocation,
      setSewerSystemType,
      setSewerPipeDiameter,
      setPipeMaterial,
      setConnectionLengthMeters,
      setJunctionDepthMeters,
      setJunctionType,
      setHasInspectionBox,
      setInspectionBoxDimension,
      setBoxCoverMaterial,
      setIntervenedSurfaceType,
      setRequiresSurfaceRestoration,
      setJunctionLongitude,
      setJunctionLatitude,
      setFinalConditions,
      setObservations,
      setEvidenceFiles
    },
    handlers: {
      handleClose,
      handleSubmit
    }
  };
};
