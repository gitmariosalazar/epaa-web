import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import type { PhotoInputDto } from '../../domain/dto/request/UpdateSpecialReadingRequest';
import type { ReadingInfo } from '../../domain/models/ReadingInfoResponse';
import {
  checkReadingIsCurrentMonth,
  formatReadingMonth
} from '../../application/usecases/CheckReadingMonthUseCase';
import { FetchMonthlyReadingForUpdateUseCase } from '../../application/usecases/monthly-special-update/FetchMonthlyReadingForUpdateUseCase';
import { ValidateMonthlySpecialReadingUseCase } from '../../application/usecases/monthly-special-update/ValidateMonthlySpecialReadingUseCase';
import { useReadingsContext } from '../context/ReadingsContext';

export interface MonthlySpecialReadingEditTarget {
  /** Identificador exacto de la lectura a editar (si ya se conoce) */
  readingId?: number | null;
  /** Clave catastral / acometida_id */
  cadastralKey: string;
  /** Mes exacto en formato YYYY-MM */
  yearAndMonth: string;
  /** Datos opcionales de encabezado mientras carga */
  clientName?: string | null;
  cardId?: string | null;
}

export interface UseUpdateMonthlySpecialReadingModalParams {
  isOpen: boolean;
  target: MonthlySpecialReadingEditTarget | null;
  isAuthorized: boolean;
  onSuccess?: () => void;
}

/**
 * useUpdateMonthlySpecialReadingModal
 *
 * Completely independent Presentation ViewModel Hook for editing a single,
 * fixed-month reading inside a Modal.
 *
 * Clean Architecture & SOLID:
 * - SRP: Manages modal-scoped loading, form state, validation, and confirmation
 *        without coupling to `UpdateMonthlySpecialReadingPage` or router state.
 * - DIP: Consumes abstract use cases from `ReadingsContext` and pure
 *        Application UseCases (`FetchMonthlyReadingForUpdateUseCase`,
 *        `ValidateMonthlySpecialReadingUseCase`).
 */
