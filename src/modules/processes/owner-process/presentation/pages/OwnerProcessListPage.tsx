import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import {
  DataList,
  type Column
} from '@/shared/presentation/components/Table/DataList';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  Calendar,
  Eye,
  FilePlus2,
  Hash,
  History,
  MapPin,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  Zap
} from 'lucide-react';
import type {
  OwnerChangeRequestResponseDto,
  OwnerChangeStatus
} from '../../domain/dto/owner-process.dto';
import { useOwnerProcessListViewModel } from '../hooks/useOwnerProcessListViewModel';
import { OwnerProcessStatusBadge } from '../components/OwnerProcessStatusBadge';
import {
  formatOwnerDate,
  OWNER_PERSON_TYPE_LABELS
} from '../config/ownerProcessConfig';
import '../styles/OwnerProcess.css';
import '../styles/OwnerProcessListPage.css';

interface StatusTabOption {
  label: string;
  value: OwnerChangeStatus | '';
}

const STATUS_TABS: readonly StatusTabOption[] = [
  { label: 'Todas', value: '' },
  { label: 'En Revisión', value: 'DOCS_SUBMITTED' },
  { label: 'Observadas / Rechazadas', value: 'DOCS_REJECTED' },
  { label: 'Docs Aprobados', value: 'DOCS_APPROVED' },
  { label: 'Pago Pendiente', value: 'PAGO_PENDIENTE' },
  { label: 'Pago Confirmado', value: 'PAGO_CONFIRMADO' },
  { label: 'Completadas', value: 'SUMINISTRO_ACTIVO' },
  { label: 'Anuladas', value: 'ANULADA' }
];

type SortableKey = keyof OwnerChangeRequestResponseDto;

interface OwnerListSortConfig {
  key: SortableKey | string;
  direction: 'asc' | 'desc';
}

interface OwnerProcessListPageProps {
  initialStatus?: OwnerChangeStatus | '';
}

function getSortableValue(
  item: OwnerChangeRequestResponseDto,
  key: string
): string {
  switch (key) {
    case 'requestNumber':
      return item.requestNumber ?? '';
    case 'status':
      return String(item.status ?? '');
    case 'connectionId':
      return item.connectionId ?? '';
    case 'previousClientName':
      return item.previousClientName || item.previousClientId || '';
    case 'newClientName':
      return item.newClientName || item.newClientId || '';
    case 'personType':
      return String(item.personType ?? '');
    case 'createdAt':
      return item.createdAt ?? '';
    default:
      return '';
  }
}

