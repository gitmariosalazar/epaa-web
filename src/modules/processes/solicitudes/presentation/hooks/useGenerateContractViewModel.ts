import { useState, useEffect, useCallback, useMemo } from 'react';
import { GenerateContractUseCase } from '../../application/usecases/GenerateContractUseCase';
import { GetRequestDetailByRequestIdOrNumberUseCase } from '../../application/usecases/GetRequestDetailByRequestIdOrNumberUseCase';
import { ResolveTariffByPropertyUseUseCase } from '../../application/usecases/ResolveTariffByPropertyUseUseCase';
import type { TariffCategory } from '../../domain/models/TariffCategory';
import { SolicitudRepositoryImpl } from '../../infrastructure/repositories/SolicitudRepositoryImpl';
import { StaticTariffCategoryRepository } from '../../infrastructure/repositories/StaticTariffCategoryRepository';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';

export interface GenerateContractViewModelDependencies {
  readonly generateContractUseCase?: GenerateContractUseCase;
  readonly resolveTariffUseCase?: ResolveTariffByPropertyUseUseCase;
  readonly getRequestDetailUseCase?: GetRequestDetailByRequestIdOrNumberUseCase;
}

export interface UseGenerateContractViewModelProps {
  readonly isOpen: boolean;
  readonly solicitudId: string;
  readonly generatorId: string;
  readonly propertyUse?: string | null;
  readonly defaultMaterialCost?: number;
  readonly defaultLaborCost?: number;
  readonly onSuccess: () => void;
  readonly onClose: () => void;
  readonly dependencies?: GenerateContractViewModelDependencies;
}

interface TariffResolutionSnapshot {
  readonly key: string;
  readonly categories: readonly TariffCategory[];
  readonly resolvedTariff: TariffCategory | null;
  readonly effectivePropertyUse: string;
}

