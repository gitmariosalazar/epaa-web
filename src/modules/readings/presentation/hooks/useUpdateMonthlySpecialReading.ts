import { useCallback, useMemo, useState } from 'react';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import type { UpdateSpecialReadingRequest } from '../../domain/dto/request/UpdateSpecialReadingRequest';
import type { ReadingHistory } from '../../domain/models/ReadingHistory';
import type { ReadingInfo } from '../../domain/models/ReadingInfoResponse';
import { formatReadingMonth } from '../../application/usecases/CheckReadingMonthUseCase';
import { FetchMonthlyReadingForUpdateUseCase } from '../../application/usecases/monthly-special-update/FetchMonthlyReadingForUpdateUseCase';
import { ValidateMonthlySpecialReadingUseCase } from '../../application/usecases/monthly-special-update/ValidateMonthlySpecialReadingUseCase';
import { useReadingsContext } from '../context/ReadingsContext';

/**
 * useUpdateMonthlySpecialReading
 *
 * Layer: Presentation (ViewModel Hook - Clean Architecture)
 * SOLID:
 *  - SRP: Orchestrates UI state & side effects exclusively for monthly special reading updates.
 *  - DIP: Injects abstract use cases from ReadingsContext into Application UseCases.
 *  - Isolation: Completely decoupled from `useUpdateSpecialReading` so existing flows are untouched.
 */
export const useUpdateMonthlySpecialReading = () => {
  const {
    updateSpecialReadingUseCase,
    getReadingInfoUseCase,
    getReadingHistoryUseCase
  } = useReadingsContext();

  const fetchMonthlyReadingUseCase = useMemo(
    () =>
      new FetchMonthlyReadingForUpdateUseCase(
        getReadingInfoUseCase,
        getReadingHistoryUseCase
      ),
    [getReadingInfoUseCase, getReadingHistoryUseCase]
  );

  const validateMonthlyReadingUseCase = useMemo(
    () => new ValidateMonthlySpecialReadingUseCase(),
    []
  );

  const [isLoadingInfo, setIsLoadingInfo] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [readingInfo, setReadingInfo] = useState<ReadingInfo[]>([]);
  const [readingHistory, setReadingHistory] = useState<ReadingHistory[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [lastSearchedKey, setLastSearchedKey] = useState<string>('');
  const [lastSearchedMonth, setLastSearchedMonth] = useState<string>('');

  const fetchMonthlyReadingData = useCallback(
    async (cadastralKey: string, yearAndMonth: string) => {
      const queryValidation = validateMonthlyReadingUseCase.validateSearchQuery(
        cadastralKey,
        yearAndMonth
      );

      if (!queryValidation.isValid) {
        MessageToastCustom(
          'warning',
          queryValidation.errorMessage || 'Datos de búsqueda inválidos.',
          queryValidation.errorTitle || 'Validación',
          { position: 'top-right' }
        );
        return false;
      }

      const cleanKey = cadastralKey.trim();
      const cleanMonth = yearAndMonth.trim().substring(0, 7);

      setIsLoadingInfo(true);
      setIsLoadingHistory(true);
      setError(null);
      setReadingInfo([]);
      setHasSearched(true);
      setLastSearchedKey(cleanKey);
      setLastSearchedMonth(cleanMonth);

      try {
        const result = await fetchMonthlyReadingUseCase.execute({
          cadastralKey: cleanKey,
          yearAndMonth: cleanMonth
        });

        setReadingHistory(result.readingHistory);
        setIsLoadingHistory(false);

        if (result.foundForSelectedMonth && result.readingInfo.length > 0) {
          setReadingInfo(result.readingInfo);
          return true;
        }

        setReadingInfo([]);

        if (result.errorMessage) {
          setError(result.errorMessage);
          MessageToastCustom('error', result.errorMessage, 'Error', {
            position: 'top-right'
          });
        } else {
          const readableMonth = formatReadingMonth(cleanMonth);
          MessageToastCustom(
            'warning',
            `No existe una lectura registrada para la clave ${cleanKey.toUpperCase()} en ${readableMonth}.`,
            'Sin lectura en el mes seleccionado',
            { position: 'top-right' }
          );
        }

        return false;
      } finally {
        setIsLoadingInfo(false);
        setIsLoadingHistory(false);
      }
    },
    [fetchMonthlyReadingUseCase, validateMonthlyReadingUseCase]
  );

  const submitMonthlySpecialReading = useCallback(
    async (readingId: number, request: UpdateSpecialReadingRequest) => {
      setIsSubmitting(true);
      try {
        const result = await updateSpecialReadingUseCase.execute(
          readingId,
          request
        );
        MessageToastCustom(
          'success',
          'La lectura del mes seleccionado fue actualizada correctamente.',
          'Actualización exitosa',
          { position: 'top-right' }
        );
        return result ?? true;
      } catch (err: any) {
        console.error('Error updating monthly special reading:', err);

        const errorData = err?.response?.data ?? err?.data;
        let errorMessage = 'Error al actualizar la lectura del mes seleccionado.';

        if (errorData?.message) {
          errorMessage = Array.isArray(errorData.message)
            ? errorData.message[0]
            : errorData.message;
        } else if (err?.message) {
          errorMessage = err.message;
        }

        MessageToastCustom('error', errorMessage, 'Error', {
          position: 'top-right'
        });
        return null;
      } finally {
        setIsSubmitting(false);
      }
    },
    [updateSpecialReadingUseCase]
  );

  const clearData = useCallback(() => {
    setReadingInfo([]);
    setReadingHistory([]);
    setError(null);
    setHasSearched(false);
    setLastSearchedKey('');
    setLastSearchedMonth('');
  }, []);

  return {
    isLoadingInfo,
    isLoadingHistory,
    isSubmitting,
    readingInfo,
    readingHistory,
    error,
    hasSearched,
    lastSearchedKey,
    lastSearchedMonth,
    validateMonthlyReadingUseCase,
    fetchMonthlyReadingData,
    submitMonthlySpecialReading,
    clearData
  };
};

export default useUpdateMonthlySpecialReading;
