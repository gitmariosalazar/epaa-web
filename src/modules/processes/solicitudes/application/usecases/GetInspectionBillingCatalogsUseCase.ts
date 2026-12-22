import type {
  BillingConceptOption,
  BillingTaxOption,
  InspectionBillingCatalogs
} from '../../domain/models/InspectionInvoicePreview';
import type { BillingCatalogRepository } from '../../domain/repositories/BillingCatalogRepository';

const DEFAULT_SRI_TAXES: readonly BillingTaxOption[] = [
  {
    sriTaxId: 1,
    code: 'IVA_0',
    name: 'IVA 0% (Servicios Básicos / Tarifa 0%)',
    percentage: 0,
    isVat: true,
    isNonTaxable: false,
    isExempt: false
  },
  {
    sriTaxId: 3,
    code: 'IVA_15',
    name: 'IVA 15% (Vigente)',
    percentage: 15,
    isVat: true,
    isNonTaxable: false,
    isExempt: false
  },
  {
    sriTaxId: 5,
    code: 'NO_OBJETO_IVA',
    name: 'No Objeto de Impuesto',
    percentage: 0,
    isVat: false,
    isNonTaxable: true,
    isExempt: false
  },
  {
    sriTaxId: 6,
    code: 'EXENTO_IVA',
    name: 'Exento de IVA',
    percentage: 0,
    isVat: false,
    isNonTaxable: false,
    isExempt: true
  }
];

const DEFAULT_INSPECTION_CONCEPT: BillingConceptOption = {
  conceptId: 1,
  code: 'TASA_INSPECCION',
  name: 'Inspección técnica — Nueva acometida',
  description: 'Tasa de inspección técnica y factibilidad de nueva acometida',
  category: 'INSPECCION',
  sriTaxId: 1,
  defaultUnitOfMeasure: 'SERVICIO',
  includeInInvoice: true
};

const PREFERRED_CATEGORIES = new Set([
  'INSPECCION',
  'CONTRATO',
  'ORDEN_TRABAJO',
  'OTRO'
]);

export class GetInspectionBillingCatalogsUseCase {
  private readonly billingCatalogRepository: BillingCatalogRepository;

  constructor(billingCatalogRepository: BillingCatalogRepository) {
    this.billingCatalogRepository = billingCatalogRepository;
  }

  public async execute(): Promise<InspectionBillingCatalogs> {
    try {
      const catalogs =
        await this.billingCatalogRepository.getActiveBillingCatalogs();

      const taxes =
        catalogs.taxes.length > 0 ? catalogs.taxes : DEFAULT_SRI_TAXES;

      const sortedConcepts = [...catalogs.concepts].sort((a, b) => {
        const aPreferred = PREFERRED_CATEGORIES.has(a.category) ? 0 : 1;
        const bPreferred = PREFERRED_CATEGORIES.has(b.category) ? 0 : 1;
        if (aPreferred !== bPreferred) {
          return aPreferred - bPreferred;
        }
        return a.name.localeCompare(b.name, 'es');
      });

      const concepts =
        sortedConcepts.length > 0
          ? sortedConcepts
          : [DEFAULT_INSPECTION_CONCEPT];

      return {
        taxes,
        concepts,
        emissionPoints: catalogs.emissionPoints
      };
    } catch {
      return {
        taxes: DEFAULT_SRI_TAXES,
        concepts: [DEFAULT_INSPECTION_CONCEPT],
        emissionPoints: []
      };
    }
  }
}