export const useUpdateMonthlySpecialReadingModal = ({
  isOpen,
  target,
  isAuthorized,
  onSuccess
}: UseUpdateMonthlySpecialReadingModalParams) => {
  const {
    updateSpecialReadingUseCase,
    getReadingInfoUseCase,
    getReadingHistoryUseCase
  } = useReadingsContext();

  const fetchUseCase = useMemo(
    () =>
      new FetchMonthlyReadingForUpdateUseCase(
        getReadingInfoUseCase,
        getReadingHistoryUseCase
      ),
    [getReadingInfoUseCase, getReadingHistoryUseCase]
  );

  const validateUseCase = useMemo(
    () => new ValidateMonthlySpecialReadingUseCase(),
    []
  );

  const [readingInfo, setReadingInfo] = useState<ReadingInfo[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFoundForMonth, setNotFoundForMonth] = useState(false);

  // Editable fields
  const [currentReadingId, setCurrentReadingId] = useState<number | null>(null);
  const [previousReadingInput, setPreviousReadingInput] = useState<number | ''>(
    ''
  );
  const [currentReadingInput, setCurrentReadingInput] = useState<number | ''>(
    ''
  );
  const [tipoAjusteId, setTipoAjusteId] = useState<number | ''>('');
  const [observationInput, setObservationInput] = useState('');
  const [photosInput, setPhotosInput] = useState<PhotoInputDto[]>([]);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

  const requestSeqRef = useRef(0);

  const resetAllState = useCallback(() => {
    setReadingInfo([]);
    setError(null);
    setNotFoundForMonth(false);
    setCurrentReadingId(null);
    setPreviousReadingInput('');
    setCurrentReadingInput('');
    setTipoAjusteId('');
    setObservationInput('');
    setPhotosInput([]);
    setIsConfirmModalOpen(false);
  }, []);

  const loadTargetReading = useCallback(
    async (editTarget: MonthlySpecialReadingEditTarget) => {
      const cleanKey = editTarget.cadastralKey.trim();
      const cleanMonth = editTarget.yearAndMonth.trim().substring(0, 7);

      const queryValidation = validateUseCase.validateSearchQuery(
        cleanKey,
        cleanMonth
      );
      if (!queryValidation.isValid) {
        setError(
          queryValidation.errorMessage || 'Parámetros de consulta inválidos.'
        );
        return;
      }

      const seq = ++requestSeqRef.current;
      setIsLoading(true);
      setError(null);
      setNotFoundForMonth(false);
      setReadingInfo([]);
      setTipoAjusteId('');
      setObservationInput('');
      setPhotosInput([]);
      setIsConfirmModalOpen(false);

      try {
        const result = await fetchUseCase.execute({
          cadastralKey: cleanKey,
          yearAndMonth: cleanMonth
        });

        if (seq !== requestSeqRef.current) return;

        if (result.foundForSelectedMonth && result.readingInfo.length > 0) {
          const primary = result.readingInfo[0];
          const resolvedId = editTarget.readingId ?? primary.readingId ?? null;

          const reconciledPrimary: ReadingInfo = {
            ...primary,
            readingId: resolvedId ?? primary.readingId,
            monthReading: cleanMonth
          };

          setReadingInfo([reconciledPrimary, ...result.readingInfo.slice(1)]);
          setCurrentReadingId(resolvedId);
          setCurrentReadingInput(
            reconciledPrimary.currentReading !== null &&
              reconciledPrimary.currentReading !== undefined
              ? reconciledPrimary.currentReading
              : ''
          );
          setPreviousReadingInput(
            reconciledPrimary.previousReading !== null &&
              reconciledPrimary.previousReading !== undefined
              ? reconciledPrimary.previousReading
              : ''
          );
          return;
        }

        if (result.errorMessage) {
          setError(result.errorMessage);
        } else {
          setNotFoundForMonth(true);
        }
      } catch (err: unknown) {
        if (seq !== requestSeqRef.current) return;
        const message =
          err instanceof Error
            ? err.message
            : 'No se pudo cargar la lectura del mes seleccionado.';
        setError(message);
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    [fetchUseCase, validateUseCase]
  );

  // Hydrate when modal opens and elevated token is unlocked
  useEffect(() => {
    if (!isOpen || !target) {
      requestSeqRef.current += 1;
      let cancelled = false;
      const cleanup = async () => {
        await Promise.resolve();
        if (!cancelled) resetAllState();
      };
      void cleanup();
      return () => {
        cancelled = true;
      };
    }

    if (!isAuthorized) return;

    let cancelled = false;
    const startLoad = async () => {
      await Promise.resolve();
      if (!cancelled) {
        await loadTargetReading(target);
      }
    };
    void startLoad();

    return () => {
      cancelled = true;
    };
  }, [isOpen, target, isAuthorized, loadTargetReading, resetAllState]);

  const activeReading = readingInfo.length > 0 ? readingInfo[0] : null;

  // Keep ReadingSummaryCards reactive when previousReadingInput changes
  const summaryReadingInfo = useMemo(() => {
    if (readingInfo.length === 0 || previousReadingInput === '') {
      return readingInfo;
    }
    return [
      {
        ...readingInfo[0],
        previousReading: Number(previousReadingInput)
      },
      ...readingInfo.slice(1)
    ];
  }, [readingInfo, previousReadingInput]);

  const normalizedMonth = target?.yearAndMonth?.trim().substring(0, 7) ?? '';

  const periodLabel = useMemo(
    () => formatReadingMonth(activeReading?.monthReading || normalizedMonth),
    [activeReading?.monthReading, normalizedMonth]
  );

  const isCurrentMonth = useMemo(() => {
    const month = activeReading?.monthReading || normalizedMonth;
    return month ? checkReadingIsCurrentMonth(month) : true;
  }, [activeReading?.monthReading, normalizedMonth]);

  const canSave = Boolean(
    isAuthorized && activeReading && activeReading.permitReading && !isLoading
  );

  const requestSaveConfirmation = useCallback(() => {
    const validation = validateUseCase.validateBeforeSubmit(activeReading, {
      currentReadingId,
      previousReading: previousReadingInput,
      currentReading: currentReadingInput,
      tipoAjusteId,
      justificacion: observationInput,
      photos: photosInput
    });

    if (!validation.isValid) {
      MessageToastCustom(
        'warning',
        validation.errorMessage || 'Verifique los datos obligatorios.',
        validation.errorTitle || 'Validación',
        { position: 'top-right' }
      );
      return;
    }

    const resolvedReadingId = currentReadingId || activeReading!.readingId;
    setCurrentReadingId(resolvedReadingId);
    setIsConfirmModalOpen(true);
  }, [
    validateUseCase,
    activeReading,
    currentReadingId,
    previousReadingInput,
    currentReadingInput,
    tipoAjusteId,
    observationInput,
    photosInput
  ]);

  const confirmUpdate = useCallback(async () => {
    if (!activeReading || !target) return;
    const readingIdToUpdate = currentReadingId || activeReading.readingId;
    if (!readingIdToUpdate) return;

    const payload = validateUseCase.buildRequest(
      activeReading,
      {
        currentReadingId: readingIdToUpdate,
        previousReading: previousReadingInput,
        currentReading: currentReadingInput,
        tipoAjusteId,
        justificacion: observationInput,
        photos: photosInput
      },
      normalizedMonth
    );

    setIsSubmitting(true);
    try {
      await updateSpecialReadingUseCase.execute(readingIdToUpdate, payload);
      setIsConfirmModalOpen(false);
      MessageToastCustom(
        'success',
        `La lectura de ${periodLabel} fue actualizada correctamente.`,
        'Actualización exitosa',
        { position: 'top-right' }
      );
      onSuccess?.();
    } catch (err: unknown) {
      const maybeAxios = err as {
        response?: { data?: { message?: string | string[] } };
        data?: { message?: string | string[] };
        message?: string;
      };
      const errorData = maybeAxios?.response?.data ?? maybeAxios?.data;
      let errorMessage = 'Error al actualizar la lectura del mes seleccionado.';

      if (errorData?.message) {
        errorMessage = Array.isArray(errorData.message)
          ? errorData.message[0]
          : errorData.message;
      } else if (maybeAxios?.message) {
        errorMessage = maybeAxios.message;
      }

      MessageToastCustom('error', errorMessage, 'Error al guardar', {
        position: 'top-right'
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [
    activeReading,
    target,
    currentReadingId,
    validateUseCase,
    previousReadingInput,
    currentReadingInput,
    tipoAjusteId,
    observationInput,
    photosInput,
    normalizedMonth,
    updateSpecialReadingUseCase,
    periodLabel,
    onSuccess
  ]);

  const closeConfirmModal = useCallback(() => {
    if (!isSubmitting) setIsConfirmModalOpen(false);
  }, [isSubmitting]);

  const reloadTarget = useCallback(() => {
    if (target && isAuthorized) {
      void loadTargetReading(target);
    }
  }, [target, isAuthorized, loadTargetReading]);

  return {
    readingInfo,
    summaryReadingInfo,
    activeReading,
    isLoading,
    isSubmitting,
    error,
    notFoundForMonth,
    periodLabel,
    normalizedMonth,
    isCurrentMonth,
    canSave,
    previousReadingInput,
    setPreviousReadingInput,
    currentReadingInput,
    setCurrentReadingInput,
    tipoAjusteId,
    setTipoAjusteId,
    observationInput,
    setObservationInput,
    photosInput,
    setPhotosInput,
    isConfirmModalOpen,
    requestSaveConfirmation,
    confirmUpdate,
    closeConfirmModal,
    reloadTarget
  };
};
