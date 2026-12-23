import type { CategorizedDocumentDossier } from '../models/CategorizedDocumentDossier';

/**
 * ISP Read-Only Port — DossierRepository
 *
 * Segregated from binary preview/download `DocumentRepository` so dossier
 * querying evolves independently (DIP + ISP). Zero `any`.
 */
export interface DossierRepository {
  getCategorizedDossier(
    solicitudIdOrNumber: string
  ): Promise<CategorizedDocumentDossier>;
}
