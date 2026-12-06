import type { OwnerConnectionOptionDto } from '../../domain/dto/owner-process.dto';
import type { OwnerProcessRepository } from '../../domain/repositories/OwnerProcessRepository';

export class FindConnectionsForOwnerUseCase {
  private readonly repository: OwnerProcessRepository;

  constructor(repository: OwnerProcessRepository) {
    this.repository = repository;
  }

  execute(query: string): Promise<OwnerConnectionOptionDto[]> {
    const cleaned = query.trim();
    if (!cleaned) return Promise.resolve([]);
    return this.repository.findConnectionsByQuery(cleaned);
  }
}