export const OwnerProcessListPage: React.FC<OwnerProcessListPageProps> = ({
  initialStatus = ''
}) => {
  const navigate = useNavigate();
  const {
    items,
    total,
    page,
    pageSize,
    setPage,
    filters,
    updateFilters,
    resetFilters,
    kpis,
    isLoading,
    error,
    refresh
  } = useOwnerProcessListViewModel(initialStatus);

  const [sortConfig, setSortConfig] = useState<OwnerListSortConfig | null>(
    null
  );

  const toggleSort = (key: string) => {
    setSortConfig((prev) =>
      prev && prev.key === key
        ? { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' }
    );
  };

  const columns = useMemo<Column<OwnerChangeRequestResponseDto>[]>(
    () => [
      {
        id: 'requestNumber',
        header: 'N° Solicitud',
        accessor: 'requestNumber',
        sortable: true
      },
      {
        id: 'connectionId',
        header: 'Acometida',
        accessor: (req) => req.connectionId ?? '—',
        sortable: true,
        sortKey: 'connectionId',
        filterValueGetter: (req) => req.connectionId ?? ''
      },
      {
        id: 'previousClient',
        header: 'Titular Anterior',
        accessor: (req) =>
          req.previousClientName || req.previousClientId || '—',
        sortable: true,
        sortKey: 'previousClientName',
        filterValueGetter: (req) =>
          `${req.previousClientName ?? ''} ${req.previousClientId ?? ''}`.trim()
      },
      {
        id: 'newClient',
        header: 'Nuevo Titular',
        accessor: (req) => req.newClientName || req.newClientId,
        sortable: true,
        sortKey: 'newClientName',
        filterValueGetter: (req) =>
          `${req.newClientName ?? ''} ${req.newClientId}`.trim()
      },
      {
        id: 'personType',
        header: 'Tipo Persona',
        accessor: (req) =>
          OWNER_PERSON_TYPE_LABELS[req.personType as 'NATURAL' | 'JURIDICA'] ??
          req.personType,
        sortable: true,
        sortKey: 'personType',
        filterValueGetter: (req) => String(req.personType)
      },
      {
        id: 'status',
        header: 'Estado',
        accessor: (req) => (
          <OwnerProcessStatusBadge status={req.status} compact />
        ),
        sortable: true,
        sortKey: 'status',
        filterValueGetter: (req) => String(req.status)
      },
      {
        id: 'address',
        header: 'Dirección',
        accessor: (req) => req.address || 'Sin dirección',
        filterValueGetter: (req) => req.address ?? ''
      },
      {
        id: 'createdAt',
        header: 'Fecha',
        accessor: (req) => formatOwnerDate(req.createdAt),
        sortable: true,
        sortKey: 'createdAt',
        filterValueGetter: (req) => formatOwnerDate(req.createdAt)
      }
    ],
    []
  );

  const sortedItems = useMemo(() => {
    if (!sortConfig) return items;
    const copy = [...items];
    const dir = sortConfig.direction === 'asc' ? 1 : -1;
    copy.sort(
      (a, b) =>
        getSortableValue(a, String(sortConfig.key)).localeCompare(
          getSortableValue(b, String(sortConfig.key)),
          'es',
          { numeric: true, sensitivity: 'base' }
        ) * dir
    );
    return copy;
  }, [items, sortConfig]);

  return (
    <PageLayout>
      <div className="op-page op-page--list">
        {/* Header */}
        <header className="op-header">
          <div className="op-header__left">
            <div className="op-header__icon">
              <Users size={16} />
            </div>
            <div>
              <h1 className="op-header__title">
                Solicitudes de Cambio de Propietario
              </h1>
              <p className="op-header__subtitle">
                Trámite 3 (CAMBIO_TITULAR) — Gestión integral de expedientes,
                validación documental y traspaso de titularidad
              </p>
            </div>
          </div>

          <div className="op-header__actions">
            <Button
              size="xs"
              variant="dashed"
              onClick={() => void refresh()}
              leftIcon={<RefreshCw size={14} />}
            >
              Actualizar
            </Button>
            <Button
              size="xs"
              variant="dashed"
              onClick={() => navigate('/owner-process/kardex')}
              leftIcon={<History size={14} />}
            >
              Kardex
            </Button>
            <Button
              size="xs"
              variant="subtle"
              color="amber"
              onClick={() => navigate('/owner-process/direct-change')}
              leftIcon={<Zap size={14} />}
            >
              Cambio Directo
            </Button>
            <Button
              size="xs"
              variant="primary"
              onClick={() => navigate('/owner-process/new')}
              leftIcon={<FilePlus2 size={14} />}
            >
              Nueva Solicitud
            </Button>
          </div>
        </header>

        {/* KPIs */}
        <section className="op-kpi-grid">
          <div className="op-kpi-card">
            <span className="op-kpi-card__label">Total solicitudes</span>
            <span className="op-kpi-card__value">{kpis.total}</span>
          </div>
          <div className="op-kpi-card">
            <span className="op-kpi-card__label">En revisión (pág.)</span>
            <span className="op-kpi-card__value op-kpi-card__value--review">
              {kpis.inReview}
            </span>
          </div>
          <div className="op-kpi-card">
            <span className="op-kpi-card__label">Observadas (pág.)</span>
            <span className="op-kpi-card__value op-kpi-card__value--rejected">
              {kpis.rejected}
            </span>
          </div>
          <div className="op-kpi-card">
            <span className="op-kpi-card__label">Aprobadas / Pago</span>
            <span className="op-kpi-card__value op-kpi-card__value--payment">
              {kpis.approvedOrPayment}
            </span>
          </div>
          <div className="op-kpi-card">
            <span className="op-kpi-card__label">Completadas</span>
            <span className="op-kpi-card__value op-kpi-card__value--completed">
              {kpis.completed}
            </span>
          </div>
        </section>

        {/* Filtros */}
        <section className="op-card">
          <div className="op-card__body op-stack">
            <div className="op-tabs">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  className={`op-tab ${filters.status === tab.value ? 'is-active' : ''}`}
                  onClick={() => updateFilters({ status: tab.value })}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="op-filter-bar">
              <Input
                label="Búsqueda rápida"
                size="small"
                leftIcon={<Search size={14} />}
                value={filters.search}
                onChange={(e) => updateFilters({ search: e.target.value })}
                placeholder="N° solicitud, nombre titular, cédula/RUC, dirección..."
              />
              <Input
                label="Código acometida"
                size="small"
                leftIcon={<Hash size={14} />}
                value={filters.connectionId}
                onChange={(e) =>
                  updateFilters({ connectionId: e.target.value })
                }
                placeholder="Ej. 14-293"
              />
              <Input
                label="Cédula / RUC cliente"
                size="small"
                leftIcon={<UserCheck size={14} />}
                value={filters.clientId}
                onChange={(e) => updateFilters({ clientId: e.target.value })}
                placeholder="Ej. 1102548963"
              />
              <Button size="xs" variant="dashed" onClick={resetFilters}>
                Limpiar
              </Button>
            </div>
          </div>
        </section>

        {error && (
          <div className="op-alert op-alert--danger">
            <AlertTriangle size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* Listado por filas tipo tabla con DataList */}
        <div className="op-list-board">
          {!isLoading && sortedItems.length > 0 && (
            <div className="op-list-head" role="row">
              <button
                type="button"
                className={`op-list-head__btn ${sortConfig?.key === 'requestNumber' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('requestNumber')}
              >
                <span>Solicitud</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`op-list-head__btn ${sortConfig?.key === 'connectionId' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('connectionId')}
              >
                <span>Acometida</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`op-list-head__btn ${sortConfig?.key === 'newClientName' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('newClientName')}
              >
                <span>Traspaso (Anterior → Nuevo)</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`op-list-head__btn ${sortConfig?.key === 'personType' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('personType')}
              >
                <span>Persona</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`op-list-head__btn ${sortConfig?.key === 'status' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('status')}
              >
                <span>Estado</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`op-list-head__btn ${sortConfig?.key === 'createdAt' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('createdAt')}
              >
                <span>Fecha</span>
                <ArrowUpDown size={11} />
              </button>
              <span className="op-list-head__action">Acción</span>
            </div>
          )}

          <DataList<OwnerChangeRequestResponseDto>
            data={isLoading ? [] : sortedItems}
            columns={columns}
            isLoading={isLoading}
            loadingState={<CircularProgress />}
            emptyState={
              <div className="op-empty-box">
                No se encontraron solicitudes de cambio de propietario con los
                filtros aplicados.
              </div>
            }
            gridClassName="op-request-rows"
            containerClassName="op-datalist-container"
            fullHeight={true}
            pagination={true}
            serverSidePagination={true}
            totalRecords={total}
            currentPage={page}
            pageSize={pageSize}
            onPageChange={(nextPage) => setPage(nextPage)}
            showRowsPerPage={false}
            showColumnModal={true}
            showFilters={true}
            showTotalRecords={true}
            sortConfig={sortConfig}
            onSort={(key, direction) => setSortConfig({ key, direction })}
            renderItem={(req) => (
              <article
                key={req.requestId}
                className="op-list-row"
                onClick={() =>
                  navigate(`/owner-process/requests/${req.requestId}`)
                }
              >
                <div className="op-list-row__cell">
                  <span className="op-list-row__number">
                    {req.requestNumber}
                  </span>
                  <span className="op-list-row__sub" title={req.address}>
                    <MapPin size={11} className="op-list-row__sub-icon" />
                    {req.address || 'Sin dirección'}
                  </span>
                </div>

                <div className="op-list-row__cell">
                  <span className="op-list-row__conn-pill">
                    <Hash size={11} />
                    {req.connectionId ?? '—'}
                  </span>
                </div>

                <div className="op-list-row__cell op-list-row__cell--wide">
                  <div className="op-list-row__transfer">
                    <span
                      className="op-list-row__owner-prev"
                      title={
                        req.previousClientName || req.previousClientId || '—'
                      }
                    >
                      {req.previousClientName || req.previousClientId || '—'}
                    </span>
                    <ArrowRight
                      size={13}
                      className="op-list-row__owner-arrow"
                    />
                    <span
                      className="op-list-row__owner-new"
                      title={req.newClientName || req.newClientId}
                    >
                      {req.newClientName || req.newClientId}
                    </span>
                  </div>
                  <span className="op-list-row__sub">
                    ID Nuevo: {req.newClientId}
                  </span>
                </div>

                <div className="op-list-row__cell">
                  <span className="op-list-row__person-pill">
                    <UserCheck size={11} />
                    {OWNER_PERSON_TYPE_LABELS[
                      req.personType as 'NATURAL' | 'JURIDICA'
                    ] ?? req.personType}
                  </span>
                </div>

                <div className="op-list-row__cell">
                  <OwnerProcessStatusBadge status={req.status} compact />
                </div>

                <div className="op-list-row__cell">
                  <span className="op-list-row__date">
                    <Calendar size={12} />
                    {formatOwnerDate(req.createdAt)}
                  </span>
                </div>

                <div className="op-list-row__action">
                  <Button
                    size="xs"
                    variant="dashed"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/owner-process/requests/${req.requestId}`);
                    }}
                    leftIcon={<Eye size={13} />}
                  >
                    Gestionar
                  </Button>
                </div>
              </article>
            )}
          />
        </div>
      </div>
    </PageLayout>
  );
};
