export interface BillingTaxOption {
  readonly sriTaxId: number;
  readonly code: string;
  readonly name: string;
  readonly percentage: number;
  readonly isVat: boolean;
  readonly isNonTaxable: boolean;
  readonly isExempt: boolean;
}

export interface BillingConceptOption {
  readonly conceptId: number;
  readonly code: string;
  readonly name: string;
  readonly description: string | null;
  readonly category: string;
  readonly sriTaxId: number | null;
  readonly defaultUnitOfMeasure: string;
  readonly includeInInvoice: boolean;
}

export interface BillingEmissionPointOption {
  readonly emissionPointId: number;
  readonly establishment: string;
  readonly emissionPoint: string;
  readonly sriDocumentCode: string;
  readonly description: string | null;
  readonly currentSequential: number;
}

export interface InspectionBillingCatalogs {
  readonly taxes: readonly BillingTaxOption[];
  readonly concepts: readonly BillingConceptOption[];
  readonly emissionPoints: readonly BillingEmissionPointOption[];
}

export interface InspectionInvoiceDraftLine {
  readonly id: string;
  readonly billingConceptId?: number;
  readonly mainCode: string;
  readonly description: string;
  readonly unitOfMeasure: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly discount: number;
  readonly sriTaxCode: string;
}

export interface ComputedInvoiceLine {
  readonly line: InspectionInvoiceDraftLine;
  readonly tax: BillingTaxOption;
  readonly grossAmount: number;
  readonly discountAmount: number;
  readonly netSubtotal: number;
  readonly taxAmount: number;
  readonly lineTotal: number;
}

export interface InspectionInvoiceTotals {
  readonly subtotalVat0: number;
  readonly subtotalVatTaxed: number;
  readonly subtotalNonTaxable: number;
  readonly subtotalExempt: number;
  readonly totalDiscount: number;
  readonly netSubtotal: number;
  readonly vatAmount: number;
  readonly grandTotal: number;
  readonly computedLines: readonly ComputedInvoiceLine[];
}

export interface BillingInvoiceIssuedSummary {
  readonly invoiceId: number;
  readonly invoiceUuid: string;
  readonly invoiceNumber: string;
  readonly subTotal: number;
  readonly subtotalVat0: number;
  readonly subtotalVatTaxed: number;
  readonly totalDiscount: number;
  readonly vatAmount: number;
  readonly totalAmount: number;
  readonly invoiceStatus: string;
  readonly sriStatus: string;
  readonly dueDate: string | null;
}

export interface CreatedInspectionInvoiceResult {
  readonly invoiceId: string;
  readonly requestId: string;
  readonly invoiceNumber: string;
  readonly conceptId: number;
  readonly amount: number;
  readonly status: string;
  readonly expirationDate: string;
  readonly billingInvoice?: BillingInvoiceIssuedSummary;
}

export interface InspectionInvoiceClientSnapshot {
  readonly identification: string;
  readonly displayName: string;
  readonly address: string;
  readonly cadastralKey: string | null;
  readonly connectionType: string;
  readonly propertyUse: string;
  readonly email: string | null;
  readonly phone: string | null;
}
