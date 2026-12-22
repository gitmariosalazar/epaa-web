import React from 'react';
import type { InspectionInvoiceTotals } from '../../../domain/models/InspectionInvoicePreview';
import { formatUsdCurrency } from '../../../domain/services/InspectionInvoiceCalculator';

interface InvoiceTotalsSummaryProps {
  readonly totals: InspectionInvoiceTotals;
}

export const InvoiceTotalsSummary: React.FC<InvoiceTotalsSummaryProps> = ({
  totals
}) => {
  return (
    <div className="inv-totals__card" aria-label="Resumen de totales de factura">
      <div className="inv-totals__row">
        <span>Subtotal IVA 0%</span>
        <span>{formatUsdCurrency(totals.subtotalVat0)}</span>
      </div>

      <div className="inv-totals__row">
        <span>Subtotal Gravado IVA</span>
        <span>{formatUsdCurrency(totals.subtotalVatTaxed)}</span>
      </div>

      {totals.subtotalNonTaxable > 0 && (
        <div className="inv-totals__row">
          <span>Subtotal No Objeto de IVA</span>
          <span>{formatUsdCurrency(totals.subtotalNonTaxable)}</span>
        </div>
      )}

      {totals.subtotalExempt > 0 && (
        <div className="inv-totals__row">
          <span>Subtotal Exento de IVA</span>
          <span>{formatUsdCurrency(totals.subtotalExempt)}</span>
        </div>
      )}

      {totals.totalDiscount > 0 && (
        <div className="inv-totals__row inv-totals__row--discount">
          <span>Descuento Total</span>
          <span>-{formatUsdCurrency(totals.totalDiscount)}</span>
        </div>
      )}

      <div className="inv-totals__divider" />

      <div className="inv-totals__row inv-totals__row--subtotal">
        <span>Subtotal Neto</span>
        <span>{formatUsdCurrency(totals.netSubtotal)}</span>
      </div>

      <div className="inv-totals__row">
        <span>IVA Calculado</span>
        <span>{formatUsdCurrency(totals.vatAmount)}</span>
      </div>

      <div className="inv-totals__grand-total">
        <span>TOTAL A PAGAR</span>
        <strong>{formatUsdCurrency(totals.grandTotal)}</strong>
      </div>
    </div>
  );
};
