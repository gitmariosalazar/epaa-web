import type { OwnerChangeRequestResponseDto } from '../../domain/dto/owner-process.dto';
import type { OwnerProcessRepository } from '../../domain/repositories/OwnerProcessRepository';

export class GetOwnerChangeRequestDetailUseCase {
  private readonly repository: OwnerProcessRepository;

  constructor(repository: OwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(requestId: string): Promise<OwnerChangeRequestResponseDto> {
    if (!requestId.trim()) {
      throw new Error('El identificador de solicitud es obligatorio.');
    }
    return this.repository.getRequestDetail(requestId);
  }
}
