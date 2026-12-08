import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  CheckCircle2,
  Droplets,
  Layers,
  Maximize2,
  Minimize2,
  Receipt,
  RefreshCw,
  SearchX,
  TrendingUp,
  Users
} from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import {
  MultiLineChart,
  type MultiLineSerie
} from '@/shared/presentation/components/Charts/MultiLineChart';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';
import { Select } from '@/shared/presentation/components/Input/Select';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import {
  Table,
  type Column,
  type RowColor,
  type TotalRow
} from '@/shared/presentation/components/Table/Table';
import type { TankMonthlySummary } from '../../../domain/models/TankAnalytics';
import { TankAnalyticsSummaryCalculator } from '../../../domain/services/TankAnalyticsSummaryCalculator';
import { useTankMonthlySummaryViewModel } from '../../hooks/useTankMonthlySummaryViewModel';
import styles from './TankAnalyticsModal.module.css';

const AVAILABLE_YEARS = [2026, 2025, 2024, 2023, 2022];

const EVOLUTION_SERIES: MultiLineSerie[] = [
  {
    dataKey: 'totalConsumptionM3',
    name: 'Consumo (m³)',
    color: '#0ea5e9',
    glow: true,
    strokeWidth: 3
  },
  {
    dataKey: 'totalBilledMonth',
    name: 'Facturado ($)',
    color: '#6366f1',
    glow: true,
    strokeWidth: 3
  },
  {
    dataKey: 'collectedAmountMonth',
    name: 'Recaudado ($)',
    color: '#10b981',
    glow: true,
    strokeWidth: 3
  },
  {
    dataKey: 'overdueBalanceMonth',
    name: 'Saldo Mora ($)',
    color: '#ef4444',
    strokeDasharray: '5 3',
    strokeWidth: 2
  }
];

type MonthlySortConfig = {
  key: keyof TankMonthlySummary | string;
  direction: 'asc' | 'desc';
} | null;

function formatNumber(value: number, decimals = 2): string {
  return value.toLocaleString('es-EC', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

function formatInteger(value: number): string {
  return Math.round(value).toLocaleString('es-EC');
}

function formatCurrency(value: number): string {
  return `$${formatNumber(value, 2)}`;
}

function renderEvolutionTooltip(row: TankMonthlySummary): React.ReactNode {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          fontWeight: 800,
          fontSize: '0.84rem',
          color: 'var(--text-primary)',
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: '4px'
        }}
      >
        <Calendar size={13} color="#0ea5e9" />
        <span>{row.consumptionMonth}</span>
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: '16px',
          fontSize: '0.78rem'
        }}
      >
        <span style={{ color: '#0ea5e9', fontWeight: 600 }}>Consumo</span>
        <strong>{formatNumber(row.totalConsumptionM3, 2)} m³</strong>
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: '16px',
          fontSize: '0.78rem'
        }}
      >
        <span style={{ color: '#6366f1', fontWeight: 600 }}>Facturado</span>
        <strong>{formatCurrency(row.totalBilledMonth)}</strong>
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: '16px',
          fontSize: '0.78rem'
        }}
      >
        <span style={{ color: '#10b981', fontWeight: 600 }}>Recaudado</span>
        <strong>{formatCurrency(row.collectedAmountMonth)}</strong>
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: '16px',
          fontSize: '0.78rem'
        }}
      >
        <span style={{ color: '#ef4444', fontWeight: 600 }}>Saldo Mora</span>
        <strong>{formatCurrency(row.overdueBalanceMonth)}</strong>
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: '16px',
          fontSize: '0.73rem',
          color: 'var(--text-secondary)',
          borderTop: '1px dashed var(--border-color)',
          paddingTop: '4px'
        }}
      >
        <span>Acometidas: {formatInteger(row.connectionsRead)}</span>
        <span>
          Pagadas: {formatInteger(row.paidBills)} | Mora:{' '}
          {formatInteger(row.overduePendingBills)}
        </span>
      </div>
    </div>
  );
}

