import React, { useState, useMemo, useEffect } from 'react';
import { Calendar, Download, Filter, RefreshCw, RotateCcw } from 'lucide-react';
import {
  DatePicker,
  DateRangePicker
} from '@/shared/presentation/components/DatePicker';
import type {
  AdvanceDashboardStatsFilter,
  DashboardDateFilterApplied,
  DashboardDateFilterMode
} from '../../../domain/models/DashboardStats';
import {
  getFirstDayOfMonthIso,
  getTodayEcuadorIsoDate,
  subtractDaysIso,
  validateDashboardDateFilter
} from '../../../domain/utils/dashboardDateFilter.utils';
import styles from '../../pages/ConnectionsDashboardPage/ConnectionsDashboardPage.module.css';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { Select } from '@/shared/presentation/components/Input/Select';
import { Button } from '@/shared/presentation/components/Button/Button';

interface DashboardDateFilterBarProps {
  appliedMeta?: DashboardDateFilterApplied;
  availableSectors: number[];
  availableZones: number[];
  isRefreshing: boolean;
  onApplyFilter: (filter: AdvanceDashboardStatsFilter) => void;
  onExportExcel?: () => void;
}

type DatePresetKey = 'today' | 'yesterday' | 'last7' | 'last30' | 'thisMonth';

