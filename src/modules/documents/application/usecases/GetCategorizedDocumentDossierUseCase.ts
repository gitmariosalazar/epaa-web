import type { CategorizedDocumentDossier } from '../../domain/models/CategorizedDocumentDossier';
import type { DossierRepository } from '../../domain/repositories/DossierRepository';

/**
 * Application Use Case (SRP + DIP) — GetCategorizedDocumentDossierUseCase
 *
 * Loads the complete categorized document dossier for a solicitud through the
 * `DossierRepository` abstraction. Zero `any`.
 */
export class GetCategorizedDocumentDossierUseCase {
  private readonly repository: DossierRepository;

  constructor(repository: DossierRepository) {
    this.repository = repository;
  }

  async execute(
    solicitudIdOrNumber: string
  ): Promise<CategorizedDocumentDossier> {
    const normalized = solicitudIdOrNumber?.trim();
    if (!normalized) {
      throw new Error('El identificador o número de solicitud es requerido.');
    }
    return await this.repository.getCategorizedDossier(normalized);
  }
}
