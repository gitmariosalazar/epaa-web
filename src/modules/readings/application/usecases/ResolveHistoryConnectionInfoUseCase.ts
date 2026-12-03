import type { ReadingHistory } from '../../domain/models/ReadingHistory';
import type { ReadingInfo } from '../../domain/models/ReadingInfoResponse';

export interface HistoryConnectionInfo {
  cadastralKey: string;
  meterNumber: string;
  clientId: string;
  clientName: string;
}

export interface ResolveHistoryConnectionInfoParams {
  history?: ReadingHistory[] | null;
  readingInfo?: ReadingInfo | null;
  fallbackCadastralKey?: string | null;
}

/**
 * ResolveHistoryConnectionInfoUseCase
 *
 * Layer: Application (Clean Architecture)
 * SOLID:
 *  - SRP: Safely resolves the connection header metadata displayed in ReadingHistoryTable
 *    regardless of whether the connection already has historical readings or only an initial reading.
 *  - DIP: Depends exclusively on Domain interfaces (`ReadingHistory`, `ReadingInfo`).
 */
export const resolveHistoryConnectionInfo = ({
  history,
  readingInfo,
  fallbackCadastralKey
}: ResolveHistoryConnectionInfoParams): HistoryConnectionInfo => {
  const latestHistory =
    Array.isArray(history) && history.length > 0 ? history[0] : null;
  const info = readingInfo ?? null;

  return {
    cadastralKey:
      latestHistory?.connectionId ||
      info?.cadastralKey ||
      fallbackCadastralKey ||
      '---',
    meterNumber:
      latestHistory?.meterNumber ||
      info?.meterNumber ||
      '---',
    clientId:
      latestHistory?.cardId ||
      info?.cardId ||
      '',
    clientName:
      latestHistory?.clientName ||
      info?.clientName ||
      ''
  };
};
