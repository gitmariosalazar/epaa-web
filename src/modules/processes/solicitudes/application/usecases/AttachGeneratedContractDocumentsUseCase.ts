import type {
  AttachGeneratedContractDocumentsDto,
  GeneratedContractResult,
  SolicitudRepository
} from '../../domain/repositories/SolicitudRepository';

/**
 * APPLICATION — AttachGeneratedContractDocumentsUseCase
 *
 * SRP: Stores the 2 official generated contract PDFs (Agua Potable EPAA-AA-FCO-07
 *      and Canalización EPAA-AA-FCO-08) on the newly generated contract so they
 *      remain ready for client & EPAA signature.
 * DIP: Depends solely on `SolicitudRepository`.
 */
export class AttachGeneratedContractDocumentsUseCase {
  private readonly repo: SolicitudRepository;

  constructor(repo: SolicitudRepository) {
    this.repo = repo;
  }

  execute(
    dto: AttachGeneratedContractDocumentsDto
  ): Promise<GeneratedContractResult> {
    return this.repo.attachGeneratedContractDocuments(dto);
  }
}
