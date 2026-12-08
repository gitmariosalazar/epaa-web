import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Droplets,
  FileSpreadsheet,
  Filter,
  Home,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  RefreshCw,
  Search,
  SearchX,
  ShieldAlert,
  Wallet
} from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';
import { Input } from '@/shared/presentation/components/Input/Input';
import { Select } from '@/shared/presentation/components/Input/Select';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import {
  Table,
  type Column,
  type RowColor
} from '@/shared/presentation/components/Table/Table';
import type { GeoJsonFeature } from '../../../domain/models/GeoJsonFeature';
import type { TankConnectionDetail } from '../../../domain/models/TankAnalytics';
import { TankAnalyticsSummaryCalculator } from '../../../domain/services/TankAnalyticsSummaryCalculator';
import { useTankConnectionsDetailViewModel } from '../../hooks/useTankConnectionsDetailViewModel';
import styles from './TankAnalyticsModal.module.css';
import { Avatar } from '@/shared/presentation/components/Avatar/Avatar';
import { truncateText } from '@/shared/utils/text/truncate-text';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';

const AVAILABLE_YEARS = [2026, 2025, 2024, 2023, 2022];

type DetailQuickFilter = 'ALL' | 'OVERDUE' | 'NOVELTIES' | 'ZERO';

type DetailSortConfig = {
  key: keyof TankConnectionDetail | string;
  direction: 'asc' | 'desc';
} | null;

