/**
 * SolicitudesTrackingPage
 *
 * SRP: orchestrates toolbar + list of SolicitudTrackingCard.
 * DIP: reads data exclusively via useTrackingViewModel.
 * OCP: new filters → extend useTrackingViewModel, not this page.
 */
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { SolicitudTrackingCard } from '../components/tracking/SolicitudTrackingCard';
import type { TrackingSolicitudResponse } from '../../domain/models/Solicitud';
import { useTrackingViewModel } from '../hooks/useTrackingViewModel';
import { ACOMETIDA_STEPS } from '../../domain/models/ProcesoAcometida';
import {
  Search,
  RefreshCw,
  Inbox,
  AlertTriangle,
  SlidersHorizontal,
  X
} from 'lucide-react';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import { Input } from '@/shared/presentation/components/Input/Input';
import { Select } from '@/shared/presentation/components/Input/Select';
import { Button } from '@/shared/presentation/components/Button/Button';
import {
  DataList,
  type Column
} from '@/shared/presentation/components/Table/DataList';
import type { FilterModel } from '@/shared/presentation/components/Table/types/TableFilter';
import '../styles/SolicitudesTrackingPage.css';

// ── Toolbar ───────────────────────────────────────────────────────────────────
interface ToolbarProps {
  search: string;
  onSearchChange: (v: string) => void;
  currentStep: string;
  onStepChange: (v: string) => void;
  total: number;
  filtered: number;
  isRefreshing?: boolean;
  onRefresh: () => void;
}