const createDefaultDependencies = (
  overrides?: GenerateContractViewModelDependencies
) => {
  const solicitudRepository =
    overrides?.generateContractUseCase && overrides?.getRequestDetailUseCase
      ? null
      : new SolicitudRepositoryImpl();

  return {
    generateContractUseCase:
      overrides?.generateContractUseCase ??
      new GenerateContractUseCase(
        solicitudRepository ?? new SolicitudRepositoryImpl()
      ),
    getRequestDetailUseCase:
      overrides?.getRequestDetailUseCase ??
      new GetRequestDetailByRequestIdOrNumberUseCase(
        solicitudRepository ?? new SolicitudRepositoryImpl()
      ),
    resolveTariffUseCase:
      overrides?.resolveTariffUseCase ??
      new ResolveTariffByPropertyUseUseCase(
        new StaticTariffCategoryRepository()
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
 * useGenerateContractViewModel — Presentation ViewModel (MVVM + SRP + DIP)
 *
 * Manages contract generation form state, automatic tariff ID resolution from
 * the solicitud's `usoPredio`, validation, and use-case orchestration.
 */
export const useGenerateContractViewModel = ({
  isOpen,
  solicitudId,
  generatorId,
  propertyUse,
  defaultMaterialCost,
  defaultLaborCost,
  onSuccess,
  onClose,
  dependencies
}: UseGenerateContractViewModelProps) => {
  const [resolvedDeps] = useState(() =>
    createDefaultDependencies(dependencies)
  );

  const [contractNumber, setContractNumber] = useState('');
  const [materialCost, setMaterialCost] = useState(() =>
    String(defaultMaterialCost ?? '')
  );
  const [laborCost, setLaborCost] = useState(() =>
    String(defaultLaborCost ?? '')
  );
  const [connectionFee, setConnectionFee] = useState('');
  const [manualTariffId, setManualTariffId] = useState('');
  const [loading, setLoading] = useState(false);

  const [tariffSnapshot, setTariffSnapshot] =
    useState<TariffResolutionSnapshot | null>(null);

  const normalizedPropUse = propertyUse?.trim() ?? '';
  const resolutionKey = `${solicitudId}::${normalizedPropUse}`;

  useEffect(() => {
    if (!isOpen) return;
    if (tariffSnapshot?.key === resolutionKey) return;

    let cancelled = false;

    const resolveTariff = async () => {
      let targetPropertyUse = normalizedPropUse;

      if (!targetPropertyUse && solicitudId) {
        try {
          const solicitudDetail =
            await resolvedDeps.getRequestDetailUseCase.execute(solicitudId);
          targetPropertyUse = solicitudDetail?.usoPredio?.trim() ?? '';
        } catch (error: unknown) {
          console.error(error);
        }
      }

      try {
        const { resolution, categories } =
          await resolvedDeps.resolveTariffUseCase.execute(targetPropertyUse);

        if (cancelled) return;
        setTariffSnapshot({
          key: resolutionKey,
          categories,
          resolvedTariff: resolution.category,
          effectivePropertyUse: targetPropertyUse
        });
      } catch (error: unknown) {
        console.error(error);
        if (!cancelled) {
          setTariffSnapshot({
            key: resolutionKey,
            categories: [],
            resolvedTariff: null,
            effectivePropertyUse: targetPropertyUse
          });
        }
      }
    };

    void resolveTariff();

    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    normalizedPropUse,
    resolutionKey,
    resolvedDeps,
    solicitudId,
    tariffSnapshot?.key
  ]);

  const isCurrentSnapshot = tariffSnapshot?.key === resolutionKey;
  const categories = useMemo(
    () => (isCurrentSnapshot ? tariffSnapshot.categories : []),
    [isCurrentSnapshot, tariffSnapshot]
  );
  const resolvedTariff = isCurrentSnapshot
    ? tariffSnapshot.resolvedTariff
    : null;
  const effectivePropertyUse = isCurrentSnapshot
    ? tariffSnapshot.effectivePropertyUse
    : normalizedPropUse;
  const isTariffAutoResolved = resolvedTariff !== null;
  const loadingTariff = Boolean(isOpen && !isCurrentSnapshot);
  const tariffId = resolvedTariff ? String(resolvedTariff.id) : manualTariffId;

  const setTariffId = useCallback(
    (value: string) => {
      if (isTariffAutoResolved) return;
      setManualTariffId(value);
    },
    [isTariffAutoResolved]
  );

  const handleClose = useCallback(() => {
    setContractNumber('');
    setMaterialCost(String(defaultMaterialCost ?? ''));
    setLaborCost(String(defaultLaborCost ?? ''));
    setConnectionFee('');
    setManualTariffId('');
    onClose();
  }, [defaultMaterialCost, defaultLaborCost, onClose]);

  const total =
    (Number(materialCost) || 0) +
    (Number(laborCost) || 0) +
    (Number(connectionFee) || 0);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!contractNumber.trim()) {
        MessageToastCustom(
          'error',
          'Campo requerido',
          'Ingrese el número de contrato.'
        );
        return;
      }
      if (!connectionFee || Number(connectionFee) < 0) {
        MessageToastCustom(
          'error',
          'Campo requerido',
          'Ingrese la tarifa de conexión.'
        );
        return;
      }

      const parsedTariffId = tariffId ? Number(tariffId) : undefined;
      const validTariffId =
        parsedTariffId !== undefined &&
        Number.isFinite(parsedTariffId) &&
        parsedTariffId > 0
          ? parsedTariffId
          : undefined;

      setLoading(true);
      try {
        await resolvedDeps.generateContractUseCase.execute({
          solicitudId,
          contractNumber: contractNumber.trim(),
          materialCost: Number(materialCost) || 0,
          laborCost: Number(laborCost) || 0,
          connectionFee: Number(connectionFee),
          tariffId: validTariffId,
          generatorId
        });
        MessageToastCustom(
          'success',
          'Contrato Generado',
          'El contrato de servicio fue generado exitosamente.'
        );
        onSuccess();
        handleClose();
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          'Error',
          getErrorMessage(err, 'No se pudo generar el contrato.')
        );
      } finally {
        setLoading(false);
      }
    },
    [
      connectionFee,
      contractNumber,
      generatorId,
      handleClose,
      laborCost,
      materialCost,
      onSuccess,
      resolvedDeps,
      solicitudId,
      tariffId
    ]
  );

  return {
    state: {
      contractNumber,
      materialCost,
      laborCost,
      connectionFee,
      tariffId,
      resolvedTariff,
      categories,
      effectivePropertyUse,
      isTariffAutoResolved,
      loadingTariff,
      total,
      loading
    },
    setters: {
      setContractNumber,
      setMaterialCost,
      setLaborCost,
      setConnectionFee,
      setTariffId
    },
    handlers: {
      handleSubmit,
      handleClose
    }
  };
};
