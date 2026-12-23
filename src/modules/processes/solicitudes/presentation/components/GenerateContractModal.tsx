/**
 * GenerateContractModal — Fase 10
 *
 * Clean Architecture (Presentation View):
 *   Thin declarative component. All state, validation, tariff resolution,
 *   official EPAA-AA PDF template generation (`EPAA-AA-FCO-07` Agua Potable &
 *   `EPAA-AA-FCO-08` Canalización), and backend orchestration live in
 *   `useGenerateContractViewModel`. Zero `any`.
 */
import React, { useState } from 'react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { DocumentPreviewModal } from '@/shared/presentation/components/DocumentPreviewModal/DocumentPreviewModal';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  DollarSign,
  Download,
  Droplets,
  Eye,
  FileSignature,
  FileText,
  Hash,
  Layers,
  Loader2,
  Lock
} from 'lucide-react';
import type {
  ContractModality,
  WaterConnectionDiameterOption
} from '../../domain/models/ServiceContractDocument';
import type { RequestDetailByClientResponse } from '../../domain/models/Solicitud';
import {
  useGenerateContractViewModel,
  type GenerateContractViewModelDependencies
} from '../hooks/useGenerateContractViewModel';
import '../styles/ActionModal.css';
import '../styles/GenerateContractModal.css';

interface GenerateContractModalProps {
  isOpen: boolean;
  onClose: () => void;
  solicitudId: string;
  solicitudNumero: string;
  generatorId: string;
  /** Property use (`usoPredio`) from the solicitud for automatic tariff ID resolution */
  propertyUse?: string | null;
  /** Pre-fill from inspection report */
  defaultMaterialCost?: number;
  defaultLaborCost?: number;
  /** Optional full solicitud detail to pre-fill official PDF contract templates without extra fetch */
  solicitud?: RequestDetailByClientResponse | null;
  onSuccess: () => void;
  /** Optional dependency injection for testing or custom data sources */
  dependencies?: GenerateContractViewModelDependencies;
}

