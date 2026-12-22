import type {
  BillingTaxOption,
  ComputedInvoiceLine,
  InspectionInvoiceDraftLine,
  InspectionInvoiceTotals
} from '../models/InspectionInvoicePreview';

const FALLBACK_VAT_0_TAX: BillingTaxOption = {
  sriTaxId: 1,
  code: 'IVA_0',
  name: 'IVA 0% (Servicios Básicos)',
  percentage: 0,
  isVat: true,
  isNonTaxable: false,
  isExempt: false
};

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatUsdCurrency(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('es-EC', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(safe);
}

/**
 * Pure Domain Service (SRP):
 * Mirrors EPAA / SRI Ecuador invoice line and tax calculation rules
 * without any React or infrastructure dependency.
 */
export class InspectionInvoiceCalculator {
  public static calculate(
    lines: readonly InspectionInvoiceDraftLine[],
    taxes: readonly BillingTaxOption[]
  ): InspectionInvoiceTotals {
    const taxByCode = new Map<string, BillingTaxOption>();
    for (const tax of taxes) {
      taxByCode.set(tax.code.toUpperCase(), tax);
    }

    let subtotalVat0 = 0;
    let subtotalVatTaxed = 0;
    let subtotalNonTaxable = 0;
    let subtotalExempt = 0;
    let totalDiscount = 0;
    let vatAmount = 0;

    const computedLines: ComputedInvoiceLine[] = lines.map((line) => {
      const tax =
        taxByCode.get(line.sriTaxCode.toUpperCase()) ??
        taxes[0] ??
        FALLBACK_VAT_0_TAX;

      const safeQuantity = Math.max(0, Number.isFinite(line.quantity) ? line.quantity : 0);
      const safeUnitPrice = Math.max(0, Number.isFinite(line.unitPrice) ? line.unitPrice : 0);
      const grossAmount = roundCurrency(safeQuantity * safeUnitPrice);
      const rawDiscount = Math.max(0, Number.isFinite(line.discount) ? line.discount : 0);
      const discountAmount = roundCurrency(Math.min(rawDiscount, grossAmount));
      const netSubtotal = roundCurrency(Math.max(0, grossAmount - discountAmount));
      const taxAmount = roundCurrency(netSubtotal * (tax.percentage / 100));
      const lineTotal = roundCurrency(netSubtotal + taxAmount);

      totalDiscount = roundCurrency(totalDiscount + discountAmount);
      vatAmount = roundCurrency(vatAmount + taxAmount);

      if (tax.isNonTaxable) {
        subtotalNonTaxable = roundCurrency(subtotalNonTaxable + netSubtotal);
      } else if (tax.isExempt) {
        subtotalExempt = roundCurrency(subtotalExempt + netSubtotal);
      } else if (tax.percentage > 0) {
        subtotalVatTaxed = roundCurrency(subtotalVatTaxed + netSubtotal);
      } else {
        subtotalVat0 = roundCurrency(subtotalVat0 + netSubtotal);
      }

      return {
        line,
        tax,
        grossAmount,
        discountAmount,
        netSubtotal,
        taxAmount,
        lineTotal
      };
    });

    const netSubtotal = roundCurrency(
      subtotalVat0 + subtotalVatTaxed + subtotalNonTaxable + subtotalExempt
    );
    const grandTotal = roundCurrency(netSubtotal + vatAmount);

    return {
      subtotalVat0,
      subtotalVatTaxed,
      subtotalNonTaxable,
      subtotalExempt,
      totalDiscount,
      netSubtotal,
      vatAmount,
      grandTotal,
      computedLines
    };
  }
}
