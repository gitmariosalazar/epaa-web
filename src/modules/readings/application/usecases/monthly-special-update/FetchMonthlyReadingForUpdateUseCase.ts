import type {
  MonthlyReadingFetchResult,
  MonthlySpecialReadingQuery
} from '../../../domain/models/MonthlySpecialReading';
import type { ReadingHistory } from '../../../domain/models/ReadingHistory';
import type { ReadingInfo } from '../../../domain/models/ReadingInfoResponse';

/**
 * Dependency Inversion Principle (DIP) & Interface Segregation Principle (ISP):
 * Minimal ports required by this Use Case. Does not depend on concrete
 * HTTP repositories or React Contexts.
 */
export interface MonthlyReadingInfoReader {
  findReadingInfoForUpdated(
    cadastralKey: string,
    yearAndMonth?: string
  ): Promise<ReadingInfo[]>;
}

export interface MonthlyReadingHistoryReader {
  execute(
    cadastralKey: string,
    limit: number,
    offset: number
  ): Promise<ReadingHistory[]>;
}

const HISTORY_LIMIT = 24;

const SPANISH_MONTH_TO_NUMBER: Record<string, number> = {
  ENERO: 1,
  FEBRERO: 2,
  MARZO: 3,
  ABRIL: 4,
  MAYO: 5,
  JUNIO: 6,
  JULIO: 7,
  AGOSTO: 8,
  SEPTIEMBRE: 9,
  OCTUBRE: 10,
  NOVIEMBRE: 11,
  DICIEMBRE: 12
};

function toYearMonth(item: ReadingHistory): string | null {
  if (!item.readingYear || !item.readingMonth) return null;
  const raw = item.readingMonth.trim().toUpperCase();
  const monthNum =
    SPANISH_MONTH_TO_NUMBER[raw] || Number.parseInt(raw, 10) || 0;
  if (monthNum < 1 || monthNum > 12) return null;
  return `${item.readingYear}-${String(monthNum).padStart(2, '0')}`;
}

function normalizeMonthReading(value: string | null | undefined): string {
  if (!value) return '';
  return value.trim().substring(0, 7);
}

/**
 * FetchMonthlyReadingForUpdateUseCase
 *
 * Layer: Application (Clean Architecture)
 * SOLID:
 *  - SRP: Strictly retrieves the reading for a specific (cadastralKey, yearAndMonth)
 *         along with the connection's reading history.
 *  - Safety Guarantee: NEVER silently falls back to another month's reading when
 *         the requested month has no reading, preventing accidental edits to the wrong cycle.
 */
export class FetchMonthlyReadingForUpdateUseCase {
  private readonly readingInfoReader: MonthlyReadingInfoReader;
  private readonly readingHistoryReader: MonthlyReadingHistoryReader;

  constructor(
    readingInfoReader: MonthlyReadingInfoReader,
    readingHistoryReader: MonthlyReadingHistoryReader
  ) {
    this.readingInfoReader = readingInfoReader;
    this.readingHistoryReader = readingHistoryReader;
  }

  async execute(
    query: MonthlySpecialReadingQuery
  ): Promise<MonthlyReadingFetchResult> {
    const cleanKey = query.cadastralKey.trim();
    const cleanMonth = query.yearAndMonth.trim().substring(0, 7);

    const [infoSettled, historySettled] = await Promise.allSettled([
      this.readingInfoReader.findReadingInfoForUpdated(cleanKey, cleanMonth),
      this.readingHistoryReader.execute(cleanKey, HISTORY_LIMIT, 0)
    ]);

    const readingHistory: ReadingHistory[] =
      historySettled.status === 'fulfilled' && Array.isArray(historySettled.value)
        ? historySettled.value
        : [];

    const historyMatch = readingHistory.find(
      (h) => toYearMonth(h) === cleanMonth
    );

    if (
      infoSettled.status === 'fulfilled' &&
      Array.isArray(infoSettled.value) &&
      infoSettled.value.length > 0
    ) {
      const rawList = infoSettled.value;
      const exactIndex = rawList.findIndex(
        (item) => normalizeMonthReading(item.monthReading) === cleanMonth
      );

      // Case 1: Backend returned the exact requested month in the array
      if (exactIndex !== -1) {
        const ordered =
          exactIndex === 0
            ? rawList
            : [
                rawList[exactIndex],
                ...rawList.filter((_, idx) => idx !== exactIndex)
              ];
        return {
          readingInfo: ordered,
          readingHistory,
          foundForSelectedMonth: true,
          errorMessage: null
        };
      }

      // Case 2: Backend returned connection info for a different month,
      // but readingHistory confirms the requested month exists -> bind exact readingId & values.
      if (historyMatch) {
        const template = rawList[0];
        const reconciledReading: ReadingInfo = {
          ...template,
          readingId: historyMatch.readingId,
          previousReading: historyMatch.previousReading,
          currentReading: historyMatch.currentReading,
          readingValue: historyMatch.readingValue,
          readingDate: historyMatch.readingDate
            ? new Date(historyMatch.readingDate).toISOString()
            : template.readingDate,
          monthReading: cleanMonth
        };
        return {
          readingInfo: [reconciledReading, ...rawList.slice(1)],
          readingHistory,
          foundForSelectedMonth: true,
          errorMessage: null
        };
      }

      // Case 3: Returned reading does not match requested month and history has no record for it
      if (
        rawList[0].monthReading &&
        normalizeMonthReading(rawList[0].monthReading) !== cleanMonth
      ) {
        return {
          readingInfo: [],
          readingHistory,
          foundForSelectedMonth: false,
          errorMessage: null
        };
      }

      return {
        readingInfo: [
          {
            ...rawList[0],
            monthReading: cleanMonth
          },
          ...rawList.slice(1)
        ],
        readingHistory,
        foundForSelectedMonth: true,
        errorMessage: null
      };
    }

    if (infoSettled.status === 'rejected') {
      const reason = infoSettled.reason as {
        status?: number;
        message?: string;
        data?: { message?: string | string[] };
        response?: { status?: number; data?: { message?: string | string[] } };
      };

      const statusCode = reason?.status ?? reason?.response?.status;
      const rawMsg =
        reason?.data?.message ??
        reason?.response?.data?.message ??
        reason?.message;
      const normalizedMsg = Array.isArray(rawMsg)
        ? rawMsg[0]
        : rawMsg || 'Error al obtener la lectura para el mes seleccionado.';

      return {
        readingInfo: [],
        readingHistory,
        foundForSelectedMonth: false,
        errorMessage: statusCode === 404 ? null : normalizedMsg,
        statusCode
      };
    }

    return {
      readingInfo: [],
      readingHistory,
      foundForSelectedMonth: false,
      errorMessage: null
    };
  }
}