function formatNumber(value: number, decimals = 2): string {
  return value.toLocaleString('es-EC', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

function formatNullableNumber(value: number | null): string {
  if (value === null) return '—';
  return formatNumber(value, 2);
}

function formatInteger(value: number): string {
  return Math.round(value).toLocaleString('es-EC');
}

function formatCurrency(value: number): string {
  return `$${formatNumber(value, 2)}`;
}

function matchesQuickFilter(
  row: TankConnectionDetail,
  filter: DetailQuickFilter
): boolean {
  switch (filter) {
    case 'OVERDUE':
      return row.overdueBillsCount > 0 || row.totalOverdueDebt > 0;
    case 'NOVELTIES':
      return row.noveltiesCount > 0;
    case 'ZERO':
      return row.lastConsumptionM3 === 0;
    default:
      return true;
  }
}

function isConnectionDetailKey(
  key: keyof TankConnectionDetail | string
): key is keyof TankConnectionDetail {
  const validKeys: readonly (keyof TankConnectionDetail)[] = [
    'handle',
    'sectorName',
    'connectionId',
    'ownerIdCard',
    'ownerName',
    'lastPreviousReading',
    'lastCurrentReading',
    'lastConsumptionM3',
    'lastNovelty',
    'monthlyAverageM3',
    'deviationVsAverageM3',
    'accumulatedConsumptionM3',
    'monthsRead',
    'noveltiesCount',
    'overdueBillsCount',
    'oldestOverdueInvoiceDate',
    'overdueWaterCapitalDebt',
    'overdueSurchargesAndInterestDebt',
    'totalOverdueDebt'
  ];
  return (validKeys as readonly string[]).includes(String(key));
}

export interface TankConnectionsDetailModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly tankCode: string | null;
  readonly tankName: string | null;
  readonly mapConnections?: readonly GeoJsonFeature[];
  readonly onSelectConnectionOnMap?: (connection: GeoJsonFeature) => void;
}

export const TankConnectionsDetailModal: React.FC<
  TankConnectionsDetailModalProps
> = ({
  isOpen,
  onClose,
  tankCode,
  tankName,
  mapConnections,
  onSelectConnectionOnMap
}) => {
    const [selectedYear, setSelectedYear] = useState<number>(2026);
    const [searchTerm, setSearchTerm] = useState<string>('');
    const [quickFilter, setQuickFilter] = useState<DetailQuickFilter>('ALL');
    const [isTableExpanded, setIsTableExpanded] = useState<boolean>(false);
    const [sortConfig, setSortConfig] = useState<DetailSortConfig>(null);

    const {
      connectionsDetail,
      loadingConnectionsDetail,
      errorConnectionsDetail,
      fetchConnectionsDetail,
      resetConnectionsDetail
    } = useTankConnectionsDetailViewModel();

    useEffect(() => {
      if (!isOpen || !tankCode) {
        return;
      }

      void fetchConnectionsDetail({
        year: selectedYear,
        tankCode
      });
    }, [isOpen, tankCode, selectedYear, fetchConnectionsDetail]);

    const mapConnectionByKey = useMemo(() => {
      const index = new Map<string, GeoJsonFeature>();
      if (!mapConnections) {
        return index;
      }
      for (const feature of mapConnections) {
        const key = feature.properties.cadastralKey?.trim().toUpperCase();
        if (key) {
          index.set(key, feature);
        }
        const connId = feature.properties.connectionId?.trim().toUpperCase();
        if (connId && !index.has(connId)) {
          index.set(connId, feature);
        }
      }
      return index;
    }, [mapConnections]);

    const filteredRows = useMemo(() => {
      const query = searchTerm.trim().toLowerCase();

      return connectionsDetail.filter((row) => {
        if (!matchesQuickFilter(row, quickFilter)) {
          return false;
        }

        if (!query) {
          return true;
        }

        return (
          row.connectionId.toLowerCase().includes(query) ||
          (row.ownerName?.toLowerCase().includes(query) ?? false) ||
          (row.ownerIdCard?.toLowerCase().includes(query) ?? false) ||
          (row.sectorName?.toLowerCase().includes(query) ?? false) ||
          (row.lastNovelty?.toLowerCase().includes(query) ?? false)
        );
      });
    }, [connectionsDetail, quickFilter, searchTerm]);

    const sortedRows = useMemo(() => {
      if (!sortConfig || !isConnectionDetailKey(sortConfig.key)) {
        return filteredRows;
      }

      const sortKey = sortConfig.key;
      const multiplier = sortConfig.direction === 'asc' ? 1 : -1;

      return [...filteredRows].sort((a, b) => {
        const aVal = a[sortKey];
        const bVal = b[sortKey];
        if (typeof aVal === 'number' && typeof bVal === 'number') {
          return (aVal - bVal) * multiplier;
        }
        return String(aVal ?? '').localeCompare(String(bVal ?? '')) * multiplier;
      });
    }, [filteredRows, sortConfig]);

    const totals = useMemo(
      () =>
        TankAnalyticsSummaryCalculator.aggregateConnectionsDetail(filteredRows),
      [filteredRows]
    );

    const handleClose = useCallback((): void => {
      setSearchTerm('');
      setQuickFilter('ALL');
      setIsTableExpanded(false);
      setSortConfig(null);
      resetConnectionsDetail();
      onClose();
    }, [onClose, resetConnectionsDetail]);

    const handleLocateConnection = useCallback(
      (connectionId: string): void => {
        if (!onSelectConnectionOnMap) return;
        const match = mapConnectionByKey.get(connectionId.trim().toUpperCase());
        if (match) {
          onSelectConnectionOnMap(match);
          handleClose();
        }
      },
      [handleClose, mapConnectionByKey, onSelectConnectionOnMap]
    );

    const handleSort = useCallback(
      (key: keyof TankConnectionDetail | string, direction: 'asc' | 'desc') => {
        setSortConfig({ key, direction });
      },
      []
    );

    const getRowColor = useCallback(
      (row: TankConnectionDetail): RowColor | undefined => {
        if (row.totalOverdueDebt > 0) return 'error';
        if (row.noveltiesCount > 0) return 'warning';
        return undefined;
      },
      []
    );

    const columns = useMemo<Column<TankConnectionDetail>[]>(() => {
      const baseColumns: Column<TankConnectionDetail>[] = [
        {
          id: 'connectionId',
          header: 'Clave Catastral',
          accessor: (row) => (
            <span className={`${styles.pill} ${styles.pillBlue} ${styles.pillMono}`}>
              <Home size={12} />
              {row.connectionId}
            </span>
          ),
          sortable: true,
          sortKey: 'connectionId',
          filterValueGetter: (row) => row.connectionId
        },
        {
          id: 'ownerName',
          header: 'Titular',
          accessor: (row) =>
            row.ownerName ? (
              <Tooltip
                content={
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div>
                      <div style={{ fontWeight: 300 }}>{row.ownerName}</div>
                      <div style={{ fontSize: '0.85em', color: 'var(--text-secondary)' }}>
                        {row.ownerIdCard}
                      </div>
                    </div>
                  </div>
                }
                followCursor={false}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Avatar name={row.ownerName} size="sm" />
                  <div>
                    <div style={{ fontWeight: 300 }}>{truncateText(row.ownerName, 35)}</div>
                    <div style={{ fontSize: '0.85em', color: 'var(--text-secondary)' }}>
                      {row.ownerIdCard}
                    </div>
                  </div>
                </div>
              </Tooltip>
            ) : (
              <span className={styles.mutedValue}>Sin titular</span>
            ),
          sortable: true,
          sortKey: 'ownerName',
          filterValueGetter: (row) => row.ownerName ?? ''
        },
        {
          id: 'lastPreviousReading',
          header: 'Lect. Ant.',
          accessor: (row) => (
            <span className={styles.monoCell}>
              {formatNullableNumber(row.lastPreviousReading)}
            </span>
          ),
          isNumeric: true,
          sortable: true,
          sortKey: 'lastPreviousReading'
        },
        {
          id: 'lastCurrentReading',
          header: 'Lect. Act.',
          accessor: (row) => (
            <span className={styles.monoCell}>
              {formatNullableNumber(row.lastCurrentReading)}
            </span>
          ),
          isNumeric: true,
          sortable: true,
          sortKey: 'lastCurrentReading'
        },
        {
          id: 'lastConsumptionM3',
          header: 'Últ. m³',
          accessor: (row) =>
            row.lastConsumptionM3 > 0 ? (
              <span
                className={`${styles.pill} ${styles.pillBlue} ${styles.pillMono}`}
              >
                <Droplets size={12} />
                {formatNumber(row.lastConsumptionM3, 2)}
              </span>
            ) : (
              <span
                className={`${styles.pill} ${styles.pillWarning} ${styles.pillMono}`}
              >
                0.00
              </span>
            ),
          isNumeric: true,
          sortable: true,
          sortKey: 'lastConsumptionM3'
        },
        {
          id: 'monthlyAverageM3',
          header: 'Prom. m³',
          accessor: (row) => (
            <span className={styles.valueBlue}>
              {formatNumber(row.monthlyAverageM3, 2)}
            </span>
          ),
          isNumeric: true,
          sortable: true,
          sortKey: 'monthlyAverageM3'
        },
        {
          id: 'accumulatedConsumptionM3',
          header: 'Acum. m³',
          accessor: (row) => (
            <span className={styles.valueIndigo}>
              {formatNumber(row.accumulatedConsumptionM3, 2)}
            </span>
          ),
          isNumeric: true,
          sortable: true,
          sortKey: 'accumulatedConsumptionM3'
        },
        {
          id: 'monthsRead',
          header: 'Meses',
          accessor: (row) => (
            <span
              className={`${styles.pill} ${styles.pillNeutral} ${styles.pillMono}`}
            >
              <Calendar size={11} />
              {formatInteger(row.monthsRead)}
            </span>
          ),
          isNumeric: true,
          sortable: true,
          sortKey: 'monthsRead'
        },
        {
          id: 'overdueBillsCount',
          header: 'Fact. Mora',
          accessor: (row) => {
            if (row.overdueBillsCount === 0) {
              return (
                <span
                  className={`${styles.pill} ${styles.pillSuccess} ${styles.pillMono}`}
                >
                  <CheckCircle2 size={12} />0
                </span>
              );
            }
            const isSevere = row.overdueBillsCount >= 3;
            return (
              <span
                className={`${styles.pill} ${isSevere ? styles.pillDanger : styles.pillWarning
                  } ${styles.pillMono}`}
              >
                <AlertTriangle size={12} />
                {formatInteger(row.overdueBillsCount)}
              </span>
            );
          },
          isNumeric: true,
          sortable: true,
          sortKey: 'overdueBillsCount'
        },
        {
          id: 'overdueWaterCapitalDebt',
          header: 'Capital',
          accessor: (row) => (
            <span
              className={
                row.overdueWaterCapitalDebt > 0
                  ? styles.valueIndigo
                  : styles.mutedValue
              }
            >
              {formatCurrency(row.overdueWaterCapitalDebt)}
            </span>
          ),
          isNumeric: true,
          sortable: true,
          sortKey: 'overdueWaterCapitalDebt'
        },
        {
          id: 'overdueSurchargesAndInterestDebt',
          header: 'Rec./Int.',
          accessor: (row) => (
            <span
              className={
                row.overdueSurchargesAndInterestDebt > 0
                  ? styles.valueAmber
                  : styles.mutedValue
              }
            >
              {formatCurrency(row.overdueSurchargesAndInterestDebt)}
            </span>
          ),
          isNumeric: true,
          sortable: true,
          sortKey: 'overdueSurchargesAndInterestDebt'
        },
        {
          id: 'totalOverdueDebt',
          header: 'Total Mora',
          accessor: (row) =>
            row.totalOverdueDebt > 0 ? (
              <span
                className={`${styles.pill} ${styles.pillDanger} ${styles.pillMono}`}
              >
                <AlertCircle size={12} />
                {formatCurrency(row.totalOverdueDebt)}
              </span>
            ) : (
              <span
                className={`${styles.pill} ${styles.pillSuccess} ${styles.pillMono}`}
              >
                <CheckCircle2 size={12} />
                {formatCurrency(0)}
              </span>
            ),
          isNumeric: true,
          sortable: true,
          sortKey: 'totalOverdueDebt'
        }
      ];

      if (onSelectConnectionOnMap) {
        baseColumns.push({
          id: 'mapAction',
          header: 'Mapa',
          accessor: (row) => {
            const hasMapFeature = mapConnectionByKey.has(
              row.connectionId.trim().toUpperCase()
            );
            return (
              <Button
                variant="outline"
                color="sky"
                size="xs"
                leftIcon={<MapPin size={12} />}
                disabled={!hasMapFeature}
                onClick={() => handleLocateConnection(row.connectionId)}
                title={
                  hasMapFeature
                    ? 'Ubicar esta acometida en el mapa'
                    : 'Acometida no georreferenciada en la vista actual'
                }
              >
                Ubicar
              </Button>
            );
          }
        });
      }

      return baseColumns;
    }, [handleLocateConnection, mapConnectionByKey, onSelectConnectionOnMap]);

    const handleRefresh = (): void => {
      if (!tankCode) return;
      void fetchConnectionsDetail({
        year: selectedYear,
        tankCode
      });
    };

    return (
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        size="full"
        headerColor="indigo"
        icon={<FileSpreadsheet size={22} color="#ffffff" />}
        title={
          <div className={styles.titleRow}>
            <span>
              Detalle de Acometidas y Mora — {tankName || tankCode || 'Tanque'}
            </span>
            {tankCode && (
              <span className={styles.codeBadge}>
                <Layers size={12} />
                {tankCode}
              </span>
            )}
          </div>
        }
        description={`Lecturas, promedios, consumo acumulado y cartera vencida por acometida del año ${selectedYear}`}
        footer={
          <div className={styles.footerBar}>
            <span className={styles.footerMeta}>
              <Home size={14} className={styles.iconBlue} />
              <span>
                <strong>{formatInteger(filteredRows.length)}</strong> acometidas
                filtradas de{' '}
                <strong>{formatInteger(connectionsDetail.length)}</strong>{' '}
                registradas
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
            <div className={styles.toolbarGroup} style={{ flex: 1 }}>
              <Select
                size="small"
                width={145}
                leftIcon={<Calendar size={14} className={styles.iconIndigo} />}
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

              <Select
                size="small"
                width={195}
                leftIcon={<Filter size={14} className={styles.iconBlue} />}
                value={quickFilter}
                onChange={(e) =>
                  setQuickFilter(e.target.value as DetailQuickFilter)
                }
                aria-label="Filtrar acometidas"
              >
                <option value="ALL">Todas las acometidas</option>
                <option value="OVERDUE">Solo con mora</option>
                <option value="ZERO">Último consumo 0 m³</option>
              </Select>

              <div className={styles.searchWrapper}>
                <Input
                  placeholder="Buscar clave catastral, titular, cédula o sector..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  leftIcon={<Search size={15} className={styles.iconMuted} />}
                  size="small"
                  width="100%"
                />
              </div>
            </div>

            <div className={styles.toolbarGroup}>
              <Button
                variant="outline"
                color="indigo"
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
                    ? 'Restaurar tarjetas KPI'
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
                    className={loadingConnectionsDetail ? styles.spin : ''}
                  />
                }
                onClick={handleRefresh}
                disabled={loadingConnectionsDetail || !tankCode}
              >
                Actualizar
              </Button>
            </div>
          </div>

          {errorConnectionsDetail && (
            <div className={styles.errorBox}>
              <AlertTriangle size={16} />
              <span>{errorConnectionsDetail}</span>
            </div>
          )}

          {!isTableExpanded && (
            <div className={styles.kpiGrid}>
              <div className={`${styles.kpiCard} ${styles.kpiCardBlue}`}>
                <div className={styles.kpiBody}>
                  <span className={styles.kpiLabel}>Acometidas Filtradas</span>
                  <span className={`${styles.kpiValue} ${styles.kpiValueBlue}`}>
                    {formatInteger(totals.totalConnections)}
                  </span>
                  <span className={styles.kpiSubtext}>
                    <Droplets size={12} className={styles.iconBlue} />
                    Consumo acum.: {formatNumber(totals.totalAccumulatedM3, 2)} m³
                  </span>
                </div>
                <div className={`${styles.kpiIconBadge} ${styles.kpiIconBlue}`}>
                  <Home size={19} />
                </div>
              </div>

              <div className={`${styles.kpiCard} ${styles.kpiCardAmber}`}>
                <div className={styles.kpiBody}>
                  <span className={styles.kpiLabel}>Acometidas en Mora</span>
                  <span className={`${styles.kpiValue} ${styles.kpiValueAmber}`}>
                    {formatInteger(totals.connectionsInOverdue)}
                  </span>
                  <span className={styles.kpiSubtext}>
                    <AlertTriangle size={12} className={styles.iconAmber} />
                    {formatInteger(totals.totalOverdueBills)} facturas vencidas
                  </span>
                </div>
                <div className={`${styles.kpiIconBadge} ${styles.kpiIconAmber}`}>
                  <AlertCircle size={19} />
                </div>
              </div>

              <div className={`${styles.kpiCard} ${styles.kpiCardIndigo}`}>
                <div className={styles.kpiBody}>
                  <span className={styles.kpiLabel}>Capital Agua Mora</span>
                  <span
                    className={`${styles.kpiValue} ${styles.kpiValueIndigo}`}
                  >
                    {formatCurrency(totals.totalWaterCapitalDebt)}
                  </span>
                  <span className={styles.kpiSubtext}>
                    <Wallet size={12} className={styles.iconIndigo} />
                    Recargos/Int.:{' '}
                    {formatCurrency(totals.totalSurchargesInterestDebt)}
                  </span>
                </div>
                <div className={`${styles.kpiIconBadge} ${styles.kpiIconIndigo}`}>
                  <Wallet size={19} />
                </div>
              </div>

              <div className={`${styles.kpiCard} ${styles.kpiCardRed}`}>
                <div className={styles.kpiBody}>
                  <span className={styles.kpiLabel}>Deuda Total en Mora</span>
                  <span className={`${styles.kpiValue} ${styles.kpiValueRed}`}>
                    {formatCurrency(totals.totalOverdueDebt)}
                  </span>
                  <span className={styles.kpiSubtext}>
                    <Calendar size={12} className={styles.iconRed} />
                    Año {selectedYear} — {tankCode ?? 'N/A'}
                  </span>
                </div>
                <div className={`${styles.kpiIconBadge} ${styles.kpiIconRed}`}>
                  <ShieldAlert size={19} />
                </div>
              </div>
            </div>
          )}

          <div className={styles.tableSection}>
            <Table<TankConnectionDetail>
              data={sortedRows}
              columns={columns}
              isLoading={loadingConnectionsDetail}
              fullHeight
              pagination
              pageSize={25}
              sortConfig={sortConfig}
              onSort={handleSort}
              getRowColor={getRowColor}
              containerClassName={styles.fullHeightTableContainer}
              emptyState={
                <EmptyState
                  message={
                    connectionsDetail.length === 0
                      ? `No se encontraron acometidas para el código ${tankCode ?? 'N/A'} en el año ${selectedYear}.`
                      : 'No se encontraron acometidas que coincidan con el filtro aplicado.'
                  }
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
