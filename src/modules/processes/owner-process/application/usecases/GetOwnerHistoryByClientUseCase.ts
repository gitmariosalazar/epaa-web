import type { PaginatedOwnerHistoryResponseDto } from '../../domain/dto/owner-process.dto';
import type { OwnerProcessRepository } from '../../domain/repositories/OwnerProcessRepository';

export class GetOwnerHistoryByClientUseCase {
  private readonly repository: OwnerProcessRepository;

  constructor(repository: OwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(
    clientId: string,
    limit = 20,
    offset = 0,
  ): Promise<PaginatedOwnerHistoryResponseDto> {
    if (!clientId.trim()) {
      throw new Error('Debe ingresar la cédula o RUC del cliente.');
    }
    return this.repository.getHistoryByClient(clientId.trim(), limit, offset);
  }
}
