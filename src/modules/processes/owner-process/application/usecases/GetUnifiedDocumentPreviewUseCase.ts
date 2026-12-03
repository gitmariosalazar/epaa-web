import type {
  OwnerClientLookupResultDto,
  OwnerPersonType,
  UnifiedDocumentPreviewResponseDto,
} from '../../domain/dto/owner-process.dto';
import type { OwnerProcessRepository } from '../../domain/repositories/OwnerProcessRepository';

export class GetUnifiedDocumentPreviewUseCase {
  private readonly repository: OwnerProcessRepository;

  constructor(repository: OwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(
    documentId: string,
  ): Promise<UnifiedDocumentPreviewResponseDto> {
    if (!documentId.trim()) {
      throw new Error('El identificador del documento es obligatorio.');
    }
    return this.repository.getUnifiedDocumentPreview(documentId.trim());
  }
}

export class LookupOwnerClientUseCase {
  private readonly repository: OwnerProcessRepository;

  constructor(repository: OwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(
    identification: string,
    personType: OwnerPersonType,
  ): Promise<OwnerClientLookupResultDto | null> {
    if (!identification.trim()) return null;
    return this.repository.lookupClientByIdentification(
      identification.trim(),
      personType,
    );
  }
}
