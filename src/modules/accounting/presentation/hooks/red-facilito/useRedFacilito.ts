import { useState, useCallback } from 'react';
import { useRedFacilitoContext } from '../../context/red-facilito/RedFacilitoContext';
import type {
  FacilitoDailyCollectionDetail,
  FacilitoDailyGroupedReport
} from '../../../domain/models/RedFacilito';

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof (error as { message: unknown }).message === 'string'
  ) {
    return (error as { message: string }).message;
  }
  return fallback;
}

export const useRedFacilito = () => {
  const context = useRedFacilitoContext();

  const [groupedReport, setGroupedReport] = useState<
    FacilitoDailyGroupedReport[]
  >([]);
  const [collectionDetail, setCollectionDetail] = useState<
    FacilitoDailyCollectionDetail[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const withLoading = useCallback(async (fn: () => Promise<void>) => {
    setIsLoading(true);
    setError(null);
    try {
      await fn();
    } catch (err: unknown) {
      setError(
        getErrorMessage(err, 'Error al consultar la recaudación de Red Facilito')
      );
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchGroupedReport = useCallback(
    (date: string) =>
      withLoading(async () => {
        const result = await context.getGroupedReportByDate.execute(date);
        setGroupedReport(Array.isArray(result) ? result : []);
      }),
    [context.getGroupedReportByDate, withLoading]
  );

  const fetchCollectionDetail = useCallback(
    (date: string) =>
      withLoading(async () => {
        const result =
          await context.getDailyCollectionDetailByDate.execute(date);
        setCollectionDetail(Array.isArray(result) ? result : []);
      }),
    [context.getDailyCollectionDetailByDate, withLoading]
  );

  return {
    groupedReport,
    collectionDetail,
    isLoading,
    error,
    fetchGroupedReport,
    fetchCollectionDetail
  };
};
