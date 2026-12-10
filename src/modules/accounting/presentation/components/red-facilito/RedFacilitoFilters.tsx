import React from 'react';
import '../../styles/entry-data/EntryDataFilters.css';
import { Search, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { VscSymbolString } from 'react-icons/vsc';
import { FaFileInvoiceDollar } from 'react-icons/fa';
import { Button } from '@/shared/presentation/components/Button/Button';
import { DatePicker } from '@/shared/presentation/components/DatePicker';
import { Select } from '@/shared/presentation/components/Input/Select';
import { Input } from '@/shared/presentation/components/Input/Input';
import type { RedFacilitoTab } from '../../hooks/red-facilito/useRedFacilitoViewModel';

const VALIDATION_OPTIONS = ['OK', 'DIFERENCIA'] as const;

export interface RedFacilitoFiltersProps {
  activeTab: RedFacilitoTab;
  date: string;
  onDateChange: (val: string) => void;
  onFetch: () => void;
  isLoading: boolean;
  searchQuery: string;
  onSearchQueryChange: (val: string) => void;
  selectedTitleCode: string;
  onTitleCodeChange: (val: string) => void;
  titleCodeList: string[];
  selectedPaymentMethod: string;
  onPaymentMethodChange: (val: string) => void;
  paymentMethodList: string[];
  selectedValidation: string;
  onValidationChange: (val: string) => void;
}

export const RedFacilitoFilters: React.FC<RedFacilitoFiltersProps> = ({
  activeTab,
  date,
  onDateChange,
  onFetch,
  isLoading,
  searchQuery,
  onSearchQueryChange,
  selectedTitleCode,
  onTitleCodeChange,
  titleCodeList,
  selectedPaymentMethod,
  onPaymentMethodChange,
  paymentMethodList,
  selectedValidation,
  onValidationChange
}) => {
  const { t } = useTranslation();
  const canFetch = !isLoading && Boolean(date);

  return (
    <div className="entry-filters">
      <div className="filter-section-left">
        <div className="filter-group">
          <label className="filter-label">Fecha de Cierre (16:00–16:00)</label>
          <div className="filter-input-wrapper">
            <DatePicker
              size="small"
              value={date}
              onChange={onDateChange}
              disabled={isLoading}
            />
          </div>
        </div>

        <Button
          onClick={onFetch}
          disabled={!canFetch}
          size="xs"
          isLoading={isLoading}
        >
          {!isLoading && <Search size={18} />}
          {isLoading ? t('common.loading', 'Cargando...') : t('common.fetch', 'Consultar')}
        </Button>

        <div className="filter-group filter-group--search">
          <label className="filter-label">{t('common.search', 'Buscar')}</label>
          <div className="filter-input-wrapper">
            <Input
              type="text"
              placeholder={
                activeTab === 'detail'
                  ? 'Cédula, cliente, clave, ingreso o título...'
                  : t('common.searchPlaceholder', 'Buscar...')
              }
              value={searchQuery}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                onSearchQueryChange(e.target.value)
              }
              size="small"
              leftIcon={<Search size={16} />}
            />
          </div>
        </div>
      </div>

      <div className="filter-section-right">
        <div className="entry-filter-group">
          <label className="entry-filter-label">
            {t('entryData.filters.titleCode', 'Código T.')}
          </label>
          <div className="entry-filter-input-wrapper">
            <Select
              value={selectedTitleCode}
              onChange={(e) => onTitleCodeChange(e.target.value)}
              size="small"
              leftIcon={<VscSymbolString size={18} />}
            >
              <option value="">
                {t('entryData.filters.allTitleCodes', 'Todos')}
              </option>
              {titleCodeList.map((tc) => (
                <option key={tc} value={tc}>
                  {tc}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="entry-filter-group">
          <label className="entry-filter-label">
            {t('entryData.filters.paymentMethod', 'Método de Pago')}
          </label>
          <div className="entry-filter-input-wrapper">
            <Select
              value={selectedPaymentMethod}
              onChange={(e) => onPaymentMethodChange(e.target.value)}
              size="small"
              leftIcon={<FaFileInvoiceDollar size={18} />}
            >
              <option value="">
                {t('entryData.filters.allMethods', 'Todos')}
              </option>
              {paymentMethodList.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="entry-filter-group">
          <label className="entry-filter-label">Validación</label>
          <div className="filter-input-wrapper">
            <Select
              value={selectedValidation}
              onChange={(e) => onValidationChange(e.target.value)}
              size="small"
              leftIcon={<ShieldCheck size={16} />}
            >
              <option value="">Todos</option>
              {VALIDATION_OPTIONS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </div>
    </div>
  );
};
