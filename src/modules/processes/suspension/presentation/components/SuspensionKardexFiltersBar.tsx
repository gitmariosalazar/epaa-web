import React from 'react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { Select } from '@/shared/presentation/components/Input/Select';
import { RotateCcw, Search } from 'lucide-react';
import type { SuspensionType } from '../../domain/dto/suspension-process.dto';
import type { SuspensionKardexFilters } from '../../domain/models/SuspensionKardexQuery';
import { SUSPENSION_KARDEX_TYPE_OPTIONS } from '../config/suspensionKardexConfig';

export interface SuspensionKardexFiltersBarProps {
  filters: SuspensionKardexFilters;
  hasCustomFilters: boolean;
  isLoading: boolean;
  onConnectionChange: (value: string) => void;
  onClientChange: (value: string) => void;
  onTypeChange: (value: SuspensionType | '') => void;
  onSubmit: () => void;
  onReset: () => void;
}

/**
 * SuspensionKardexFiltersBar
 *
 * Pure presentational filter toolbar rendered inside `PageLayout`'s anchored
 * `filters` slot. Supports keyboard Enter submission and one-click reset.
 */
export const SuspensionKardexFiltersBar: React.FC<
  SuspensionKardexFiltersBarProps
> = ({
  filters,
  hasCustomFilters,
  isLoading,
  onConnectionChange,
  onClientChange,
  onTypeChange,
  onSubmit,
  onReset
}) => {
  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <section className="sp-kardex-filters-card">
      <form className="sp-kardex-filters" onSubmit={handleFormSubmit}>
        <div className="sp-kardex__filter--connection">
          <Input
            label="Código de Acometida"
            size="small"
            leftIcon={<Search size={13} />}
            value={filters.connectionId}
            onChange={(e) => onConnectionChange(e.target.value)}
            placeholder="Ej. 14-293"
          />
        </div>

        <div className="sp-kardex__filter--client">
          <Input
            label="Cédula / RUC Titular"
            size="small"
            leftIcon={<Search size={13} />}
            value={filters.clientId}
            onChange={(e) => onClientChange(e.target.value)}
            placeholder="Ej. 1001590650"
          />
        </div>

        <div className="sp-kardex__filter--type">
          <Select
            label="Modalidad"
            size="small"
            value={filters.suspensionType}
            onChange={(e) =>
              onTypeChange(e.target.value as SuspensionType | '')
            }
          >
            {SUSPENSION_KARDEX_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value || 'ALL'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>

        <div className="sp-kardex-filters__actions">
          <Button
            type="submit"
            size="xs"
            variant="dashed"
            disabled={isLoading}
            leftIcon={<Search size={14} />}
          >
            Filtrar
          </Button>
          {hasCustomFilters && (
            <Button
              type="button"
              size="xs"
              variant="ghost"
              color="secondary"
              disabled={isLoading}
              onClick={onReset}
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
