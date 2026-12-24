import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Download,
  Gauge,
  Navigation,
  RefreshCw,
  Search
} from 'lucide-react';
import {
  Table,
  type Column
} from '@/shared/presentation/components/Table/Table';
import type {
  DashboardDateFilterApplied,
  DashboardFacadeFilter,
  DashboardUpdatedRecordEntity,
  DashboardUpdatedRecordItem,
  DashboardUpdatedRecordsFilter,
  DashboardUpdatedRecordsResponse
} from '../../../domain/models/DashboardStats';
import { exportUpdatedRecordsToExcel } from '../../utils/dashboardExport.utils';
import styles from '../../pages/ConnectionsDashboardPage/ConnectionsDashboardPage.module.css';
import { Input } from '@/shared/presentation/components/Input/Input';

interface DashboardUpdatedRecordsSectionProps {
  appliedFilter: DashboardDateFilterApplied;
  records: DashboardUpdatedRecordsResponse | null;
  isLoading: boolean;
  error: string | null;
  onFetchRecords: (filter: DashboardUpdatedRecordsFilter) => void;
}

const PAGE_SIZE = 25;

const ENTITY_TABS: Array<{ key: DashboardUpdatedRecordEntity; label: string }> =
  [
    { key: 'all', label: 'Todas' },
    { key: 'acometida', label: 'Acometidas' },
    { key: 'ciudadano', label: 'Personas Naturales' },
    { key: 'empresa', label: 'Personas Jurídicas' },
    { key: 'predio', label: 'Predios' }
  ];

const ENTITY_LABELS: Record<DashboardUpdatedRecordItem['entity'], string> = {
  acometida: 'Acometida',
  ciudadano: 'Ciudadano',
  empresa: 'Empresa',
  predio: 'Predio'
};

export const DashboardUpdatedRecordsSection: React.FC<
  DashboardUpdatedRecordsSectionProps