const TrackingToolbar: React.FC<ToolbarProps> = ({
  search,
  onSearchChange,
  currentStep,
  onStepChange,
  total,
  filtered,
  isRefreshing = false,
  onRefresh
}) => {
  const hasFilters = Boolean(search.trim() || currentStep);

  const handleClearFilters = () => {
    onSearchChange('');
    onStepChange('');
  };

  return (
    <div
      className="trk-toolbar"
      role="search"
      aria-label="Filtros de seguimiento de solicitudes"
    >
      {/* Left: Search + Stage filter + Clear */}
      <div className="trk-toolbar__filters">
        <div className="trk-toolbar__search">
          <Input
            type="text"
            placeholder="Buscar por código, dirección, estado..."
            value={search}
            size="small"
            onChange={(e) => onSearchChange(e.target.value)}
            id="trk-search-input"
            aria-label="Buscar solicitudes"
            leftIcon={<Search size={15} />}
            className={`trk-toolbar__search-input${search ? ' trk-toolbar__search-input--has-value' : ''}`}
          />
          {search && (
            <button
              type="button"
              className="trk-toolbar__search-clear"
              onClick={() => onSearchChange('')}
              aria-label="Limpiar búsqueda"
              title="Limpiar búsqueda"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="trk-toolbar__select-wrap">
          <Select
            value={currentStep}
            onChange={(e) => onStepChange(e.target.value)}
            aria-label="Filtrar por etapa"
            size="small"
            leftIcon={<SlidersHorizontal size={14} />}
            className={`trk-toolbar__step-select${currentStep ? ' trk-toolbar__step-select--active' : ''}`}
          >
            <option value="">Todas las etapas</option>
            {ACOMETIDA_STEPS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
            <option value="completado">Completado</option>
            <option value="anulada">Anulada</option>
            <option value="rechazada">Rechazada</option>
          </Select>
        </div>

        {hasFilters && (
          <Button
            type="button"
            variant="subtle"
            color="red"
            size="xs"
            onClick={handleClearFilters}
            leftIcon={<X size={14} />}
            title="Limpiar filtros"
            className="trk-toolbar__clear-btn"
          >
            Limpiar
          </Button>
        )}
      </div>

      {/* Right: Results badge + Refresh action */}
      <div className="trk-toolbar__actions">
        <span
          className={`trk-toolbar__count${hasFilters ? ' trk-toolbar__count--filtered' : ''}`}
          aria-live="polite"
        >
          <span className="trk-toolbar__count-dot" aria-hidden="true" />
          <strong className="trk-toolbar__count-value">
            {filtered}
            {filtered !== total ? ` / ${total}` : ''}
          </strong>
          <span className="trk-toolbar__count-label">
            solicitud{filtered !== 1 ? 'es' : ''}
          </span>
        </span>

        <div className="trk-toolbar__divider" aria-hidden="true" />

        <Button
          type="button"
          variant="action"
          size="xs"
          onClick={onRefresh}
          disabled={isRefreshing}
          id="btn-refrescar-tracking"
          title="Actualizar seguimiento"
          leftIcon={
            <RefreshCw
              size={14}
              className={isRefreshing ? 'trk-spin' : undefined}
            />
          }
          className="trk-toolbar__refresh-btn"
        >
          Actualizar
        </Button>
      </div>
    </div>
  );
};

// ── Page ──────────────────────────────────────────────────────────────────────
type TrackingSortConfig = {
  key: keyof TrackingSolicitudResponse | string;
  direction: 'asc' | 'desc';
};

const getSortableValue = (
  item: TrackingSolicitudResponse,
  key: keyof TrackingSolicitudResponse | string
): string | number => {
  switch (key) {
    case 'codigo':
      return item.codigo ?? '';
    case 'estadoActualLabel':
      return item.estadoActualLabel ?? '';
    case 'currentStep':
      return item.currentStep ?? '';
    case 'direccion':
      return item.direccion ?? '';
    case 'claveCatastral':
      return item.claveCatastral ?? '';
    case 'diasEnProceso':
      return Number(item.diasEnProceso ?? 0);
    case 'analistaNombre':
      return item.analistaNombre ?? item.analista ?? '';
    case 'createdAt':
      return item.createdAt ? new Date(item.createdAt).getTime() : 0;
    default:
      return '';
  }
};

export const SolicitudesTrackingPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    tracking,
    totalCount,
    isLoading,
    error,
    filters,
    handleFilterChange,
    refresh
  } = useTrackingViewModel();

  const [sortConfig, setSortConfig] = useState<TrackingSortConfig | null>(null);
  const [tableFilters, setTableFilters] = useState<FilterModel[]>([]);

  const columns = useMemo<Column<TrackingSolicitudResponse>[]>(
    () => [
      {
        id: 'codigo',
        header: 'Código',
        accessor: 'codigo',
        sortable: true
      },
      {
        id: 'estadoActualLabel',
        header: 'Estado',
        accessor: 'estadoActualLabel',
        sortable: true
      },
      {
        id: 'currentStep',
        header: 'Etapa',
        accessor: 'currentStep',
        sortable: true
      },
      {
        id: 'direccion',
        header: 'Dirección',
        accessor: 'direccion',
        sortable: true
      },
      {
        id: 'claveCatastral',
        header: 'Clave catastral',
        accessor: 'claveCatastral',
        sortable: true
      },
      {
        id: 'diasEnProceso',
        header: 'Días en proceso',
        accessor: 'diasEnProceso',
        sortable: true,
        isNumeric: true
      },
      {
        id: 'analistaNombre',
        header: 'Analista',
        accessor: (item) => item.analistaNombre ?? item.analista ?? '—',
        filterValueGetter: (item) => item.analistaNombre ?? item.analista ?? '',
        sortable: true
      },
      {
        id: 'createdAt',
        header: 'Fecha creación',
        accessor: 'fechaCreacion',
        filterValueGetter: (item) => item.fechaCreacion ?? '',
        sortable: true
      }
    ],
    []
  );

  const sortedTracking = useMemo(() => {
    if (!sortConfig) return tracking;
    const factor = sortConfig.direction === 'asc' ? 1 : -1;
    return [...tracking].sort((a, b) => {
      const valA = getSortableValue(a, sortConfig.key);
      const valB = getSortableValue(b, sortConfig.key);
      if (typeof valA === 'number' && typeof valB === 'number') {
        return (valA - valB) * factor;
      }
      return (
        String(valA).localeCompare(String(valB), 'es', {
          numeric: true,
          sensitivity: 'base'
        }) * factor
      );
    });
  }, [tracking, sortConfig]);

  const handleResetAllFilters = () => {
    handleFilterChange({ search: '', currentStep: '' });
    setTableFilters([]);
  };

  if (error) {
    return (
      <PageLayout>
        <div className="trk-empty">
          <AlertTriangle size={28} style={{ color: '#ef4444' }} />
          <h3>No se pudo cargar el seguimiento</h3>
          <p>{error}</p>
          <Button
            variant="dashed"
            size="xs"
            leftIcon={<RefreshCw size={14} />}
            onClick={refresh}
          >
            Reintentar
          </Button>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      filters={
        <TrackingToolbar
          search={filters.search}
          onSearchChange={(v) => handleFilterChange({ search: v })}
          currentStep={filters.currentStep}
          onStepChange={(v) => handleFilterChange({ currentStep: v })}
          total={totalCount}
          filtered={tracking.length}
          isRefreshing={isLoading}
          onRefresh={refresh}
        />
      }
    >
      <div className="trk-page-body">
        <DataList<TrackingSolicitudResponse>
          data={isLoading ? [] : sortedTracking}
          columns={columns}
          isLoading={isLoading}
          loadingState={
            <div className="circular-progress">
              <CircularProgress />
            </div>
          }
          emptyState={
            <div className="trk-empty">
              <div className="trk-empty__icon">
                <Inbox size={28} />
              </div>
              <h3>No hay solicitudes</h3>
              <p>
                {totalCount === 0
                  ? 'No tienes solicitudes registradas con seguimiento disponible.'
                  : 'No hay resultados con los filtros aplicados.'}
              </p>
              {totalCount > 0 && (
                <Button
                  variant="dashed"
                  size="xs"
                  leftIcon={<X size={14} />}
                  onClick={handleResetAllFilters}
                >
                  Limpiar filtros
                </Button>
              )}
            </div>
          }
          gridClassName="trk-list"
          containerClassName="trk-datalist-container"
          fullHeight={true}
          pagination={true}
          pageSize={10}
          showRowsPerPage={true}
          showTotalRecords={true}
          showColumnModal={false}
          showFilters={true}
          filterModel={tableFilters}
          onFilterModelChange={setTableFilters}
          sortConfig={sortConfig}
          onSort={(key, direction) => setSortConfig({ key, direction })}
          renderItem={(t, index) => (
            <SolicitudTrackingCard
              key={`${t.id}-${index}`}
              tracking={t}
              onVerDetalle={(id) => navigate(`/solicitudes/${id}`)}
            />
          )}
        />
      </div>
    </PageLayout>
  );
};
