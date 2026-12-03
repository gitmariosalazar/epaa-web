import React, { useMemo } from 'react';
import { FaSave, FaTimes, FaSearch, FaEye } from 'react-icons/fa';
import { FaSchoolLock } from 'react-icons/fa6';
import { GrClear } from 'react-icons/gr';
import { useTranslation } from 'react-i18next';
import { InputCadastralKey } from '@/shared/presentation/components/Input/InputCadastralKey';
import { DatePicker } from '@/shared/presentation/components/DatePicker/DatePicker';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import type { ReadingInfo } from '../../domain/models/ReadingInfoResponse';
import { dateService } from '@/shared/infrastructure/services/EcuadorDateService';
import { computeAllowedMonthlyDateRange } from '../../application/usecases/monthly-special-update/ValidateMonthlySpecialReadingUseCase';

/**
 * Interface Segregation Principle (ISP):
 * Receives only the exact inputs and callbacks needed by the monthly update toolbar.
 */
export interface MonthlySpecialReadingToolbarProps {
  cadastralKeyInput: string;
  setCadastralKeyInput: (val: string) => void;
  selectedMonth: string;
  onMonthChange: (val: string) => void;
  handleSearch: () => void;
  handleSave: () => void;
  handleCancel: () => void;
  isLoadingInfo: boolean;
  isSubmitting: boolean;
  readingInfo: ReadingInfo | null;
  hasAnyLoadedData: boolean;
  minDate?: string;
  maxDate?: string;
  onViewSelectedReading?: (
    cadastralKey: string,
    yearAndMonth: string
  ) => void;
}

export const MonthlySpecialReadingToolbar: React.FC<
  MonthlySpecialReadingToolbarProps
> = ({
  cadastralKeyInput,
  setCadastralKeyInput,
  selectedMonth,
  onMonthChange,
  handleSearch,
  handleSave,
  handleCancel,
  isLoadingInfo,
  isSubmitting,
  readingInfo,
  hasAnyLoadedData,
  minDate,
  maxDate,
  onViewSelectedReading
}) => {
    const { t } = useTranslation();

    const defaultAllowedRange = useMemo(
      () =>
        computeAllowedMonthlyDateRange(
          dateService.getCurrentMonthString(),
          dateService.getCurrentDateString()
        ),
      []
    );

    const minDateProgramada = minDate ?? defaultAllowedRange.minDate;
    const maxDateProgramada = maxDate ?? defaultAllowedRange.maxDate;

    return (
      <div className="cr-toolbar" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
        {/* Search Area: Cadastral Key + Month Picker */}
        <form
          className="cr-search-area"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '0.5rem'
          }}
          onSubmit={(e) => {
            e.preventDefault();
            handleSearch();
          }}
        >
          <InputCadastralKey
            className="entry-filter-input"
            placeholder="Ingrese la clave catastral (Ej: 12-364)"
            value={cadastralKeyInput}
            onChange={(val) => setCadastralKeyInput(val)}
            leftIcon={<FaSchoolLock />}
            size="small"
            required={true}
          />

          <div style={{ minWidth: '175px' }}>
            <Tooltip
              content="Seleccione el mes de la lectura a actualizar"
              followCursor={false}
            >
              <DatePicker
                size="small"
                view="month"
                value={selectedMonth}
                onChange={(val: string) => {
                  if (val) {
                    onMonthChange(val.substring(0, 7));
                  }
                }}
                minDate={minDateProgramada}
                maxDate={maxDateProgramada}
              />
            </Tooltip>
          </div>

          <Button
            type="submit"
            className="cr-search-btn"
            disabled={isLoadingInfo}
            leftIcon={<FaSearch />}
            size="xs"
          >
            {isLoadingInfo ? t('common.searching') : t('common.search')}
          </Button>
        </form>

        {/* Action Buttons Area */}
        <div className="cr-actions">
          <Button
            className="cr-action-btn"
            color="success"
            onClick={handleSave}
            disabled={!readingInfo || !readingInfo.permitReading || isSubmitting}
            leftIcon={<FaSave />}
            size="xs"
          >
            {isSubmitting ? 'Guardando...' : 'Guardar'}
          </Button>

          <Button
            className="cr-action-btn"
            color="error"
            onClick={handleCancel}
            disabled={!hasAnyLoadedData}
            leftIcon={<FaTimes />}
            size="xs"
          >
            Cancelar
          </Button>

          <Button
            className="cr-action-btn"
            color="warning"
            onClick={handleCancel}
            disabled={!hasAnyLoadedData}
            leftIcon={<GrClear />}
            size="xs"
          >
            Limpiar
          </Button>

          <Tooltip
            content="Ver detalle de la lectura del mes seleccionado"
            followCursor={false}
          >
            <Button
              className="cr-action-btn"
              color="primary"
              onClick={() => {
                if (onViewSelectedReading && readingInfo) {
                  onViewSelectedReading(
                    readingInfo.cadastralKey,
                    readingInfo.monthReading || selectedMonth
                  );
                }
              }}
              disabled={!readingInfo}
              leftIcon={<FaEye />}
              size="xs"
              circle
            />
          </Tooltip>
        </div>
      </div>
    );
  };