> = ({ appliedFilter, records, isLoading, error, onFetchRecords }) => {
  const [entity, setEntity] = useState<DashboardUpdatedRecordEntity>('all');
  const [hasFacade, setHasFacade] = useState<DashboardFacadeFilter>('all');
  const [searchInput, setSearchInput] = useState<string>('');
  const [appliedSearch, setAppliedSearch] = useState<string>('');
  const [offset, setOffset] = useState<number>(0);

  useEffect(() => {
    setOffset(0);
  }, [
    appliedFilter.fechaInicio,
    appliedFilter.fechaFin,
    appliedFilter.sector,
    entity,
    hasFacade,
    appliedSearch
  ]);

  useEffect(() => {
    onFetchRecords({
      startDate: appliedFilter.fechaInicio,
      endDate: appliedFilter.fechaFin,
      entity,
      ...(appliedFilter.sector !== null ? { sector: appliedFilter.sector } : {}),
      hasFacade: entity === 'all' || entity === 'acometida' ? hasFacade : 'all',
      ...(appliedSearch ? { search: appliedSearch } : {}),
      limit: PAGE_SIZE,
      offset
    });
  }, [
    appliedFilter.fechaInicio,
    appliedFilter.fechaFin,
    appliedFilter.sector,
    entity,
    hasFacade,
    appliedSearch,
    offset,
    onFetchRecords
  ]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedSearch(searchInput.trim());
  };

  const columns = useMemo<Column<DashboardUpdatedRecordItem>[]>(
    () => [
      {
        header: 'Entidad / Operación',
        accessor: (item) => (
          <div className={styles.dimensionPills}>
            <span className={`${styles.badge} ${styles.info}`}>
              {ENTITY_LABELS[item.entity]}
            </span>
            <span
              className={`${styles.badge} ${item.operationType === 'CREADO' ? styles.warning : styles.success}`}
            >
              {item.operationType}
            </span>
          </div>
        )
      },
      {
        header: 'ID / Clave',
        accessor: (item) => (
          <div className={styles.entityCell}>
            <strong>{item.cadastralKey ?? item.recordId}</strong>
            {item.clientId && <span>Céd./RUC: {item.clientId}</span>}
          </div>
        )
      },
      {
        header: 'Nombre / Razón Social',
        accessor: (item) => (
          <div className={styles.entityCell}>
            <strong>{item.displayName}</strong>
            {item.address && <span>{item.address}</span>}
          </div>
        )
      },
      {
        header: 'Sector / Medidor',
        accessor: (item) => (
          <div className={styles.entityCell}>
            <span>
              {item.sector !== null ? `Sector ${item.sector}` : '—'}
              {item.zoneId !== null ? ` · Zona ${item.zoneId}` : ''}
            </span>
            {item.meterNumber && <span>Med.: {item.meterNumber}</span>}
          </div>
        )
      },
      {
        header: 'Estado Campo',
        accessor: (item) => {
          if (item.entity !== 'acometida') {
            return <span className={styles.kpiMetaTag}>N/A</span>;
          }
          return (
            <div className={styles.dimensionPills}>
              <span
                className={`${styles.badge} ${item.hasFacade ? styles.success : styles.warning}`}
              >
                <Camera size={11} style={{ marginRight: 4 }} />
                {item.hasFacade ? 'Con fachada' : 'Sin fachada'}
              </span>
              {item.meterUpdated && (
                <span className={`${styles.badge} ${styles.info}`}>
                  <Gauge size={11} style={{ marginRight: 4 }} />
                  Med. Act.
                </span>
              )}
              {item.hasRouteLocation && (
                <span className={`${styles.badge} ${styles.neutral}`}>
                  <Navigation size={11} style={{ marginRight: 4 }} />
                  Ruta
                </span>
              )}
            </div>
          );
        }
      },
      {
        header: 'Fecha y Hora',
        accessor: (item) =>
          new Date(item.updatedAt).toLocaleString('es-EC', {
            dateStyle: 'short',
            timeStyle: 'short'
          })
      }
    ],
    []
  );

  const items = records?.items ?? [];
  const total = records?.total ?? 0;
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <section className={styles.tableSection}>
      <div className={styles.sectionHeaderRow} style={{ marginBottom: '1rem' }}>
        <div>
          <h3 className={styles.chartTitle} style={{ margin: 0 }}>
            Detalle de Registros Actualizados ({appliedFilter.fechaInicio}
            {appliedFilter.fechaInicio !== appliedFilter.fechaFin
              ? ` → ${appliedFilter.fechaFin}`
              : ''}
            )
          </h3>
          <p className={styles.sectionSubtitle}>
            Listado paginado de registros modificados o creados. Filtra por
            entidad, fachada o búsqueda libre.
          </p>
        </div>

        <div className={styles.filterActions}>
          <span className={styles.appliedFilterPill}>
            {total.toLocaleString()} registros
          </span>
          {items.length > 0 && (
            <button
              type="button"
              className={styles.exportButton}
              onClick={() =>
                exportUpdatedRecordsToExcel(
                  items,
                  `${appliedFilter.fechaInicio}_${appliedFilter.fechaFin}`
                )
              }
            >
              <Download size={14} /> Exportar página
            </button>
          )}
        </div>
      </div>

      {/* Controls: Entity Tabs + Facade Filter + Search */}
      <div className={styles.drilldownControlsRow}>
        <div className={styles.presetGroup}>
          {ENTITY_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`${styles.presetButton} ${entity === tab.key ? styles.presetActive : ''}`}
              onClick={() => {
                setEntity(tab.key);
                if (tab.key !== 'all' && tab.key !== 'acometida') {
                  setHasFacade('all');
                }
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {(entity === 'all' || entity === 'acometida') && (
          <div className={styles.modeSwitch}>
            <button
              type="button"
              className={`${styles.modeButton} ${hasFacade === 'all' ? styles.modeActive : ''}`}
              onClick={() => setHasFacade('all')}
            >
              Fachada: Todas
            </button>
            <button
              type="button"
              className={`${styles.modeButton} ${hasFacade === 'yes' ? styles.modeActive : ''}`}
              onClick={() => setHasFacade('yes')}
            >
              Con fachada
            </button>
            <button
              type="button"
              className={`${styles.modeButton} ${hasFacade === 'no' ? styles.modeActive : ''}`}
              onClick={() => setHasFacade('no')}
            >
              Sin fachada
            </button>
          </div>
        )}

        <form className={styles.drilldownSearchForm} onSubmit={handleSearchSubmit}>
          <div className={styles.mapSearchWrapper} style={{ minWidth: 240 }}>
            <Input
              type="text"
              placeholder="Clave, cédula, nombre, medidor..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              leftIcon={<Search size={15} />}
              size='small'
            />
            {searchInput && (
              <button
                type="button"
                className={styles.mapSearchClearButton}
                onClick={() => {
                  setSearchInput('');
                  setAppliedSearch('');
                }}
                title="Limpiar búsqueda"
              >
                &times;
              </button>
            )}
          </div>
          <button
            type="submit"
            className={styles.applyFilterButton}
            disabled={isLoading}
          >
            Buscar
          </button>
        </form>
      </div>

      {error && <div className={styles.inlineErrorBanner}>{error}</div>}

      {isLoading ? (
        <div className={styles.emptyChartState}>
          <RefreshCw
            size={18}
            className="animate-spin"
            style={{ marginRight: 8, display: 'inline' }}
          />
          Cargando registros actualizados...
        </div>
      ) : items.length === 0 ? (
        <div className={styles.emptyChartState}>
          No se encontraron registros con los filtros aplicados.
        </div>
      ) : (
        <>
          <Table
            data={items}
            columns={columns}
            showColumnModal={false}
            showTotalRecords={false}
            showRowsPerPage={false}
            fullHeight={false}
          />

          <div className={styles.paginationFooter}>
            <span className={styles.kpiMetaTag}>
              Página {currentPage} de {totalPages} ({total.toLocaleString()}{' '}
              total)
            </span>
            <div className={styles.filterActions}>
              <button
                type="button"
                className={styles.resetFilterButton}
                disabled={offset === 0 || isLoading}
                onClick={() => setOffset((prev) => Math.max(0, prev - PAGE_SIZE))}
              >
                <ChevronLeft size={14} /> Anterior
              </button>
              <button
                type="button"
                className={styles.resetFilterButton}
                disabled={offset + PAGE_SIZE >= total || isLoading}
                onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
              >
                Siguiente <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
};
