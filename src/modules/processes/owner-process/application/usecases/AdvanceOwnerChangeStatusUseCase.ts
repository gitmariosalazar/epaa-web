import type {
  AdvanceOwnerChangeStatusRequestDto,
  AdvanceOwnerChangeStatusResponseDto,
} from '../../domain/dto/owner-process.dto';
import type { OwnerProcessRepository } from '../../domain/repositories/OwnerProcessRepository';

export class AdvanceOwnerChangeStatusUseCase {
  private readonly repository: OwnerProcessRepository;

  constructor(repository: OwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(
    requestId: string,
    dto: AdvanceOwnerChangeStatusRequestDto,
  ): Promise<AdvanceOwnerChangeStatusResponseDto> {
    if (!requestId.trim()) {
      throw new Error('El identificador de solicitud es obligatorio.');
    }
    if (
      dto.cutoffReading !== undefined &&
      dto.cutoffReading !== null &&
      dto.cutoffReading < 0
    ) {
      throw new Error('La lectura de corte no puede ser negativa.');
    }
    return this.repository.advanceStatus(requestId, dto);
  }
}
