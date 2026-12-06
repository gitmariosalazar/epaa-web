import { useState, useEffect, useCallback } from 'react';
import { GetRequestDetailByRequestIdOrNumberUseCase } from '@/modules/processes/solicitudes/application/usecases/GetRequestDetailByRequestIdOrNumberUseCase';
import { extractSolicitudConnectionDiameter } from '@/modules/processes/solicitudes/domain/policies/SolicitudConnectionDiameterPolicy';
import { SolicitudRepositoryImpl } from '@/modules/processes/solicitudes/infrastructure/repositories/SolicitudRepositoryImpl';
import { useGeolocation } from '@/shared/presentation/components/GeoLocation';
import type { SubmitInstallationReportCommand } from '../../domain/schemas/dto/commands/submit-installation-report.command';

export type InstallationResult = 'EXITOSO' | 'FALLIDA';

export interface SubmitInstallationReportViewModelDependencies {
  readonly getRequestDetailUseCase?: GetRequestDetailByRequestIdOrNumberUseCase;
}

export interface UseSubmitInstallationReportViewModelProps {
  readonly isOpen: boolean;
  readonly workOrderId: string;
  readonly solicitudId?: string | null;
  readonly initialConnectionDiameter?: string | null;
  readonly onSubmit: (cmd: SubmitInstallationReportCommand) => Promise<void>;
  readonly onClose: () => void;
  readonly dependencies?: SubmitInstallationReportViewModelDependencies;
}

interface FetchedDiameterSnapshot {
  readonly solicitudId: string;
  readonly diameter: string;
}

/**
 * useSubmitInstallationReportViewModel — Presentation ViewModel (MVVM + SRP + DIP)
 *
 * Manages installation report form state and automatically loads & locks
 * `connectionDiameter` from the solicitud's detail so it stays consistent
 * across solicitud, inspection, and installation phases. Zero `any`.
 */
export const useSubmitInstallationReportViewModel = ({
  isOpen,
  workOrderId,
  solicitudId,
  initialConnectionDiameter,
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

  const [result, setResult] = useState<InstallationResult>('EXITOSO');
  const [meterNumber, setMeterNumber] = useState('');
  const [initialReading, setInitialReading] = useState('');
  const [securitySeal, setSecuritySeal] = useState('');
  const [manualConnectionDiameter, setManualConnectionDiameter] = useState('');
  const [finalConditions, setFinalConditions] = useState('');
  const [observations, setObservations] = useState('');
  const [fetchedSnapshot, setFetchedSnapshot] =
    useState<FetchedDiameterSnapshot | null>(null);

  const geo = useGeolocation();

  const normalizedInitialDiameter = initialConnectionDiameter?.trim() ?? '';
  const normalizedSolicitudId = solicitudId?.trim() ?? '';

  useEffect(() => {
    if (!isOpen || normalizedInitialDiameter || !normalizedSolicitudId) return;
    if (fetchedSnapshot?.solicitudId === normalizedSolicitudId) return;

    let cancelled = false;

    getRequestDetailUseCase
      .execute(normalizedSolicitudId)
      .then((solicitudDetail) => {
        if (cancelled) return;
        const extracted = extractSolicitudConnectionDiameter(solicitudDetail);
        setFetchedSnapshot({
          solicitudId: normalizedSolicitudId,
          diameter: extracted
        });
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!cancelled) {
          setFetchedSnapshot({
            solicitudId: normalizedSolicitudId,
            diameter: ''
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    fetchedSnapshot?.solicitudId,
    getRequestDetailUseCase,
    isOpen,
    normalizedInitialDiameter,
    normalizedSolicitudId
  ]);

  const fetchedSolicitudDiameter =
    normalizedSolicitudId &&
    fetchedSnapshot?.solicitudId === normalizedSolicitudId
      ? fetchedSnapshot.diameter
      : '';
  const solicitudDiameter =
    normalizedInitialDiameter || fetchedSolicitudDiameter;
  const isDiameterFromSolicitud = Boolean(solicitudDiameter);
  const loadingSolicitudDiameter = Boolean(
    isOpen &&
      !normalizedInitialDiameter &&
      normalizedSolicitudId &&
      fetchedSnapshot?.solicitudId !== normalizedSolicitudId
  );
  const connectionDiameter = solicitudDiameter || manualConnectionDiameter;

  const setConnectionDiameter = useCallback(
    (value: string) => {
      if (isDiameterFromSolicitud) return;
      setManualConnectionDiameter(value);
    },
    [isDiameterFromSolicitud]
  );

  const resetForm = useCallback(() => {
    setResult('EXITOSO');
    setMeterNumber('');
    setInitialReading('');
    setSecuritySeal('');
    setManualConnectionDiameter('');
    setFinalConditions('');
    setObservations('');
    geo.clear();
  }, [geo]);

  const handleClose = useCallback(() => {
    resetForm();
    onClose();
  }, [onClose, resetForm]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      let geomMeter: string | undefined;
      if (geo.address && geo.address.longitude && geo.address.latitude) {
        geomMeter = `POINT(${geo.address.longitude} ${geo.address.latitude})`;
      }

      const command: SubmitInstallationReportCommand = {
        workOrderId,
        result,
        meterNumber: meterNumber || undefined,
        initialReading:
          initialReading === '' ? undefined : Number(initialReading),
        securitySeal: securitySeal || undefined,
        connectionDiameter: connectionDiameter.trim() || undefined,
        geomMeter,
        finalConditions: finalConditions || undefined,
        observations: observations || undefined
      };

      await onSubmit(command);
      resetForm();
    },
    [
      workOrderId,
      result,
      meterNumber,
      initialReading,
      securitySeal,
      connectionDiameter,
      geo.address,
      finalConditions,
      observations,
      onSubmit,
      resetForm
    ]
  );

  return {
    state: {
      result,
      meterNumber,
      initialReading,
      securitySeal,
      connectionDiameter,
      isDiameterFromSolicitud,
      loadingSolicitudDiameter,
      finalConditions,
      observations,
      geo
    },
    setters: {
      setResult,
      setMeterNumber,
      setInitialReading,
      setSecuritySeal,
      setConnectionDiameter,
      setFinalConditions,
      setObservations
    },
    handlers: {
      handleClose,
      handleSubmit
    }
  };
};
