import type {
  ValidateOwnerChangeDocumentsRequestDto,
  ValidateOwnerChangeDocumentsResponseDto,
} from '../../domain/dto/owner-process.dto';
import type { OwnerProcessRepository } from '../../domain/repositories/OwnerProcessRepository';

export class ValidateOwnerChangeDocumentsUseCase {
  private readonly repository: OwnerProcessRepository;

  constructor(repository: OwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(
    requestId: string,
    dto: ValidateOwnerChangeDocumentsRequestDto,
  ): Promise<ValidateOwnerChangeDocumentsResponseDto> {
    if (!requestId.trim()) {
      throw new Error('El identificador de solicitud es obligatorio.');
    }
    if (!dto.decisions.length) {
      throw new Error('Debe seleccionar al menos una decisión documental.');
    }
    for (const decision of dto.decisions) {
      if (
        decision.validationStatus === 'RECHAZADO' &&
        !decision.observation?.trim()
      ) {
        throw new Error(
          'Todo documento marcado como RECHAZADO requiere una observación obligatoria.',
        );
      }
    }
    return this.repository.validateDocuments(requestId, dto);
  }
}