export const GenerateContractModal: React.FC<GenerateContractModalProps> = ({
  isOpen,
  onClose,
  solicitudId,
  solicitudNumero,
  generatorId,
  propertyUse,
  defaultMaterialCost,
  defaultLaborCost,
  solicitud,
  onSuccess,
  dependencies
}) => {
  const [showPdfDetails, setShowPdfDetails] = useState(false);

  const { state, setters, handlers } = useGenerateContractViewModel({
    isOpen,
    solicitudId,
    solicitudNumero,
    generatorId,
    propertyUse,
    defaultMaterialCost,
    defaultLaborCost,
    solicitud,
    onSuccess,
    onClose,
    dependencies
  });

  if (!isOpen) return null;

  const resolvedTariffDisplay = state.resolvedTariff
    ? `${state.resolvedTariff.id} · ${state.resolvedTariff.name}`
    : '';

  const isAnyPdfBusy = state.generatingPdfType !== null;
  const formId = `generate-contract-form-${solicitudId}`;

  const handleModalClose = () => {
    if (state.previewState.isOpen) {
      handlers.handleClosePreview();
      return;
    }
    handlers.handleClose();
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleModalClose}
        title="Generar Contrato de Servicio"
        description={`Solicitud ${solicitudNumero} · Fase 10`}
        icon={<FileSignature size={20} color="#ffffff" />}
        headerColor="pink"
        size="lg"
        footer={
          <div className="generate-contract-modal__footer">
            <Button
              variant="dashed"
              size="xs"
              type="button"
              onClick={handlers.handleClose}
              disabled={state.loading}
            >
              Cancelar
            </Button>
            <Button
              variant="dashed"
              size="xs"
              type="submit"
              form={formId}
              disabled={state.loading || state.loadingTariff}
              leftIcon={
                state.loading ? (
                  <Clock size={15} className="spin-icon" />
                ) : (
                  <FileSignature size={15} />
                )
              }
            >
              {state.loading
                ? 'Generando contratos y guardando PDFs...'
                : 'Generar Contratos'}
            </Button>
          </div>
        }
      >
        <form
          id={formId}
          className="action-modal__body generate-contract-modal__body"
          onSubmit={handlers.handleSubmit}
        >
            <div className="action-modal__row">
              <div className="action-modal__field">
                <label className="action-modal__label generate-contract-modal__label-row">
                  <span className="generate-contract-modal__label-text">
                    <Lock size={12} />
                    <Hash size={13} /> N° de Contrato
                  </span>
                  <span className="generate-contract-modal__auto-badge">
                    Automático
                  </span>
                </label>
                <input
                  type="text"
                  className="action-modal__input generate-contract-modal__input--readonly"
                  placeholder="Se genera automáticamente (CTR-EPAA-YYYY-NNNNNN)"
                  value={state.contractNumber}
                  readOnly
                  aria-readonly="true"
                />
                <span className="generate-contract-modal__tariff-hint">
                  Al generar se asigna el secuencial oficial y se guardan los
                  contratos PDF seleccionados listos para firmas.
                </span>
              </div>

              <div className="action-modal__field">
                <label className="action-modal__label">Tipo de Contrato</label>
                <select
                  className="action-modal__select"
                  value={state.contractModality}
                  onChange={(e) =>
                    setters.setContractModality(
                      e.target.value as ContractModality
                    )
                  }
                >
                  <option value="INICIAL">INICIAL</option>
                  <option value="RENOVACION">RENOVACIÓN</option>
                </select>
              </div>
            </div>

            <div className="action-modal__section-title">
              Valores del Contrato
            </div>
            <div className="action-modal__row">
              <div className="action-modal__field">
                <label className="action-modal__label">
                  <DollarSign size={13} /> Materiales ($)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="action-modal__input"
                  placeholder="0.00"
                  value={state.materialCost}
                  onChange={(e) => setters.setMaterialCost(e.target.value)}
                />
              </div>
              <div className="action-modal__field">
                <label className="action-modal__label">
                  <DollarSign size={13} /> Mano de Obra ($)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="action-modal__input"
                  placeholder="0.00"
                  value={state.laborCost}
                  onChange={(e) => setters.setLaborCost(e.target.value)}
                />
              </div>
            </div>

            <div className="action-modal__row">
              <div className="action-modal__field">
                <label className="action-modal__label">
                  <DollarSign size={13} /> Tarifa de Conexión / Derechos ($) *
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="action-modal__input"
                  placeholder="Ej: 150.00"
                  value={state.connectionFee}
                  onChange={(e) => setters.setConnectionFee(e.target.value)}
                />
              </div>
              <div className="action-modal__field">
                <label className="action-modal__label generate-contract-modal__label-row">
                  <span className="generate-contract-modal__label-text">
                    {state.isTariffAutoResolved && <Lock size={12} />}
                    ID Tarifa {!state.isTariffAutoResolved ? '(opcional)' : ''}
                  </span>
                  {state.isTariffAutoResolved && (
                    <span className="generate-contract-modal__auto-badge">
                      De la solicitud
                    </span>
                  )}
                </label>

                {state.isTariffAutoResolved && state.resolvedTariff ? (
                  <>
                    <input
                      type="text"
                      className="action-modal__input generate-contract-modal__input--readonly"
                      value={resolvedTariffDisplay}
                      readOnly
                      aria-readonly="true"
                      title={state.resolvedTariff.description}
                    />
                    <span className="generate-contract-modal__tariff-hint">
                      {state.resolvedTariff.description}
                    </span>
                  </>
                ) : state.loadingTariff ? (
                  <input
                    type="text"
                    className="action-modal__input generate-contract-modal__input--readonly"
                    value=""
                    placeholder="Resolviendo tarifa de la solicitud..."
                    readOnly
                    aria-readonly="true"
                  />
                ) : (
                  <select
                    className="action-modal__select"
                    value={state.tariffId}
                    onChange={(e) => setters.setTariffId(e.target.value)}
                  >
                    <option value="">Seleccione categoría (opcional)...</option>
                    {state.categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.id} · {category.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {state.total > 0 && (
              <div className="action-modal__total-box">
                <span className="action-modal__total-box__label">
                  Valor Total del Contrato
                </span>
                <span className="action-modal__total-box__value">
                  ${state.total.toFixed(2)}
                </span>
              </div>
            )}

            {/* ── Datos básicos precargados para los contratos PDF ── */}
            <div className="generate-contract-modal__pdf-details-box">
              <button
                type="button"
                className="generate-contract-modal__pdf-details-toggle"
                onClick={() => setShowPdfDetails((prev) => !prev)}
              >
                <span className="generate-contract-modal__pdf-details-title">
                  <FileText size={14} />
                  Datos básicos de los contratos PDF (precargados de la
                  solicitud)
                </span>
                {showPdfDetails ? (
                  <ChevronUp size={15} />
                ) : (
                  <ChevronDown size={15} />
                )}
              </button>

              {showPdfDetails && (
                <div className="generate-contract-modal__pdf-details-grid">
                  <div className="action-modal__row">
                    <div className="action-modal__field">
                      <label className="action-modal__label">IVA ($)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className="action-modal__input"
                        value={state.ivaAmount}
                        onChange={(e) => setters.setIvaAmount(e.target.value)}
                      />
                    </div>
                    <div className="action-modal__field">
                      <label className="action-modal__label">
                        Comercialización ($)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className="action-modal__input"
                        value={state.commercializationFee}
                        onChange={(e) =>
                          setters.setCommercializationFee(e.target.value)
                        }
                      />
                    </div>
                  </div>

                  <div className="action-modal__row">
                    <div className="action-modal__field">
                      <label className="action-modal__label">
                        Diámetro Acometida Agua (FCO-07)
                      </label>
                      <select
                        className="action-modal__select"
                        value={state.waterDiameter}
                        onChange={(e) =>
                          setters.setWaterDiameter(
                            e.target.value as WaterConnectionDiameterOption
                          )
                        }
                      >
                        <option value='1/2"'>½”</option>
                        <option value='3/4"'>¾”</option>
                        <option value='1"'>1”</option>
                      </select>
                    </div>
                    <div className="action-modal__field">
                      <label className="action-modal__label">
                        Dimensión Canalización (FCO-08)
                      </label>
                      <input
                        type="text"
                        className="action-modal__input"
                        placeholder="Ej: 160 mm"
                        value={state.sewerDimension}
                        onChange={(e) =>
                          setters.setSewerDimension(e.target.value)
                        }
                      />
                    </div>
                  </div>

                  <div className="action-modal__row">
                    <div className="action-modal__field">
                      <label className="action-modal__label">Parroquia</label>
                      <input
                        type="text"
                        className="action-modal__input"
                        placeholder="Ej: Atuntaqui"
                        value={state.parish}
                        onChange={(e) => setters.setParish(e.target.value)}
                      />
                    </div>
                    <div className="action-modal__field">
                      <label className="action-modal__label">Sector</label>
                      <input
                        type="text"
                        className="action-modal__input"
                        placeholder="Barrio / Sector"
                        value={state.sector}
                        onChange={(e) => setters.setSector(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="action-modal__row">
                    <div className="action-modal__field">
                      <label className="action-modal__label">
                        Calle / Dirección
                      </label>
                      <input
                        type="text"
                        className="action-modal__input"
                        value={state.street}
                        onChange={(e) => setters.setStreet(e.target.value)}
                      />
                    </div>
                    <div className="action-modal__field">
                      <label className="action-modal__label">Referencia</label>
                      <input
                        type="text"
                        className="action-modal__input"
                        value={state.reference}
                        onChange={(e) => setters.setReference(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="action-modal__row">
                    <div className="action-modal__field">
                      <label className="action-modal__label">
                        N° Cuenta (opcional)
                      </label>
                      <input
                        type="text"
                        className="action-modal__input"
                        placeholder="Pendiente de catastro"
                        value={state.accountNumber}
                        onChange={(e) =>
                          setters.setAccountNumber(e.target.value)
                        }
                      />
                    </div>
                    <div className="action-modal__field">
                      <label className="action-modal__label">
                        Cargas Familiares
                      </label>
                      <input
                        type="text"
                        className="action-modal__input"
                        value={state.familyLoads}
                        onChange={(e) => setters.setFamilyLoads(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="action-modal__row">
                    <div className="action-modal__field">
                      <label className="action-modal__label">
                        Gerente General (Representante Legal)
                      </label>
                      <input
                        type="text"
                        className="action-modal__input"
                        value={state.legalRepresentative}
                        onChange={(e) =>
                          setters.setLegalRepresentative(e.target.value)
                        }
                      />
                    </div>
                    <div className="action-modal__field">
                      <label className="action-modal__label">
                        Delegado(a) de la Máxima Autoridad
                      </label>
                      <input
                        type="text"
                        className="action-modal__input"
                        value={state.delegateName}
                        onChange={(e) =>
                          setters.setDelegateName(e.target.value)
                        }
                      />
                    </div>
                  </div>

                  <div className="action-modal__field">
                    <label className="action-modal__label">
                      Nota de Calzada (Cláusula Segunda — FCO-07)
                    </label>
                    <input
                      type="text"
                      className="action-modal__input"
                      value={state.roadSurfaceNote}
                      onChange={(e) =>
                        setters.setRoadSurfaceNote(e.target.value)
                      }
                    />
                  </div>
                </div>
              )}
            </div>

            {/* ── Generación de los 2 Contratos Oficiales PDF ── */}
            <div className="generate-contract-modal__templates-section">
              <div className="generate-contract-modal__templates-header">
                <div className="action-modal__section-title">
                  Contratos Oficiales EPAA-AA (PDF para Firmas)
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  disabled={isAnyPdfBusy}
                  leftIcon={
                    state.generatingPdfType === 'ALL' ? (
                      <Loader2 size={13} className="spin-icon" />
                    ) : (
                      <Download size={13} />
                    )
                  }
                  onClick={() => {
                    void handlers.handleDownloadAllContractsPdf();
                  }}
                >
                  {state.selectedContractTypes.length === 1
                    ? 'Descargar Seleccionado'
                    : 'Descargar Seleccionados'}
                </Button>
              </div>

              <div className="generate-contract-modal__templates-list">
                {state.availableTemplates.map((template) => {
                  const isRecommended = state.recommendedContractTypes.includes(
                    template.type
                  );
                  const isSelected = state.selectedContractTypes.includes(
                    template.type
                  );
                  const isBusy = state.generatingPdfType === template.type;

                  return (
                    <div
                      key={template.type}
                      className={`generate-contract-modal__template-card${
                        isSelected
                          ? ' generate-contract-modal__template-card--recommended'
                          : ' generate-contract-modal__template-card--unselected'
                      }`}
                    >
                      <div className="generate-contract-modal__template-info">
                        <div className="generate-contract-modal__template-title-row">
                          <label
                            className="generate-contract-modal__template-checkbox-label"
                            title="Incluir este contrato PDF al generar"
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              disabled={state.loading}
                              onChange={() =>
                                handlers.handleToggleContractType(template.type)
                              }
                            />
                          </label>
                          {template.type === 'AGUA_POTABLE' ? (
                            <Droplets
                              size={15}
                              className="generate-contract-modal__template-icon"
                            />
                          ) : (
                            <Layers
                              size={15}
                              className="generate-contract-modal__template-icon"
                            />
                          )}
                          <span className="generate-contract-modal__template-name">
                            {template.displayName}
                          </span>
                          <span className="generate-contract-modal__template-code">
                            {template.code}
                          </span>
                          {isRecommended && (
                            <span className="generate-contract-modal__auto-badge">
                              Aplica a solicitud
                            </span>
                          )}
                        </div>
                        <span className="generate-contract-modal__template-desc">
                          {template.shortDescription}
                        </span>
                      </div>

                      <div className="generate-contract-modal__template-actions">
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          disabled={isAnyPdfBusy}
                          leftIcon={
                            isBusy ? (
                              <Loader2 size={13} className="spin-icon" />
                            ) : (
                              <Eye size={13} />
                            )
                          }
                          onClick={() => {
                            void handlers.handlePreviewContractPdf(
                              template.type
                            );
                          }}
                        >
                          Vista Previa
                        </Button>
                        <Button
                          type="button"
                          variant="primary"
                          size="xs"
                          disabled={isAnyPdfBusy}
                          leftIcon={
                            isBusy ? (
                              <Loader2 size={13} className="spin-icon" />
                            ) : (
                              <Download size={13} />
                            )
                          }
                          onClick={() => {
                            void handlers.handleDownloadContractPdf(
                              template.type
                            );
                          }}
                        >
                          PDF
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
        </form>
      </Modal>

      <DocumentPreviewModal
        isOpen={state.previewState.isOpen}
        onClose={handlers.handleClosePreview}
        documentUrl={state.previewState.blobUrl}
        fileName={state.previewState.fileName}
        title={state.previewState.title}
        description={state.previewState.description}
        isLoading={state.previewState.isLoading}
        loadingMessage="Generando contrato oficial PDF..."
        errorMessage={state.previewState.errorMessage}
        mimeType="application/pdf"
        onOpenExternal={
          state.previewState.blobUrl
            ? () => {
                if (state.previewState.blobUrl) {
                  window.open(
                    state.previewState.blobUrl,
                    '_blank',
                    'noopener,noreferrer'
                  );
                }
              }
            : undefined
        }
      />
    </>
  );
};
