/**
 * GenerateContractModal — Fase 10
 *
 * Clean Architecture (Presentation View):
 *   Thin declarative component. All state, validation, tariff resolution,
 *   and use-case orchestration live in `useGenerateContractViewModel`.
 */
import React from 'react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { FileSignature, X, DollarSign, Clock, Hash, Lock } from 'lucide-react';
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
  onSuccess,
  dependencies
}) => {
  const { state, setters, handlers } = useGenerateContractViewModel({
    isOpen,
    solicitudId,
    generatorId,
    propertyUse,
    defaultMaterialCost,
    defaultLaborCost,
    onSuccess,
    onClose,
    dependencies
  });

  if (!isOpen) return null;

  const resolvedTariffDisplay = state.resolvedTariff
    ? `${state.resolvedTariff.id} · ${state.resolvedTariff.name}`
    : '';

  return (
    <div className="action-modal-overlay" onClick={handlers.handleClose}>
      <div
        className="action-modal action-modal--wide"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="action-modal__header action-modal__header--pink">
          <div className="action-modal__header-icon">
            <FileSignature size={20} />
          </div>
          <div>
            <h3 className="action-modal__title">
              Generar Contrato de Servicio
            </h3>
            <p className="action-modal__subtitle">
              Solicitud {solicitudNumero} · Fase 10
            </p>
          </div>
          <button
            type="button"
            className="action-modal__close"
            onClick={handlers.handleClose}
          >
            <X size={18} />
          </button>
        </div>

        <form className="action-modal__body" onSubmit={handlers.handleSubmit}>
          <div className="action-modal__field">
            <label className="action-modal__label">
              <Hash size={13} /> N° de Contrato
            </label>
            <input
              type="text"
              className="action-modal__input"
              placeholder="Ej: CTR-2026-0042"
              value={state.contractNumber}
              onChange={(e) => setters.setContractNumber(e.target.value)}
              autoFocus
            />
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
                <DollarSign size={13} /> Tarifa de Conexión ($) *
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

          <div className="action-modal__actions">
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
              disabled={state.loading || state.loadingTariff}
              leftIcon={
                state.loading ? (
                  <Clock size={15} className="spin-icon" />
                ) : (
                  <FileSignature size={15} />
                )
              }
            >
              {state.loading ? 'Generando...' : 'Generar Contrato'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
