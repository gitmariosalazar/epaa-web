import React from 'react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { Select } from '@/shared/presentation/components/Input/Select';
import { RotateCcw, Search } from 'lucide-react';
import type {
  BenefitRecordStatus,
  BenefitType
} from '../../domain/dto/benefit-process.dto';
import type { BenefitRecordsFilters } from '../../domain/models/BenefitRecordsQuery';
import {
  BENEFIT_RECORD_STATUS_OPTIONS,
  BENEFIT_RECORD_TYPE_OPTIONS
} from '../config/benefitRecordsConfig';

export interface BenefitRecordsFiltersBarProps {
  filters: BenefitRecordsFilters;
  hasCustomFilters: boolean;
  isLoading: boolean;
  onBenefitTypeChange: (value: BenefitType | '') => void;
  onStatusChange: (value: BenefitRecordStatus | '') => void;
  onConnectionIdChange: (value: string) => void;
  onClientIdChange: (value: string) => void;
  onSubmit: () => void;
  onReset: () => void;
}

/**
 * BenefitRecordsFiltersBar
 *
 * Pure presentational filter toolbar rendered inside `PageLayout`'s anchored
 * `filters` slot. Supports keyboard Enter submission and one-click reset.
 */
export const BenefitRecordsFiltersBar: React.FC<
  BenefitRecordsFiltersBarProps
> = ({
  filters,
  hasCustomFilters,
  isLoading,
  onBenefitTypeChange,
  onStatusChange,
  onConnectionIdChange,
  onClientIdChange,
  onSubmit,
  onReset
}) => {
  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <section className="bp-records-filters-card">
      <form className="bp-records-filters" onSubmit={handleFormSubmit}>
        <div className="bp-records__filter--type">
          <Select
            label="Tipo de Beneficio"
            size="small"
            value={filters.benefitType}
            onChange={(e) =>
              onBenefitTypeChange(e.target.value as BenefitType | '')
            }
          >
            {BENEFIT_RECORD_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value || 'ALL_TYPES'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>

        <div className="bp-records__filter--status">
          <Select
            label="Estado"
            size="small"
            value={filters.status}
            onChange={(e) =>
              onStatusChange(e.target.value as BenefitRecordStatus | '')
            }
          >
            {BENEFIT_RECORD_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value || 'ALL_STATUSES'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>

        <div className="bp-records__filter--connection">
          <Input
            label="Acometida / Resolución"
            size="small"
            leftIcon={<Search size={13} />}
            value={filters.connectionId}
            onChange={(e) => onConnectionIdChange(e.target.value)}
            placeholder="Ej. 14-293"
          />
        </div>

        <div className="bp-records__filter--client">
          <Input
            label="Cédula Beneficiario"
            size="small"
            leftIcon={<Search size={13} />}
            value={filters.clientId}
            onChange={(e) => onClientIdChange(e.target.value)}
            placeholder="Ej. 1001590650"
          />
        </div>

        <div className="bp-records-filters__actions">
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
