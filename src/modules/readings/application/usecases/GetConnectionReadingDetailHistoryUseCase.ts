import {
  validateConnectionReadingDetailHistoryQuery,
  type ConnectionReadingDetail,
  type ConnectionReadingDetailHistoryQuery
} from '../../domain/models/ConnectionReadingDetailHistory';
import type { ConnectionReadingDetailHistoryRepository } from '../../domain/repositories/ConnectionReadingDetailHistoryRepository';

/**
 * GetConnectionReadingDetailHistoryUseCase — Application Layer (SRP + DIP)
 *
 * Validates domain query invariants (cadastralKey, YYYY-MM range, fromMonth <= toMonth)
 * before delegating execution to the abstracted repository port.
 */
export class GetConnectionReadingDetailHistoryUseCase {
  private readonly repository: ConnectionReadingDetailHistoryRepository;

  constructor(repository: ConnectionReadingDetailHistoryRepository) {
    this.repository = repository;
  }

  async execute(
    query: ConnectionReadingDetailHistoryQuery
  ): Promise<ConnectionReadingDetail[]> {
    const validation = validateConnectionReadingDetailHistoryQuery(query);

    if (!validation.isValid) {
      throw new Error(
        validation.error ??
          'Los parámetros de búsqueda del historial de lecturas son inválidos.'
      );
    }

    return this.repository.getConnectionReadingDetailHistory(
      validation.normalized
    );
  }
}
