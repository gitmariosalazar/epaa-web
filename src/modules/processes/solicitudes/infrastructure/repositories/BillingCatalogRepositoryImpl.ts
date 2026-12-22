import { apiClient } from '@/shared/infrastructure/api/client/ApiClient';
import type { HttpClientInterface } from '@/shared/infrastructure/api/interfaces/HttpClientInterface';
import type { ApiResponse } from '@/shared/infrastructure/api/response/ApiResponse';
import type {
  BillingConceptOption,
  BillingEmissionPointOption,
  BillingTaxOption,
  InspectionBillingCatalogs
} from '../../domain/models/InspectionInvoicePreview';
import type { BillingCatalogRepository } from '../../domain/repositories/BillingCatalogRepository';

interface RawBillingCatalogsPayload {
  readonly sriTaxes?: readonly BillingTaxOption[];
  readonly billingConcepts?: readonly BillingConceptOption[];
  readonly sriEmissionPoints?: readonly BillingEmissionPointOption[];
}

export class BillingCatalogRepositoryImpl implements BillingCatalogRepository {
  private readonly client: HttpClientInterface;

  constructor(client: HttpClientInterface = apiClient) {
    this.client = client;
  }

  public async getActiveBillingCatalogs(): Promise<InspectionBillingCatalogs> {
    const response = await this.client.get<
      ApiResponse<RawBillingCatalogsPayload>
    >('/billing/catalogs/all?activeOnly=true');

    const payload = response.data?.data;

    const taxes: BillingTaxOption[] = (payload?.sriTaxes ?? []).map((tax) => ({
      sriTaxId: Number(tax.sriTaxId),
      code: String(tax.code),
      name: String(tax.name),
      percentage: Number(tax.percentage),
      isVat: Boolean(tax.isVat),
      isNonTaxable: Boolean(tax.isNonTaxable),
      isExempt: Boolean(tax.isExempt)
    }));

    const concepts: BillingConceptOption[] = (payload?.billingConcepts ?? [])
      .filter((concept) => concept.includeInInvoice !== false)
      .map((concept) => ({
        conceptId: Number(concept.conceptId),
        code: String(concept.code),
        name: String(concept.name),
        description: concept.description ?? null,
        category: String(concept.category),
        sriTaxId:
          concept.sriTaxId !== null && concept.sriTaxId !== undefined
            ? Number(concept.sriTaxId)
            : null,
        defaultUnitOfMeasure: concept.defaultUnitOfMeasure || 'SERVICIO',
        includeInInvoice: Boolean(concept.includeInInvoice)
      }));

    const emissionPoints: BillingEmissionPointOption[] = (
      payload?.sriEmissionPoints ?? []
    )
      .filter((point) => point.sriDocumentCode === '01')
      .map((point) => ({
        emissionPointId: Number(point.emissionPointId),
        establishment: String(point.establishment),
        emissionPoint: String(point.emissionPoint),
        sriDocumentCode: String(point.sriDocumentCode),
        description: point.description ?? null,
        currentSequential: Number(point.currentSequential)
      }));

    return {
      taxes,
      concepts,
      emissionPoints
    };
  }
}
