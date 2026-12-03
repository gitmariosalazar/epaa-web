import type { CurrentOwnerResponseDto } from '../../domain/dto/owner-process.dto';
import type { OwnerProcessRepository } from '../../domain/repositories/OwnerProcessRepository';

export class GetCurrentOwnerUseCase {
  private readonly repository: OwnerProcessRepository;

  constructor(repository: OwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(connectionId: string): Promise<CurrentOwnerResponseDto> {
    if (!connectionId.trim()) {
      throw new Error('Debe ingresar el código o clave catastral de la acometida.');
    }
    return this.repository.getCurrentOwner(connectionId.trim());
  }
}
