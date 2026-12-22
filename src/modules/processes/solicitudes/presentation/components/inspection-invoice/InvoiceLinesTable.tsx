import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import type {
  BillingConceptOption,
  BillingTaxOption,
  ComputedInvoiceLine,
  InspectionInvoiceDraftLine
} from '../../../domain/models/InspectionInvoicePreview';
import { formatUsdCurrency } from '../../../domain/services/InspectionInvoiceCalculator';

interface InvoiceLinesTableProps {
  readonly computedLines: readonly ComputedInvoiceLine[];
  readonly concepts: readonly BillingConceptOption[];
  readonly taxes: readonly BillingTaxOption[];
  readonly disabled: boolean;
  readonly onAddLine: () => void;
  readonly onRemoveLine: (lineId: string) => void;
  readonly onUpdateLine: (
    lineId: string,
    patch: Partial<Omit<InspectionInvoiceDraftLine, 'id'>>
  ) => void;
  readonly onSelectConcept: (lineId: string, conceptId: number) => void;
}

export const InvoiceLinesTable: React.FC<InvoiceLinesTableProps> = ({
  computedLines,
  concepts,
  taxes,
  disabled,
  onAddLine,
  onRemoveLine,
  onUpdateLine,
  onSelectConcept
}) => {
  return (
    <section className="inv-sheet__section">
      <div className="inv-sheet__section-head">
        <div>
          <h4 className="inv-sheet__section-title">Detalle de Conceptos a Facturar</h4>
          <span className="inv-sheet__section-hint">
            Los valores de subtotal, IVA y total se calculan automáticamente según las tarifas SRI.
          </span>
        </div>
        <Button
          type="button"
          size="xs"
          variant="outline"
          color="primary"
          leftIcon={<Plus size={14} />}
          onClick={onAddLine}
          disabled={disabled}
        >
          Agregar Rubro
        </Button>
      </div>

      <div className="inv-lines__table-wrap">
        <table className="inv-lines__table">
          <thead>
            <tr>
              <th className="inv-lines__col-concept">Concepto / Descripción</th>
              <th className="inv-lines__col-num">Cant.</th>
              <th className="inv-lines__col-money">P. Unit. ($)</th>
              <th className="inv-lines__col-money">Desc. ($)</th>
              <th className="inv-lines__col-tax">Impuesto SRI</th>
              <th className="inv-lines__col-total">Total</th>
              <th className="inv-lines__col-actions" aria-label="Acciones" />
            </tr>
          </thead>
          <tbody>
            {computedLines.map(({ line, lineTotal, taxAmount }) => (
              <tr key={line.id} className="inv-lines__row">
                <td className="inv-lines__cell-concept">
                  {concepts.length > 0 && (
                    <select
                      className="inv-lines__select inv-lines__select--concept"
                      aria-label="Seleccionar concepto de facturación"
                      value={line.billingConceptId ?? ''}
                      onChange={(e) => {
                        const selectedId = Number(e.target.value);
                        if (selectedId > 0) {
                          onSelectConcept(line.id, selectedId);
                        }
                      }}
                      disabled={disabled}
                    >
                      <option value="">Concepto personalizado</option>
                      {concepts.map((concept) => (
                        <option key={concept.conceptId} value={concept.conceptId}>
                          [{concept.code}] {concept.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="text"
                    className="inv-lines__input inv-lines__input--desc"
                    aria-label="Descripción del concepto"
                    placeholder="Descripción del servicio o concepto"
                    value={line.description}
                    onChange={(e) =>
                      onUpdateLine(line.id, { description: e.target.value })
                    }
                    disabled={disabled}
                    required
                  />
                </td>

                <td>
                  <input
                    type="number"
                    className="inv-lines__input inv-lines__input--num"
                    aria-label="Cantidad"
                    min="0.01"
                    step="0.01"
                    value={line.quantity}
                    onChange={(e) =>
                      onUpdateLine(line.id, {
                        quantity: Math.max(0, parseFloat(e.target.value) || 0)
                      })
                    }
                    disabled={disabled}
                    required
                  />
                </td>

                <td>
                  <input
                    type="number"
                    className="inv-lines__input inv-lines__input--num"
                    aria-label="Precio unitario"
                    min="0"
                    step="0.01"
                    value={line.unitPrice}
                    onChange={(e) =>
                      onUpdateLine(line.id, {
                        unitPrice: Math.max(0, parseFloat(e.target.value) || 0)
                      })
                    }
                    disabled={disabled}
                    required
                  />
                </td>

                <td>
                  <input
                    type="number"
                    className="inv-lines__input inv-lines__input--num"
                    aria-label="Descuento"
                    min="0"
                    step="0.01"
                    value={line.discount}
                    onChange={(e) =>
                      onUpdateLine(line.id, {
                        discount: Math.max(0, parseFloat(e.target.value) || 0)
                      })
                    }
                    disabled={disabled}
                  />
                </td>

                <td>
                  <select
                    className="inv-lines__select"
                    aria-label="Impuesto SRI"
                    value={line.sriTaxCode}
                    onChange={(e) =>
                      onUpdateLine(line.id, { sriTaxCode: e.target.value })
                    }
                    disabled={disabled}
                  >
                    {taxes.map((tax) => (
                      <option key={tax.code} value={tax.code}>
                        {tax.code} ({tax.percentage}%)
                      </option>
                    ))}
                  </select>
                  {taxAmount > 0 && (
                    <span className="inv-lines__tax-hint">
                      IVA: {formatUsdCurrency(taxAmount)}
                    </span>
                  )}
                </td>

                <td className="inv-lines__cell-total">
                  <strong>{formatUsdCurrency(lineTotal)}</strong>
                </td>

                <td className="inv-lines__cell-actions">
                  <button
                    type="button"
                    className="inv-lines__remove-btn"
                    title={
                      computedLines.length <= 1
                        ? 'Debe existir al menos un rubro'
                        : 'Eliminar rubro'
                    }
                    onClick={() => onRemoveLine(line.id)}
                    disabled={disabled || computedLines.length <= 1}
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
