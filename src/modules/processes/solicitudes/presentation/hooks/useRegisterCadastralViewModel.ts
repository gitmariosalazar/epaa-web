import { useState, useEffect, useCallback, useMemo } from 'react';
import { GetRequestDetailByRequestIdOrNumberUseCase } from '../../application/usecases/GetRequestDetailByRequestIdOrNumberUseCase';
import { RegisterCadastralUseCase } from '../../application/usecases/RegisterCadastralUseCase';
import type { RequestDetailByClientResponse } from '../../domain/models/Solicitud';
import {
  resolveCadastralPrefill,
  type CadastralServiceType
} from '../../domain/policies/CadastralPrefillPolicy';
import { SolicitudRepositoryImpl } from '../../infrastructure/repositories/SolicitudRepositoryImpl';
import { useWorkOrderRequestViewModel } from './useWorkOrderRequestViewModel';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';

export interface RegisterCadastralViewModelDependencies {
  readonly registerCadastralUseCase?: RegisterCadastralUseCase;
  readonly getRequestDetailUseCase?: GetRequestDetailByRequestIdOrNumberUseCase;
}

export interface UseRegisterCadastralViewModelProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly solicitudId: string;
  readonly solicitudNumero: string;
  readonly contractId?: string;
  readonly registratorId: string;
  readonly solicitud?: RequestDetailByClientResponse | null;
  readonly defaultCadastralKey?: string;
  readonly defaultAddress?: string;
  readonly onSuccess: () => void;
  readonly dependencies?: RegisterCadastralViewModelDependencies;
}

interface CadastralFieldOverrides {
  readonly cadastralKey?: string;
  readonly meterNumber?: string;
  readonly exactAddress?: string;
  readonly accountNumber?: string;
  readonly longitude?: string;
  readonly latitude?: string;
  readonly connectionDiameter?: string;
  readonly serviceType?: CadastralServiceType;
  readonly installationDate?: string;
}

interface FetchedSolicitudSnapshot {
  readonly solicitudId: string;
  readonly solicitud: RequestDetailByClientResponse | null;
}

const createDefaultDependencies = (
  overrides?: RegisterCadastralViewModelDependencies
) => {
  const repo =
    overrides?.registerCadastralUseCase && overrides?.getRequestDetailUseCase
      ? null
      : new SolicitudRepositoryImpl();

  return {
    registerCadastralUseCase:
      overrides?.registerCadastralUseCase ??
      new RegisterCadastralUseCase(repo ?? new SolicitudRepositoryImpl()),
    getRequestDetailUseCase:
      overrides?.getRequestDetailUseCase ??
      new GetRequestDetailByRequestIdOrNumberUseCase(
        repo ?? new SolicitudRepositoryImpl()
      )
  };
};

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

/**
 * useRegisterCadastralViewModel — Presentation ViewModel (MVVM + SRP + DIP)
 *
 * Automatically resolves cadastral registration defaults from the solicitud
 * detail and installation report, protecting critical solicitud attributes
 * (`serviceType`, `connectionDiameter`) from accidental drift. Zero `any`.
 */
