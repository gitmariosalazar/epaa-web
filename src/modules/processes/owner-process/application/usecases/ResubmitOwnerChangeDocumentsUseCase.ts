import type {
  ResubmitOwnerChangeDocumentsRequestDto,
  ResubmitOwnerChangeDocumentsResponseDto,
} from '../../domain/dto/owner-process.dto';
import type { OwnerProcessRepository } from '../../domain/repositories/OwnerProcessRepository';

export class ResubmitOwnerChangeDocumentsUseCase {
  private readonly repository: OwnerProcessRepository;

  constructor(repository: OwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(
    requestId: string,
    dto: ResubmitOwnerChangeDocumentsRequestDto,
  ): Promise<ResubmitOwnerChangeDocumentsResponseDto> {
    if (!requestId.trim()) {
      throw new Error('El identificador de solicitud es obligatorio.');
    }
    if (!dto.items.length) {
      throw new Error(
        'Debe adjuntar al menos un archivo corregido para subsanar.',
      );
    }
    return this.repository.resubmitDocuments(requestId, dto);
  }
}
