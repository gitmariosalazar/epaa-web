import type {
  SubmitOwnerChangeRequestDto,
  SubmitOwnerChangeResponseDto,
} from '../../domain/dto/owner-process.dto';
import type { OwnerProcessRepository } from '../../domain/repositories/OwnerProcessRepository';

export class SubmitOwnerChangeRequestUseCase {
  private readonly repository: OwnerProcessRepository;

  constructor(repository: OwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(
    dto: SubmitOwnerChangeRequestDto,
  ): Promise<SubmitOwnerChangeResponseDto> {
    if (!dto.connectionId.trim()) {
      throw new Error('Debe especificar el código de acometida.');
    }
    if (!dto.newClientId.trim()) {
      throw new Error('Debe especificar la cédula o RUC del nuevo titular.');
    }
    return this.repository.submitRequest(dto);
  }
}