function isMonthlySummaryKey(
  key: keyof TankMonthlySummary | string
): key is keyof TankMonthlySummary {
  const validKeys: readonly (keyof TankMonthlySummary)[] = [
    'consumptionMonth',
    'connectionsRead',
    'totalConsumptionM3',
    'averageConsumptionM3',
    'maxConsumptionM3',
    'zeroConsumptionReadings',
    'totalBilledWater',
    'totalBilledThirdParties',
    'surchargesGenerated',
    'totalBilledInterest',
    'totalBilledMonth',
    'collectedAmountMonth',
    'paidBills',
    'overduePendingBills',
    'overdueBalanceMonth'
  ];
  return (validKeys as readonly string[]).includes(String(key));
}

export interface TankMonthlySummaryModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly tankCode: string | null;
  readonly tankName: string | null;
}

export const TankMonthlySummaryModal: React.FC<TankMonthlySummaryModalProps> = ({
  isOpen,
  onClose,
  tankCode,
  tankName
}) => {
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [excludeDecember, setExcludeDecember] = useState<boolean>(true);
  const [showChart, setShowChart] = useState<boolean>(true);
  const [isTableExpanded, setIsTableExpanded] = useState<boolean>(false);
  const [sortConfig, setSortConfig] = useState<MonthlySortConfig>(null);

  const {
    monthlySummary,
    loadingMonthlySummary,
    errorMonthlySummary,
    fetchMonthlySummary,
    resetMonthlySummary
  } = useTankMonthlySummaryViewModel();

  useEffect(() => {
    if (!isOpen || !tankCode) {
      return;
    }

    void fetchMonthlySummary({
      year: selectedYear,
      tankCode,
      excludeDecember
    });
  }, [isOpen, tankCode, selectedYear, excludeDecember, fetchMonthlySummary]);

  const sortedSummary = useMemo(() => {
    if (!sortConfig || !isMonthlySummaryKey(sortConfig.key)) {
      return monthlySummary;
    }

    const sortKey = sortConfig.key;
    const multiplier = sortConfig.direction === 'asc' ? 1 : -1;

    return [...monthlySummary].sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return (aVal - bVal) * multiplier;
      }
      return String(aVal).localeCompare(String(bVal)) * multiplier;
    });
  }, [monthlySummary, sortConfig]);

  const totals = useMemo(
    () => TankAnalyticsSummaryCalculator.aggregateMonthlySummary(monthlySummary),
    [monthlySummary]
  );

  const getRowColor = useCallback(
    (row: TankMonthlySummary): RowColor | undefined => {
      if (row.overdueBalanceMonth === 0 && row.totalBilledMonth > 0) {
        return 'success';
      }
      if (
        row.totalBilledMonth > 0 &&
        row.overdueBalanceMonth / row.totalBilledMonth >= 0.3
      ) {
        return 'warning';
      }
      return undefined;
    },
    []
  );

  const columns = useMemo<Column<TankMonthlySummary>[]>(
    () => [
      {
        id: 'consumptionMonth',
        header: 'Mes',
        accessor: (row) => (
          <span className={`${styles.pill} ${styles.pillBlue} ${styles.pillMono}`}>
            <Calendar size={12} />
            {row.consumptionMonth}
          </span>
        ),
        sortable: true,
        sortKey: 'consumptionMonth'
      },
      {
        id: 'connectionsRead',
        header: 'Acometidas',
        accessor: (row) => (
          <span className={styles.cellInlineRight}>
            <Users size={12} className={styles.iconBlue} />
            <span className={styles.monoCell}>
              {formatInteger(row.connectionsRead)}
            </span>
          </span>
        ),
        isNumeric: true,
        sortable: true,
        sortKey: 'connectionsRead'
      },
      {
        id: 'totalConsumptionM3',
        header: 'Consumo m³',
        accessor: (row) => (
          <span className={styles.cellInlineRight}>
            <Droplets size={12} className={styles.iconBlue} />
            <span className={styles.valueBlue}>
              {formatNumber(row.totalConsumptionM3, 2)}
            </span>
          </span>
        ),
        isNumeric: true,
        sortable: true,
        sortKey: 'totalConsumptionM3'
      },
      {
        id: 'averageConsumptionM3',
        header: 'Prom. m³',
        accessor: (row) => (
          <span className={styles.monoCell}>
            {formatNumber(row.averageConsumptionM3, 2)}
          </span>
        ),
        isNumeric: true,
        sortable: true,
        sortKey: 'averageConsumptionM3'
      },
      {
        id: 'maxConsumptionM3',
        header: 'Máx. m³',
        accessor: (row) => (
          <span className={styles.valueIndigo}>
            {formatNumber(row.maxConsumptionM3, 2)}
          </span>
        ),
        isNumeric: true,
        sortable: true,
        sortKey: 'maxConsumptionM3'
      },
      {
        id: 'zeroConsumptionReadings',
        header: 'Cons. 0',
        accessor: (row) =>
          row.zeroConsumptionReadings > 0 ? (
            <span
              className={`${styles.pill} ${styles.pillWarning} ${styles.pillMono}`}
            >
              {formatInteger(row.zeroConsumptionReadings)}
            </span>
          ) : (
            <span className={styles.mutedValue}>0</span>
          ),
        isNumeric: true,
        sortable: true,
        sortKey: 'zeroConsumptionReadings'
      },
      {
        id: 'totalBilledWater',
        header: 'Agua',
        accessor: (row) => (
          <span className={styles.monoCell}>
            {formatCurrency(row.totalBilledWater)}
          </span>
        ),
        isNumeric: true,
        sortable: true,
        sortKey: 'totalBilledWater'
      },
      {
        id: 'totalBilledThirdParties',
        header: 'Terceros',
        accessor: (row) => (
          <span
            className={
              row.totalBilledThirdParties > 0
                ? styles.monoCell
                : styles.mutedValue
            }
          >
            {formatCurrency(row.totalBilledThirdParties)}
          </span>
        ),
        isNumeric: true,
        sortable: true,
        sortKey: 'totalBilledThirdParties'
      },
      {
        id: 'surchargesGenerated',
        header: 'Recargos',
        accessor: (row) => (
          <span
            className={
              row.surchargesGenerated > 0 ? styles.valueAmber : styles.mutedValue
            }
          >
            {formatCurrency(row.surchargesGenerated)}
          </span>
        ),
        isNumeric: true,
        sortable: true,
        sortKey: 'surchargesGenerated'
      },
      {
        id: 'totalBilledInterest',
        header: 'Intereses',
        accessor: (row) => (
          <span
            className={
              row.totalBilledInterest > 0 ? styles.valueAmber : styles.mutedValue
            }
          >
            {formatCurrency(row.totalBilledInterest)}
          </span>
        ),
        isNumeric: true,
        sortable: true,
        sortKey: 'totalBilledInterest'
      },
      {
        id: 'totalBilledMonth',
        header: 'Total Fact.',
        accessor: (row) => (
          <span className={styles.valueIndigo}>
            {formatCurrency(row.totalBilledMonth)}
          </span>
        ),
        isNumeric: true,
        sortable: true,
        sortKey: 'totalBilledMonth'
      },
      {
        id: 'collectedAmountMonth',
        header: 'Recaudado',
        accessor: (row) => (
          <span className={styles.valueGreen}>
            {formatCurrency(row.collectedAmountMonth)}
          </span>
        ),
        isNumeric: true,
        sortable: true,
        sortKey: 'collectedAmountMonth'
      },
      {
        id: 'paidBills',
        header: 'Pagadas',
        accessor: (row) => (
          <span
            className={`${styles.pill} ${styles.pillSuccess} ${styles.pillMono}`}
          >
            <CheckCircle2 size={12} />
            {formatInteger(row.paidBills)}
          </span>
        ),
        isNumeric: true,
        sortable: true,
        sortKey: 'paidBills'
      },
      {
        id: 'overduePendingBills',
        header: 'Mora (#)',
        accessor: (row) =>
          row.overduePendingBills > 0 ? (
            <span
              className={`${styles.pill} ${styles.pillWarning} ${styles.pillMono}`}
            >
              <AlertTriangle size={12} />
              {formatInteger(row.overduePendingBills)}
            </span>
          ) : (
            <span
              className={`${styles.pill} ${styles.pillSuccess} ${styles.pillMono}`}
            >
              0
            </span>
          ),
        isNumeric: true,
        sortable: true,
        sortKey: 'overduePendingBills'
      },
      {
        id: 'overdueBalanceMonth',
        header: 'Saldo Mora',
        accessor: (row) =>
          row.overdueBalanceMonth > 0 ? (
            <span
              className={`${styles.pill} ${styles.pillDanger} ${styles.pillMono}`}
            >
              {formatCurrency(row.overdueBalanceMonth)}
            </span>
          ) : (
            <span
              className={`${styles.pill} ${styles.pillSuccess} ${styles.pillMono}`}
            >
              {formatCurrency(0)}
            </span>
          ),
        isNumeric: true,
        sortable: true,
        sortKey: 'overdueBalanceMonth'
      }
    ],
    []
  );

  const totalRows = useMemo<TotalRow[]>(() => {
    if (monthlySummary.length === 0) {
      return [];
    }
    return [
      { label: 'Total', value: 'TOTAL ANUAL', columnId: 'consumptionMonth' },
      {
        label: 'Consumo m³',
        value: `${formatNumber(totals.totalConsumptionM3, 2)} m³`,
        columnId: 'totalConsumptionM3'
      },
      {
        label: 'Total Fact.',
        value: formatCurrency(totals.totalBilledMonth),
        columnId: 'totalBilledMonth',
        highlight: true
      },
      {
        label: 'Recaudado',
        value: formatCurrency(totals.totalCollectedMonth),
        columnId: 'collectedAmountMonth',
        percentage: `${formatNumber(totals.collectionEfficiencyPct, 1)}%`
      },
      {
        label: 'Pagadas',
        value: formatInteger(totals.totalPaidBills),
        columnId: 'paidBills'
      },
      {
        label: 'Mora (#)',
        value: formatInteger(totals.totalOverdueBills),
        columnId: 'overduePendingBills'
      },
      {
        label: 'Saldo Mora',
        value: formatCurrency(totals.totalOverdueBalance),
        columnId: 'overdueBalanceMonth',
        color: 'error',
        highlight: true
      }
    ];
  }, [monthlySummary.length, totals]);

  const handleSort = useCallback(
    (key: keyof TankMonthlySummary | string, direction: 'asc' | 'desc') => {
      setSortConfig({ key, direction });
    },
    []
  );

  const handleClose = (): void => {
    setSortConfig(null);
    setIsTableExpanded(false);
    resetMonthlySummary();
    onClose();
  };

  const handleRefresh = (): void => {
    if (!tankCode) return;
    void fetchMonthlySummary({
      year: selectedYear,
      tankCode,
      excludeDecember
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="full"
      headerColor="teal"
      icon={<BarChart3 size={22} color="#ffffff" />}
      title={
        <div className={styles.titleRow}>
          <span>Resumen Mensual — {tankName || tankCode || 'Tanque'}</span>
          {tankCode && (
            <span className={styles.codeBadge}>
              <Layers size={12} />
              {tankCode}
            </span>
          )}
        </div>
      }
      description={`Consumo, facturación, recaudación y saldo en mora del año ${selectedYear}`}
      footer={
        <div className={styles.footerBar}>
          <span className={styles.footerMeta}>
            <Calendar size={14} className={styles.iconBlue} />
            <span>
              <strong>{monthlySummary.length}</strong> meses reportados para{' '}
              <strong>{tankCode ?? 'N/A'}</strong> ({selectedYear})
            </span>
          </span>
          <div className={styles.footerActions}>
            <Button variant="outline" size="sm" onClick={handleClose}>
              Cerrar
            </Button>
          </div>
        </div>
      }
    >
      <div className={styles.container}>
        <div className={styles.toolbar}>
          <div className={styles.toolbarGroup}>
            <Select
              size="small"
              width={145}
              leftIcon={<Calendar size={14} className={styles.iconBlue} />}
              value={String(selectedYear)}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              aria-label="Seleccionar año"
            >
              {AVAILABLE_YEARS.map((year) => (
                <option key={year} value={year}>
                  Año {year}
                </option>
              ))}
            </Select>

            <label
              className={`${styles.togglePill} ${excludeDecember ? styles.togglePillActive : ''
                }`}
            >
              <input
                type="checkbox"
                checked={excludeDecember}
                disabled
                onChange={(e) => setExcludeDecember(e.target.checked)}
              />
              Excluir Diciembre
            </label>
          </div>

          <div className={styles.toolbarGroup}>
            {!isTableExpanded && (
              <Button
                variant="outline"
                color="indigo"
                size="xs"
                leftIcon={<TrendingUp size={14} />}
                onClick={() => setShowChart((prev) => !prev)}
              >
                {showChart ? 'Ocultar Gráfica' : 'Mostrar Gráfica'}
              </Button>
            )}
            <Button
              variant="outline"
              color="teal"
              size="xs"
              leftIcon={
                isTableExpanded ? (
                  <Minimize2 size={14} />
                ) : (
                  <Maximize2 size={14} />
                )
              }
              onClick={() => setIsTableExpanded((prev) => !prev)}
              title={
                isTableExpanded
                  ? 'Restaurar KPIs y gráfica'
                  : 'Expandir solo la tabla a pantalla completa del modal'
              }
            >
              {isTableExpanded ? 'Restaurar Vista' : 'Expandir Tabla'}
            </Button>
            <Button
              variant="dashed"
              color="sky"
              size="xs"
              leftIcon={
                <RefreshCw
                  size={14}
                  className={loadingMonthlySummary ? styles.spin : ''}
                />
              }
              onClick={handleRefresh}
              disabled={loadingMonthlySummary || !tankCode}
            >
              Actualizar
            </Button>
          </div>
        </div>

        {errorMonthlySummary && (
          <div className={styles.errorBox}>
            <AlertTriangle size={16} />
            <span>{errorMonthlySummary}</span>
          </div>
        )}

        {!isTableExpanded && (
          <>
            <div className={styles.kpiGrid}>
              <div className={`${styles.kpiCard} ${styles.kpiCardBlue}`}>
                <div className={styles.kpiBody}>
                  <span className={styles.kpiLabel}>Consumo Total</span>
                  <span className={`${styles.kpiValue} ${styles.kpiValueBlue}`}>
                    {formatNumber(totals.totalConsumptionM3, 2)} m³
                  </span>
                  <span className={styles.kpiSubtext}>
                    <Calendar size={12} />
                    Acumulado en {monthlySummary.length} meses
                  </span>
                </div>
                <div className={`${styles.kpiIconBadge} ${styles.kpiIconBlue}`}>
                  <Droplets size={19} />
                </div>
              </div>

              <div className={`${styles.kpiCard} ${styles.kpiCardIndigo}`}>
                <div className={styles.kpiBody}>
                  <span className={styles.kpiLabel}>Total Facturado</span>
                  <span
                    className={`${styles.kpiValue} ${styles.kpiValueIndigo}`}
                  >
                    {formatCurrency(totals.totalBilledMonth)}
                  </span>
                  <span className={styles.kpiSubtext}>
                    <Receipt size={12} />
                    {formatInteger(
                      totals.totalPaidBills + totals.totalOverdueBills
                    )}{' '}
                    facturas emitidas
                  </span>
                </div>
                <div
                  className={`${styles.kpiIconBadge} ${styles.kpiIconIndigo}`}
                >
                  <Receipt size={19} />
                </div>
              </div>

              <div className={`${styles.kpiCard} ${styles.kpiCardGreen}`}>
                <div className={styles.kpiBody}>
                  <span className={styles.kpiLabel}>Total Recaudado</span>
                  <span className={`${styles.kpiValue} ${styles.kpiValueGreen}`}>
                    {formatCurrency(totals.totalCollectedMonth)}
                  </span>
                  <span className={styles.kpiSubtext}>
                    <CheckCircle2 size={12} className={styles.iconGreen} />
                    Eficiencia:{' '}
                    <strong>
                      {formatNumber(totals.collectionEfficiencyPct, 2)}%
                    </strong>{' '}
                    ({formatInteger(totals.totalPaidBills)} pagadas)
                  </span>
                </div>
                <div
                  className={`${styles.kpiIconBadge} ${styles.kpiIconGreen}`}
                >
                  <CheckCircle2 size={19} />
                </div>
              </div>

              <div className={`${styles.kpiCard} ${styles.kpiCardRed}`}>
                <div className={styles.kpiBody}>
                  <span className={styles.kpiLabel}>Saldo en Mora</span>
                  <span className={`${styles.kpiValue} ${styles.kpiValueRed}`}>
                    {formatCurrency(totals.totalOverdueBalance)}
                  </span>
                  <span className={styles.kpiSubtext}>
                    <AlertTriangle size={12} className={styles.iconRed} />
                    {formatInteger(totals.totalOverdueBills)} facturas pendientes
                  </span>
                </div>
                <div className={`${styles.kpiIconBadge} ${styles.kpiIconRed}`}>
                  <AlertTriangle size={19} />
                </div>
              </div>
            </div>

            {showChart &&
              monthlySummary.length > 0 &&
              !loadingMonthlySummary && (
                <div className={styles.chartCard}>
                  <div className={styles.chartHeader}>
                    <div className={styles.chartTitleRow}>
                      <span className={styles.chartIcon}>
                        <TrendingUp size={15} />
                      </span>
                      <h4 className={styles.chartTitle}>
                        Evolución Mensual: Consumo (m³) vs Facturado, Recaudado
                        y Mora (USD)
                      </h4>
                    </div>
                    <span className={styles.chartHint}>
                      Escala relativa 0–100% · Pasa el cursor para ver valores
                      reales
                    </span>
                  </div>
                  <div className={styles.chartWrapper}>
                    <MultiLineChart<TankMonthlySummary>
                      data={monthlySummary}
                      dataKeyX="consumptionMonth"
                      series={EVOLUTION_SERIES}
                      nameX="Mes de Consumo"
                      nameY="Valor"
                      height="100%"
                      showLegend
                      normalizeData
                      tooltipFormatterOrComponent={renderEvolutionTooltip}
                    />
                  </div>
                </div>
              )}
          </>
        )}

        <div className={styles.tableSection}>
          <Table<TankMonthlySummary>
            data={sortedSummary}
            columns={columns}
            isLoading={loadingMonthlySummary}
            fullHeight
            pagination
            pageSize={15}
            sortConfig={sortConfig}
            onSort={handleSort}
            getRowColor={getRowColor}
            totalRows={totalRows}
            containerClassName={styles.fullHeightTableContainer}
            emptyState={
              <EmptyState
                message={`No se encontraron registros mensuales para el código ${tankCode ?? 'N/A'} en el año ${selectedYear}.`}
                icon={SearchX}
                minHeight="100%"
              />
            }
          />
        </div>
      </div>
    </Modal>
  );
};