export const DashboardDateFilterBar: React.FC<DashboardDateFilterBarProps> = ({
  appliedMeta,
  availableSectors,
  availableZones,
  isRefreshing,
  onApplyFilter,
  onExportExcel
}) => {
  const todayIso = useMemo(() => getTodayEcuadorIsoDate(), []);

  const [mode, setMode] = useState<DashboardDateFilterMode>('single');
  const [singleDate, setSingleDate] = useState<string>(
    appliedMeta?.fechaReferencia ?? todayIso
  );
  const [startDate, setStartDate] = useState<string>(
    appliedMeta?.fechaInicio ?? subtractDaysIso(todayIso, 6)
  );
  const [endDate, setEndDate] = useState<string>(
    appliedMeta?.fechaFin ?? todayIso
  );
  const [selectedSector, setSelectedSector] = useState<string>(
    appliedMeta?.sector !== null && appliedMeta?.sector !== undefined
      ? String(appliedMeta.sector)
      : ''
  );
  const [selectedZone, setSelectedZone] = useState<string>(
    appliedMeta?.zonaId !== null && appliedMeta?.zonaId !== undefined
      ? String(appliedMeta.zonaId)
      : ''
  );
  const [activePreset, setActivePreset] = useState<DatePresetKey | null>(
    'today'
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!appliedMeta) return;
    if (appliedMeta.fechaInicio === appliedMeta.fechaFin) {
      setSingleDate(appliedMeta.fechaReferencia);
    } else {
      setStartDate(appliedMeta.fechaInicio);
      setEndDate(appliedMeta.fechaFin);
    }
  }, [appliedMeta]);

  const buildScopeFields = (): Pick<
    AdvanceDashboardStatsFilter,
    'sector' | 'zoneId'
  > => ({
    ...(selectedSector !== '' ? { sector: Number(selectedSector) } : {}),
    ...(selectedZone !== '' ? { zoneId: Number(selectedZone) } : {})
  });

  const handleSingleDateChange = (nextDate: string) => {
    setValidationError(null);
    setActivePreset(null);

    if (!nextDate) {
      setSingleDate(todayIso);
      setActivePreset('today');
      onApplyFilter({ date: todayIso, ...buildScopeFields() });
      return;
    }

    const filter: AdvanceDashboardStatsFilter = {
      date: nextDate,
      ...buildScopeFields()
    };
    const errorMessage = validateDashboardDateFilter(filter);
    if (errorMessage) {
      setValidationError(errorMessage);
      return;
    }

    setSingleDate(nextDate);
    onApplyFilter(filter);
  };

  const handleRangeChange = (nextStart: string, nextEnd: string) => {
    setValidationError(null);
    setActivePreset(null);

    if (!nextStart || !nextEnd) {
      setMode('single');
      setSingleDate(todayIso);
      setStartDate(subtractDaysIso(todayIso, 6));
      setEndDate(todayIso);
      setActivePreset('today');
      onApplyFilter({ date: todayIso, ...buildScopeFields() });
      return;
    }

    const filter: AdvanceDashboardStatsFilter =
      nextStart === nextEnd
        ? { date: nextStart, ...buildScopeFields() }
        : {
          startDate: nextStart,
          endDate: nextEnd,
          date: nextEnd,
          ...buildScopeFields()
        };

    const errorMessage = validateDashboardDateFilter(filter);
    if (errorMessage) {
      setValidationError(errorMessage);
      return;
    }

    setStartDate(nextStart);
    setEndDate(nextEnd);
    onApplyFilter(filter);
  };

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    const filter: AdvanceDashboardStatsFilter =
      mode === 'single'
        ? { date: singleDate, ...buildScopeFields() }
        : { startDate, endDate, date: endDate, ...buildScopeFields() };

    const errorMessage = validateDashboardDateFilter(filter);
    if (errorMessage) {
      setValidationError(errorMessage);
      return;
    }

    setValidationError(null);
    onApplyFilter(filter);
  };

  const handlePreset = (preset: DatePresetKey) => {
    const today = getTodayEcuadorIsoDate();
    setValidationError(null);
    setActivePreset(preset);
    const scope = buildScopeFields();

    if (preset === 'today') {
      setMode('single');
      setSingleDate(today);
      onApplyFilter({ date: today, ...scope });
      return;
    }

    if (preset === 'yesterday') {
      const yesterday = subtractDaysIso(today, 1);
      setMode('single');
      setSingleDate(yesterday);
      onApplyFilter({ date: yesterday, ...scope });
      return;
    }

    if (preset === 'last7') {
      const start = subtractDaysIso(today, 6);
      setMode('range');
      setStartDate(start);
      setEndDate(today);
      onApplyFilter({ startDate: start, endDate: today, date: today, ...scope });
      return;
    }

    if (preset === 'last30') {
      const start = subtractDaysIso(today, 29);
      setMode('range');
      setStartDate(start);
      setEndDate(today);
      onApplyFilter({ startDate: start, endDate: today, date: today, ...scope });
      return;
    }

    const monthStart = getFirstDayOfMonthIso(today);
    setMode('range');
    setStartDate(monthStart);
    setEndDate(today);
    onApplyFilter({
      startDate: monthStart,
      endDate: today,
      date: today,
      ...scope
    });
  };

  const handleReset = () => {
    const today = getTodayEcuadorIsoDate();
    setMode('single');
    setSingleDate(today);
    setStartDate(subtractDaysIso(today, 6));
    setEndDate(today);
    setSelectedSector('');
    setSelectedZone('');
    setActivePreset('today');
    setValidationError(null);
    onApplyFilter({ date: today });
  };

  const appliedLabel = useMemo(() => {
    const parts: string[] = [];
    if (!appliedMeta) {
      parts.push(`Fecha: ${todayIso}`);
    } else if (appliedMeta.fechaInicio === appliedMeta.fechaFin) {
      parts.push(`Fecha: ${appliedMeta.fechaReferencia}`);
    } else {
      parts.push(`Rango: ${appliedMeta.fechaInicio} → ${appliedMeta.fechaFin}`);
    }
    if (appliedMeta?.sector !== null && appliedMeta?.sector !== undefined) {
      parts.push(`Sector ${appliedMeta.sector}`);
    }
    if (appliedMeta?.zonaId !== null && appliedMeta?.zonaId !== undefined) {
      parts.push(`Zona ${appliedMeta.zonaId}`);
    }
    return parts.join(' | ');
  }, [appliedMeta, todayIso]);

  return (
    <section className={styles.filterBarCard}>
      <div className={styles.filterBarTopRow}>
        <div className={styles.filterTitleGroup}>
          <Filter size={16} />
          <span className={styles.filterBarTitle}>
            Filtros de Avance (Fecha, Sector y Zona)
          </span>
          <ColorChip variant="soft" label={appliedLabel} color="#00aeff" size='xs' icon={<Calendar size={14} />} />
          {isRefreshing && (
            <span className={styles.refreshingPill}>
              <RefreshCw size={13} className="animate-spin" />
              Actualizando...
            </span>
          )}
        </div>

        <div className={styles.presetGroup}>
          <button
            type="button"
            className={`${styles.presetButton} ${activePreset === 'today' ? styles.presetActive : ''}`}
            onClick={() => handlePreset('today')}
            disabled={isRefreshing}
          >
            Hoy
          </button>
          <button
            type="button"
            className={`${styles.presetButton} ${activePreset === 'yesterday' ? styles.presetActive : ''}`}
            onClick={() => handlePreset('yesterday')}
            disabled={isRefreshing}
          >
            Ayer
          </button>
          <button
            type="button"
            className={`${styles.presetButton} ${activePreset === 'last7' ? styles.presetActive : ''}`}
            onClick={() => handlePreset('last7')}
            disabled={isRefreshing}
          >
            Últimos 7 días
          </button>
          <button
            type="button"
            className={`${styles.presetButton} ${activePreset === 'last30' ? styles.presetActive : ''}`}
            onClick={() => handlePreset('last30')}
            disabled={isRefreshing}
          >
            Últimos 30 días
          </button>
          <button
            type="button"
            className={`${styles.presetButton} ${activePreset === 'thisMonth' ? styles.presetActive : ''}`}
            onClick={() => handlePreset('thisMonth')}
            disabled={isRefreshing}
          >
            Este mes
          </button>
        </div>
      </div>

      <form className={styles.filterControlsRow} onSubmit={handleApply}>
        <div className={styles.modeSwitch}>
          <button
            type="button"
            className={`${styles.modeButton} ${mode === 'single' ? styles.modeActive : ''}`}
            onClick={() => {
              setMode('single');
              setValidationError(null);
            }}
          >
            Fecha puntual
          </button>
          <button
            type="button"
            className={`${styles.modeButton} ${mode === 'range' ? styles.modeActive : ''}`}
            onClick={() => {
              setMode('range');
              setValidationError(null);
            }}
          >
            Rango de fechas
          </button>
        </div>

        {mode === 'single' ? (
          <div className={styles.datePickerSlot}>
            <DatePicker
              value={singleDate}
              maxDate={todayIso}
              disabled={isRefreshing}
              size="xs"
              width="180px"
              label="Fecha"
              onChange={handleSingleDateChange}
            />
          </div>
        ) : (
          <DateRangePicker
            startDate={startDate}
            endDate={endDate}
            maxDate={todayIso}
            disabled={isRefreshing}
            size="xs"
            label="Fecha Desde -> Fecha Hasta"
            onChange={handleRangeChange}
          />
        )}

        <label className={styles.dateInputGroup}>
          <span>Sector</span>
          <Select
            value={selectedSector}
            onChange={(e) => setSelectedSector(e.target.value)}
            size='small'
          >
            <option value="">Todos los sectores</option>
            {availableSectors.map((sec) => (
              <option key={sec} value={String(sec)}>
                Sector {sec}
              </option>
            ))}
          </Select>
        </label>

        <label className={styles.dateInputGroup}>
          <span>Zona</span>
          <Select
            value={selectedZone}
            onChange={(e) => setSelectedZone(e.target.value)}
            size='small'
          >
            <option value="">Todas las zonas</option>
            {availableZones.map((zone) => (
              <option key={zone} value={String(zone)}>
                Zona {zone}
              </option>
            ))}
          </Select>
        </label>

        <div className={styles.filterActions}>
          <Button
            type="submit"
            disabled={isRefreshing}
            size='xs'
          >
            <Filter size={14} /> Consultar
          </Button>
          <Button
            type="button"
            onClick={handleReset}
            disabled={isRefreshing}
            title="Restablecer filtros a hoy"
            size='xs'
            variant='dashed'
            color='warning'
          >
            <RotateCcw size={14} /> Limpiar
          </Button>
          {onExportExcel && (
            <Button
              type="button"
              onClick={onExportExcel}
              disabled={isRefreshing}
              size='xs'
              title="Exportar reporte completo a Excel"
              variant='dashed'
              color='success'
            >
              <Download size={14} /> Excel
            </Button>
          )}
        </div>
      </form>

      {validationError && (
        <p className={styles.filterValidationError}>{validationError}</p>
      )}
    </section>
  );
};
