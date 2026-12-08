import React from 'react';
import { FaSearch } from 'react-icons/fa';
import { Input } from '@/shared/presentation/components/Input/Input';
import { Button } from '@/shared/presentation/components/Button/Button';
import { GrClear } from 'react-icons/gr';
import { FaSchoolLock } from 'react-icons/fa6';
import { useTranslation } from 'react-i18next';

export interface SearchToolbarProps {
  cadastralKeyInput: string;
  setCadastralKeyInput: (val: string) => void;
  handleSearch: () => void;
  handleCancel: () => void;
  isLoadingInfo: boolean;
  isSubmitting?: boolean;
  readingInfo?: any;
  hasData?: boolean;
  method?: 'create' | 'update';
}

/**
 * SearchToolbar
 *
 * SOLID Principles:
 * - SRP: Handles search input and clear trigger.
 * - ISP: Exposes only needed search parameters and callbacks.
 */
export const SearchToolbar: React.FC<SearchToolbarProps> = ({
  cadastralKeyInput,
  setCadastralKeyInput,
  handleSearch,
  handleCancel,
  isLoadingInfo,
  readingInfo,
  hasData
}) => {
  const { t } = useTranslation();
  const canClear = Boolean(hasData ?? readingInfo ?? cadastralKeyInput);

  return (
    <div className="cr-toolbar">
      {/* Search Area */}
      <div
        className="cr-search-area"
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleSearch();
          }
        }}
      >
        <Input
          className="entry-filter-input"
          placeholder="Cédula, RUC o Clave Catastral (Ej: 1003938477 ó 14-293)"
          value={cadastralKeyInput}
          onChange={(e) => setCadastralKeyInput(e.target.value)}
          leftIcon={<FaSchoolLock />}
          size="small"
          required={false}
        />
        <Button
          type="button"
          onClick={handleSearch}
          className="cr-search-btn"
          disabled={isLoadingInfo}
          leftIcon={<FaSearch />}
          size="xs"
        >
          {isLoadingInfo ? t('common.searching') : t('common.search')}
        </Button>
      </div>

      {/* Action Buttons Area */}
      <div className="cr-actions">
        <Button
          type="button"
          className="cr-action-btn"
          color="warning"
          onClick={handleCancel}
          disabled={!canClear || isLoadingInfo}
          leftIcon={<GrClear />}
          size="xs"
        >
          Limpiar
        </Button>
      </div>
    </div>
  );
};
