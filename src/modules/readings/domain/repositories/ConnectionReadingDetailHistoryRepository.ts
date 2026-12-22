import type {
  ConnectionReadingDetail,
  ConnectionReadingDetailHistoryQuery
} from '../models/ConnectionReadingDetailHistory';

/**
 * Domain Repository Port (ISP + DIP)
 *
 * Defines the contract for retrieving the detailed reading history of a
 * connection within a YYYY-MM month range.
 */
export interface ConnectionReadingDetailHistoryRepository {
  getConnectionReadingDetailHistory(
    query: ConnectionReadingDetailHistoryQuery
  ): Promise<ConnectionReadingDetail[]>;
}
