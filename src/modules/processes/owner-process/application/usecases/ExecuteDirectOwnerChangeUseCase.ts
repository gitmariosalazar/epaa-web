import type {
  ExecuteDirectOwnerChangeRequestDto,
  OwnerHistoryEntryResponseDto,
} from '../../domain/dto/owner-process.dto';
import type { OwnerProcessRepository } from '../../domain/repositories/OwnerProcessRepository';

export class ExecuteDirectOwnerChangeUseCase {
  private readonly repository: OwnerProcessRepository;

  constructor(repository: OwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(
    dto: ExecuteDirectOwnerChangeRequestDto,
  ): Promise<OwnerHistoryEntryResponseDto> {
    if (!dto.connectionId.trim()) {
      throw new Error('Debe especificar el código de acometida.');
    }
    if (!dto.newClientId.trim()) {
      throw new Error('Debe especificar la cédula o RUC del nuevo titular.');
    }
    if (
      dto.cutoffReading !== undefined &&
      dto.cutoffReading !== null &&
      dto.cutoffReading < 0
    ) {
      throw new Error('La lectura de corte debe ser mayor o igual a 0.');
    }
    return this.repository.executeDirectChange(dto);
  }
}