export const useRegisterCadastralViewModel = ({
  isOpen,
  onClose,
  solicitudId,
  solicitudNumero,
  contractId,
  registratorId,
  solicitud,
  defaultCadastralKey,
  defaultAddress,
  onSuccess,
  dependencies
}: UseRegisterCadastralViewModelProps) => {
  const [resolvedDeps] = useState(() => createDefaultDependencies(dependencies));
  const [overrides, setOverrides] = useState<CadastralFieldOverrides>({});
  const [loading, setLoading] = useState(false);
  const [fetchedSolicitudSnapshot, setFetchedSolicitudSnapshot] =
    useState<FetchedSolicitudSnapshot | null>(null);

  const {
    fetchInstallationReport,
    installationReport,
    loading: loadingReport,
    error: reportError
  } = useWorkOrderRequestViewModel();

  const normalizedSolicitudId = solicitudId.trim();

  // Load installation report (left panel + meter/GPS/date defaults)
  useEffect(() => {
    if (isOpen && solicitudNumero) {
      fetchInstallationReport(solicitudNumero);
    }
  }, [isOpen, solicitudNumero, fetchInstallationReport]);

  // Auto-load solicitud detail when not already provided via props
  useEffect(() => {
    if (!isOpen || solicitud || !normalizedSolicitudId) return;
    if (fetchedSolicitudSnapshot?.solicitudId === normalizedSolicitudId) return;

    let cancelled = false;

    resolvedDeps.getRequestDetailUseCase
      .execute(normalizedSolicitudId)
      .then((detail) => {
        if (cancelled) return;
        setFetchedSolicitudSnapshot({
          solicitudId: normalizedSolicitudId,
          solicitud: detail
        });
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!cancelled) {
          setFetchedSolicitudSnapshot({
            solicitudId: normalizedSolicitudId,
            solicitud: null
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    fetchedSolicitudSnapshot?.solicitudId,
    isOpen,
    normalizedSolicitudId,
    resolvedDeps,
    solicitud
  ]);

  const effectiveSolicitud =
    solicitud ??
    (fetchedSolicitudSnapshot?.solicitudId === normalizedSolicitudId
      ? fetchedSolicitudSnapshot.solicitud
      : null);

  const loadingSolicitud = Boolean(
    isOpen &&
      !solicitud &&
      normalizedSolicitudId &&
      fetchedSolicitudSnapshot?.solicitudId !== normalizedSolicitudId
  );

  const prefill = useMemo(
    () =>
      resolveCadastralPrefill({
        solicitud: effectiveSolicitud,
        installationReport,
        defaultCadastralKey,
        defaultAddress
      }),
    [effectiveSolicitud, installationReport, defaultCadastralKey, defaultAddress]
  );

  // Derived effective values (user overrides take precedence only for unlocked fields)
  const cadastralKey = overrides.cadastralKey ?? prefill.cadastralKey;
  const exactAddress = overrides.exactAddress ?? prefill.exactAddress;
  const serviceType: CadastralServiceType = prefill.isServiceTypeFromSolicitud
    ? prefill.serviceType
    : (overrides.serviceType ?? prefill.serviceType);
  const connectionDiameter = prefill.isDiameterLocked
    ? prefill.connectionDiameter
    : (overrides.connectionDiameter ?? prefill.connectionDiameter);
  const meterNumber = overrides.meterNumber ?? prefill.meterNumber;
  const accountNumber = overrides.accountNumber ?? prefill.accountNumber;
  const longitude = overrides.longitude ?? prefill.longitude;
  const latitude = overrides.latitude ?? prefill.latitude;
  const installationDate =
    overrides.installationDate ?? prefill.installationDate;

  const updateOverride = useCallback(
    <K extends keyof CadastralFieldOverrides>(
      field: K,
      value: CadastralFieldOverrides[K]
    ) => {
      setOverrides((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const setCadastralKey = useCallback(
    (value: string) => updateOverride('cadastralKey', value),
    [updateOverride]
  );
  const setExactAddress = useCallback(
    (value: string) => updateOverride('exactAddress', value),
    [updateOverride]
  );
  const setServiceType = useCallback(
    (value: CadastralServiceType) => {
      if (prefill.isServiceTypeFromSolicitud) return;
      updateOverride('serviceType', value);
    },
    [prefill.isServiceTypeFromSolicitud, updateOverride]
  );
  const setConnectionDiameter = useCallback(
    (value: string) => {
      if (prefill.isDiameterLocked) return;
      updateOverride('connectionDiameter', value);
    },
    [prefill.isDiameterLocked, updateOverride]
  );
  const setMeterNumber = useCallback(
    (value: string) => updateOverride('meterNumber', value),
    [updateOverride]
  );
  const setAccountNumber = useCallback(
    (value: string) => updateOverride('accountNumber', value),
    [updateOverride]
  );
  const setLongitude = useCallback(
    (value: string) => updateOverride('longitude', value),
    [updateOverride]
  );
  const setLatitude = useCallback(
    (value: string) => updateOverride('latitude', value),
    [updateOverride]
  );
  const setInstallationDate = useCallback(
    (value: string) => updateOverride('installationDate', value),
    [updateOverride]
  );

  const handleClose = useCallback(() => {
    if (loading) return;
    setOverrides({});
    onClose();
  }, [loading, onClose]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      const required: [string, string][] = [
        [cadastralKey, 'La clave catastral es requerida'],
        [meterNumber, 'El número de medidor es requerido'],
        [exactAddress, 'La dirección exacta es requerida'],
        [accountNumber, 'El número de cuenta es requerido'],
        [installationDate, 'La fecha de instalación es requerida'],
        [longitude || '1', 'La longitud es requerida'],
        [latitude || '1', 'La latitud es requerida']
      ];

      for (const [val, msg] of required) {
        if (!val.trim()) {
          MessageToastCustom('error', 'Campo requerido', msg);
          return;
        }
      }

      setLoading(true);
      try {
        await resolvedDeps.registerCadastralUseCase.execute({
          solicitudId,
          contractId: contractId || undefined,
          cadastralKey: cadastralKey.trim(),
          meterNumber: meterNumber.trim(),
          exactAddress: exactAddress.trim(),
          longitude: Number(longitude) || 0,
          latitude: Number(latitude) || 0,
          connectionDiameter: connectionDiameter.trim() || undefined,
          serviceType: serviceType || undefined,
          installationDate,
          accountNumber: accountNumber.trim(),
          registratorId
        });
        MessageToastCustom(
          'success',
          '¡Suministro Activado!',
          'El predio fue registrado en catastro y el suministro está activo. Proceso completado.'
        );
        onSuccess();
        setOverrides({});
        onClose();
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          'Error',
          getErrorMessage(err, 'No se pudo completar el registro catastral.')
        );
      } finally {
        setLoading(false);
      }
    },
    [
      accountNumber,
      cadastralKey,
      connectionDiameter,
      contractId,
      exactAddress,
      installationDate,
      latitude,
      longitude,
      meterNumber,
      onClose,
      onSuccess,
      registratorId,
      resolvedDeps,
      serviceType,
      solicitudId
    ]
  );

  return {
    state: {
      cadastralKey,
      meterNumber,
      exactAddress,
      accountNumber,
      longitude,
      latitude,
      connectionDiameter,
      serviceType,
      installationDate,
      loading,
      loadingSolicitud,
      installationReport,
      loadingReport,
      reportError,
      isCadastralKeyFromSolicitud: prefill.isCadastralKeyFromSolicitud,
      isAddressFromSolicitud: prefill.isAddressFromSolicitud,
      isServiceTypeFromSolicitud: prefill.isServiceTypeFromSolicitud,
      isDiameterFromSolicitud: prefill.isDiameterFromSolicitud,
      isDiameterLocked: prefill.isDiameterLocked
    },
    setters: {
      setCadastralKey,
      setMeterNumber,
      setExactAddress,
      setAccountNumber,
      setLongitude,
      setLatitude,
      setConnectionDiameter,
      setServiceType,
      setInstallationDate
    },
    handlers: {
      handleClose,
      handleSubmit
    }
  };
};
