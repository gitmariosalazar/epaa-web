import type { InspectionBillingCatalogs } from '../models/InspectionInvoicePreview';

export interface BillingCatalogRepository {
  getActiveBillingCatalogs(): Promise<InspectionBillingCatalogs>;
}
