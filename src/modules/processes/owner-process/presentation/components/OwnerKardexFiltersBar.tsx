import React from 'react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { InputCadastralKey } from '@/shared/presentation/components/Input/InputCadastralKey';
import { Hash, RotateCcw, Search, UserCheck } from 'lucide-react';
import type { OwnerKardexSearchMode } from '../../domain/models/OwnerKardexQuery';

export interface OwnerKardexFiltersBarProps {
  mode: OwnerKardexSearchMode;
  query: string;
  hasSearched: boolean;
  isLoading: boolean;
  onModeChange: (nextMode: OwnerKardexSearchMode) => void;
  onQueryChange: (nextQuery: string) => void;
  onSubmit: () => void;
  onClear: () => void;
}

/**
 * OwnerKardexFiltersBar
 *
 * Pure presentational search toolbar rendered inside `PageLayout`'s anchored
 * `filters` slot. Supports switching between connection and client search modes.
 */
export const OwnerKardexFiltersBar: React.FC<OwnerKardexFiltersBarProps> = ({
  mode,
  query,
  hasSearched,
  isLoading,
  onModeChange,
  onQueryChange,
  onSubmit,
  onClear
}) => {
  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  const canSubmit = query.trim().length > 0 && !isLoading;

  return (
    <section className="op-kardex-filters-card">
      <div className="op-kardex-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'connection'}
          className={`op-kardex-tab ${mode === 'connection' ? 'is-active' : ''}`}
          onClick={() => onModeChange('connection')}
        >
          Consultar por Acometida
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'client'}
          className={`op-kardex-tab ${mode === 'client' ? 'is-active' : ''}`}
          onClick={() => onModeChange('client')}
        >
          Consultar por Cliente (Cédula / RUC)
        </button>
      </div>

      <form className="op-kardex-search-form" onSubmit={handleFormSubmit}>
        <div className="op-kardex-search-form__input">
          {mode === 'connection' ? (
            <InputCadastralKey
              label="Código de Acometida o Clave Catastral"
              size="small"
              leftIcon={<Hash size={14} />}
              value={query}
              onChange={(val) => onQueryChange(val)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onSubmit();
                }
              }}
              placeholder="Ej. 14-293"
            />
          ) : (
            <Input
              label="Cédula o RUC del Cliente"
              size="small"
              leftIcon={<UserCheck size={14} />}
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Ej. 1102548963"
            />
          )}
        </div>

        <div className="op-kardex-search-form__actions">
          <Button
            type="submit"
            size="xs"
            variant="primary"
            isLoading={isLoading}
            disabled={!canSubmit}
            leftIcon={<Search size={14} />}
          >
            Buscar Kardex
          </Button>
          {(hasSearched || query.trim().length > 0) && (
            <Button
              type="button"
              size="xs"
              variant="ghost"
              color="secondary"
              disabled={isLoading}
              onClick={onClear}
              leftIcon={<RotateCcw size={13} />}
            >
              Limpiar
            </Button>
          )}
        </div>
      </form>
    </section>
  );
};
