import React from 'react';
import {
  Building2,
  Calendar,
  FileText,
  Hash,
  Loader2,
  MapPin,
  Receipt,
  Sparkles,
  User,
  X
} from 'lucide-react';
import { FaFileInvoice } from 'react-icons/fa';
import { Alert } from '@/shared/presentation/components/Alert';
import { Button } from '@/shared/presentation/components/Button/Button';
import { DatePicker } from '@/shared/presentation/components/DatePicker/DatePicker';
import { useAuth } from '@/shared/presentation/context/AuthContext';
import { useCreateInspectionInvoice } from '../hooks/useCreateInspectionInvoice';
import { InspectionInvoiceIssuedView } from './inspection-invoice/InspectionInvoiceIssuedView';
import { InvoiceLinesTable } from './inspection-invoice/InvoiceLinesTable';
import { InvoiceTotalsSummary } from './inspection-invoice/InvoiceTotalsSummary';
import '../styles/CreateInspectionInvoiceModal.css';

export interface CreateInspectionInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  solicitudId: string;
  solicitudNumero: string;
  onSuccess: () => void;
}

export const CreateInspectionInvoiceModal: React.FC<
  CreateInspectionInvoiceModalProps
> = ({ isOpen, onClose, solicitudId, solicitudNumero, onSuccess }) => {
  const { user } = useAuth();

  const {
    catalogs,
    clientSnapshot,
    isLoadingMetadata,
    totals,
    expirationDate,
    description,
    isSaving,
    issuedResult,
    estimatedSeriesLabel,
    canSubmit,
    setExpirationDate,
    setDescription,
    addLine,
    removeLine,
    updateLine,
    applyConceptToLine,
    submitInvoice
  } = useCreateInspectionInvoice({
    isOpen,
    solicitudId,
    solicitudNumero,
    collectorId: user?.userId,
    onSuccess
  });

  if (!isOpen) {
    return null;
  }

  const handleSubmit = (event: React.FormEvent): void => {
    event.preventDefault();
    void submitInvoice();
  };

  return (
    <div
      className="invoice-modal__overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSaving) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Emitir Factura de Inspección Técnica"
    >
      <div className="invoice-modal__panel invoice-modal__panel--pro">
        {/* Institutional Header */}
        <div className="invoice-modal__header invoice-modal__header--pro">
          <div className="invoice-modal__header-left">
            <div className="inv-sheet__brand-icon">
              <Receipt size={20} />
            </div>
            <div>
              <span className="invoice-modal__title">
                Factura de Inspección Técnica
              </span>
              <span className="invoice-modal__subtitle">
                EPAA-AA · Comprobante Electrónico SRI · Solicitud{' '}
                <strong>{solicitudNumero}</strong>
              </span>
            </div>
          </div>

          <div className="invoice-modal__header-right">
            {!issuedResult && (
              <div className="inv-sheet__auto-seq-badge">
                <Sparkles size={13} />
                <span>Secuencial SRI automático</span>
              </div>
            )}
            <Button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              aria-label="Cerrar"
              circle
              size="xs"
              color="error"
            >
              <X size={16} />
            </Button>
          </div>
        </div>

        {/* Post-issue Confirmation Sheet */}
        {issuedResult ? (
          <InspectionInvoiceIssuedView
            issuedResult={issuedResult}
            solicitudNumero={solicitudNumero}
            clientSnapshot={clientSnapshot}
            totals={totals}
            onClose={onClose}
          />
        ) : (
          <form onSubmit={handleSubmit} className="invoice-modal__form">
            <div className="invoice-modal__body invoice-modal__body--pro">
              {isLoadingMetadata ? (
                <div className="inv-sheet__loading">
                  <Loader2 className="invoice-modal__spinner" size={20} />
                  <span>
                    Cargando datos fiscales del cliente y catálogos SRI...
                  </span>
                </div>
              ) : (
                <>
                  {/* Invoice Document Top Metadata: Client + Fiscal Series */}
                  <div className="inv-sheet__meta-grid">
                    {/* Recipient Card */}
                    <div className="inv-sheet__card">
                      <div className="inv-sheet__card-head">
                        <User size={14} />
                        <span>Datos del Contribuyente / Cliente</span>
                      </div>
                      <div className="inv-sheet__kv-list">
                        <div className="inv-sheet__kv">
                          <span className="inv-sheet__k">Razón Social / Nombre</span>
                          <strong className="inv-sheet__v">
                            {clientSnapshot?.displayName ?? 'Cargado desde solicitud'}
                          </strong>
                        </div>
                        <div className="inv-sheet__kv-inline">
                          <div className="inv-sheet__kv">
                            <span className="inv-sheet__k">Identificación</span>
                            <span className="inv-sheet__v">
                              {clientSnapshot?.identification ?? '—'}
                            </span>
                          </div>
                          <div className="inv-sheet__kv">
                            <span className="inv-sheet__k">Clave Catastral</span>
                            <span className="inv-sheet__v">
                              {clientSnapshot?.cadastralKey ?? 'No registrada'}
                            </span>
                          </div>
                        </div>
                        <div className="inv-sheet__kv">
                          <span className="inv-sheet__k">
                            <MapPin size={11} /> Dirección
                          </span>
                          <span className="inv-sheet__v">
                            {clientSnapshot?.address ?? 'Dirección de la solicitud'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Emission Card */}
                    <div className="inv-sheet__card inv-sheet__card--emission">
                      <div className="inv-sheet__card-head">
                        <Building2 size={14} />
                        <span>Información de Emisión SRI</span>
                      </div>
                      <div className="inv-sheet__kv-list">
                        <div className="inv-sheet__kv">
                          <span className="inv-sheet__k">
                            <Hash size={11} /> Número de Factura
                          </span>
                          <div className="inv-sheet__seq-pill">
                            <span>Asignación automática al emitir</span>
                            <small>{estimatedSeriesLabel}</small>
                          </div>
                        </div>

                        <div className="inv-sheet__kv-inline">
                          <div className="inv-sheet__kv">
                            <span className="inv-sheet__k">Tipo Factura</span>
                            <span className="inv-sheet__v">INSPECCIÓN TÉCNICA</span>
                          </div>
                          <div className="inv-sheet__kv">
                            <span className="inv-sheet__k">Acometida</span>
                            <span className="inv-sheet__v">
                              {clientSnapshot?.connectionType ?? 'AGUA_POTABLE'}
                            </span>
                          </div>
                        </div>

                        <div className="invoice-modal__field invoice-modal__field--compact">
                          <label
                            htmlFor="expirationDate"
                            className="invoice-modal__label invoice-modal__label--required"
                          >
                            <Calendar size={12} /> Fecha de Vencimiento
                          </label>
                          <DatePicker
                            value={expirationDate}
                            onChange={(dateStr) => setExpirationDate(dateStr)}
                            disabled={isSaving}
                            size="small"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Invoice Line Items Table */}
                  <InvoiceLinesTable
                    computedLines={totals.computedLines}
                    concepts={catalogs.concepts}
                    taxes={catalogs.taxes}
                    disabled={isSaving}
                    onAddLine={addLine}
                    onRemoveLine={removeLine}
                    onUpdateLine={updateLine}
                    onSelectConcept={applyConceptToLine}
                  />

                  {/* Bottom Split: Description & Alerts | Totals Card */}
                  <div className="inv-sheet__bottom-grid">
                    <div className="inv-sheet__notes-col">
                      <div className="invoice-modal__field">
                        <label
                          htmlFor="invoiceDescription"
                          className="invoice-modal__label"
                        >
                          <FileText size={12} /> Glosa / Observación de Factura
                        </label>
                        <textarea
                          id="invoiceDescription"
                          className="inv-sheet__textarea"
                          rows={3}
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="Detalle general que constará en la cabecera de la factura..."
                          disabled={isSaving}
                        />
                      </div>

                      <Alert
                        message="Al emitir la factura se asignará automáticamente el secuencial SRI oficial, se registrará en el módulo de Facturación y se notificará al cliente para su pago."
                        dismissible={false}
                        type="info"
                        size="xsmall"
                      />
                    </div>

                    <InvoiceTotalsSummary totals={totals} />
                  </div>
                </>
              )}
            </div>

            {/* Footer Actions */}
            <div className="invoice-modal__footer">
              <Button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                color="error"
                variant="dashed"
                leftIcon={<X size={15} />}
                size="xs"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={!canSubmit}
                color="success"
                leftIcon={!isSaving ? <FaFileInvoice size={15} /> : undefined}
                size="xs"
              >
                {isSaving ? (
                  <div className="invoice-modal__spinner-wrap">
                    <Loader2 className="invoice-modal__spinner" size={15} />
                    <span>Emitiendo Factura SRI...</span>
                  </div>
                ) : (
                  <span>Emitir Factura Oficial</span>
                )}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
