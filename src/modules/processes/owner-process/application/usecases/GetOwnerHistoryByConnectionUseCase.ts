import type { OwnerHistoryEntryResponseDto } from '../../domain/dto/owner-process.dto';
import type { OwnerProcessRepository } from '../../domain/repositories/OwnerProcessRepository';

export class GetOwnerHistoryByConnectionUseCase {
  private readonly repository: OwnerProcessRepository;

  constructor(repository: OwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(connectionId: string): Promise<OwnerHistoryEntryResponseDto[]> {
    if (!connectionId.trim()) {
      throw new Error('Debe ingresar el código de la acometida.');
    }
    return this.repository.getHistoryByConnection(connectionId.trim());
  }
}
