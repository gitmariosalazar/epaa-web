import React, { useState } from 'react';
import { Check, CheckCircle2, Copy, FileCheck2, ShieldCheck } from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import type {
  CreatedInspectionInvoiceResult,
  InspectionInvoiceClientSnapshot,
  InspectionInvoiceTotals
} from '../../../domain/models/InspectionInvoicePreview';
import { formatUsdCurrency } from '../../../domain/services/InspectionInvoiceCalculator';

interface InspectionInvoiceIssuedViewProps {
  readonly issuedResult: CreatedInspectionInvoiceResult;
  readonly solicitudNumero: string;
  readonly clientSnapshot: InspectionInvoiceClientSnapshot | null;
  readonly totals: InspectionInvoiceTotals;
  readonly onClose: () => void;
}

export const InspectionInvoiceIssuedView: React.FC<
  InspectionInvoiceIssuedViewProps
> = ({ issuedResult, solicitudNumero, clientSnapshot, totals, onClose }) => {
  const [copied, setCopied] = useState(false);

  const officialInvoiceNumber =
    issuedResult.billingInvoice?.invoiceNumber || issuedResult.invoiceNumber;
  const subTotal =
    issuedResult.billingInvoice?.subTotal ?? totals.netSubtotal;
  const vatAmount =
    issuedResult.billingInvoice?.vatAmount ?? totals.vatAmount;
  const grandTotal =
    issuedResult.billingInvoice?.totalAmount ?? totals.grandTotal;
  const sriStatus = issuedResult.billingInvoice?.sriStatus ?? 'PENDIENTE';
  const invoiceStatus = issuedResult.billingInvoice?.invoiceStatus ?? 'EMITIDA';

  const handleCopyInvoiceNumber = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(officialInvoiceNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="inv-issued__container">
      <div className="inv-issued__hero">
        <div className="inv-issued__icon-badge">
          <CheckCircle2 size={32} />
        </div>
        <h3 className="inv-issued__title">Factura Emitida Correctamente</h3>
        <p className="inv-issued__subtitle">
          La factura oficial fue generada en el módulo de facturación y vinculada a la solicitud{' '}
          <strong>{solicitudNumero}</strong>.
        </p>

        <div className="inv-issued__number-card">
          <span className="inv-issued__number-label">
            NÚMERO DE FACTURA OFICIAL SRI
          </span>
          <div className="inv-issued__number-row">
            <strong className="inv-issued__number-value">
              {officialInvoiceNumber}
            </strong>
            <button
              type="button"
              className="inv-issued__copy-btn"
              onClick={() => void handleCopyInvoiceNumber()}
              title="Copiar número de factura"
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
              <span>{copied ? 'Copiado' : 'Copiar'}</span>
            </button>
          </div>
          <div className="inv-issued__badges">
            <span className="inv-badge inv-badge--success">
              <FileCheck2 size={12} /> {invoiceStatus}
            </span>
            <span className="inv-badge inv-badge--info">
              <ShieldCheck size={12} /> SRI: {sriStatus}
            </span>
          </div>
        </div>
      </div>

      <div className="inv-issued__details-grid">
        <div className="inv-issued__info-box">
          <span className="inv-issued__box-label">Cliente / Contribuyente</span>
          <strong>{clientSnapshot?.displayName ?? 'Cliente de la solicitud'}</strong>
          {clientSnapshot && (
            <span className="inv-issued__box-meta">
              ID: {clientSnapshot.identification}
            </span>
          )}
        </div>
        <div className="inv-issued__info-box">
          <span className="inv-issued__box-label">Vencimiento</span>
          <strong>
            {new Date(issuedResult.expirationDate).toLocaleDateString('es-EC', {
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </strong>
          <span className="inv-issued__box-meta">
            Estado de pago: {issuedResult.status}
          </span>
        </div>
      </div>

      <div className="inv-issued__totals">
        <div className="inv-totals__row">
          <span>Subtotal Neto</span>
          <span>{formatUsdCurrency(subTotal)}</span>
        </div>
        <div className="inv-totals__row">
          <span>IVA</span>
          <span>{formatUsdCurrency(vatAmount)}</span>
        </div>
        <div className="inv-totals__grand-total">
          <span>TOTAL FACTURADO</span>
          <strong>{formatUsdCurrency(grandTotal)}</strong>
        </div>
      </div>

      <div className="invoice-modal__footer invoice-modal__footer--issued">
        <Button
          type="button"
          onClick={onClose}
          color="success"
          size="sm"
          leftIcon={<CheckCircle2 size={15} />}
        >
          Aceptar y Cerrar
        </Button>
      </div>
    </div>
  );
};
