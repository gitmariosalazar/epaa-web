import { apiClient } from '@/shared/infrastructure/api/client/ApiClient';
import type { HttpClientInterface } from '@/shared/infrastructure/api/interfaces/HttpClientInterface';
import type { ApiResponse } from '@/shared/infrastructure/api/response/ApiResponse';
import type { CategorizedDocumentDossier } from '../../domain/models/CategorizedDocumentDossier';
import type { DossierRepository } from '../../domain/repositories/DossierRepository';

/**
 * Infrastructure Adapter (SRP + DIP) — DossierRepositoryImpl
 *
 * Calls the dedicated categorized dossier endpoint:
 *   `GET /connection-documents/solicitud/:solicitudIdOrNumber/expediente`
 * Zero `any`.
 */
export class DossierRepositoryImpl implements DossierRepository {
  private readonly client: HttpClientInterface;

  constructor(client: HttpClientInterface = apiClient) {
    this.client = client;
  }

  async getCategorizedDossier(
    solicitudIdOrNumber: string
  ): Promise<CategorizedDocumentDossier> {
    const response = await this.client.get<
      ApiResponse<CategorizedDocumentDossier>
    >(
      `/connection-documents/solicitud/${encodeURIComponent(solicitudIdOrNumber)}/expediente`
    );

    const payload = response.data?.data;
    if (!payload) {
      throw new Error(
        'No se recibió información del expediente documental categorizado.'
      );
    }

    return payload;
  }
}
