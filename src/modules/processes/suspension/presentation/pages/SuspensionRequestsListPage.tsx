import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import {
  DataList,
  type Column,
} from '@/shared/presentation/components/Table/DataList';
import {
  AlertTriangle,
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
  XCircle,
  Zap,
} from 'lucide-react';
import type {
  SuspensionRequestResponseDto,
  SuspensionStatus,
  SuspensionType,
} from '../../domain/dto/suspension-process.dto';
import { useSuspensionProcessContext } from '../context/SuspensionProcessContext';
import {
  SuspensionStatusBadge,
  SuspensionTypeBadge,
} from '../components/SuspensionStatusBadge';
import { formatSuspensionDate } from '../config/suspensionProcessConfig';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';
import '../styles/SuspensionProcess.css';
import '../styles/SuspensionRequestsListPage.css';

const STATUS_TABS: readonly { label: string; value: SuspensionStatus | '' }[] =
  [
    { label: 'Todas', value: '' },
    { label: 'Ingresadas', value: 'DOCS_SUBMITTED' },
    { label: 'Observadas', value: 'DOCS_REJECTED' },
    { label: 'Autorizadas', value: 'DOCS_APPROVED' },
    { label: 'Pago Pendiente', value: 'PAGO_PENDIENTE' },
    { label: 'Tasa Pagada', value: 'PAGO_CONFIRMADO' },
    { label: 'Orden Corte', value: 'OT_INSTALACION_EMITIDA' },
    { label: 'Corte Ejecutado', value: 'INSTALACION_COMPLETADA' },
    { label: 'Suspendidas', value: 'SUMINISTRO_ACTIVO' },
  ];

interface SuspensionListSortConfig {
  key: keyof SuspensionRequestResponseDto | string;
  direction: 'asc' | 'desc';
}

function getSortableValue(
  item: SuspensionRequestResponseDto,
  key: string,
): string {
  switch (key) {
    case 'requestNumber':
      return item.requestNumber ?? '';
    case 'connectionId':
      return item.connectionId ?? '';
    case 'clientName':
      return item.clientName || item.clientId || '';
    case 'suspensionType':
      return item.suspensionType ?? '';
    case 'status':
      return item.status ?? '';
    case 'createdAt':
      return item.createdAt ?? '';
    default:
      return '';
  }
}

export const SuspensionRequestsListPage: React.FC = () => {
  const navigate = useNavigate();
  const { listRequestsUseCase } = useSuspensionProcessContext();

  const [items, setItems] = useState<SuspensionRequestResponseDto[]>([]);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState<SuspensionStatus | ''>('');
  const [typeFilter, setTypeFilter] = useState<SuspensionType | ''>('');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortConfig, setSortConfig] =
    useState<SuspensionListSortConfig | null>(null);

  const toggleSort = (key: string) => {
    setSortConfig((prev) =>
      prev && prev.key === key
        ? { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' },
    );
  };

  const loadList = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await listRequestsUseCase.execute({
        status: statusFilter,
        suspensionType: typeFilter,
        limit: 50,
        offset: 0,
      });
      setItems(res.items);
      setTotal(res.total);
    } catch (err: unknown) {
      setError(
        extractSuspensionProcessErrorMessage(
          err,
          'No se pudo cargar el listado de solicitudes de suspensión.',
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [listRequestsUseCase, statusFilter, typeFilter]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
      [
        item.requestNumber,
        item.connectionId ?? '',
        item.clientId,
        item.clientName ?? '',
        item.suspensionType,
        item.reason ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [items, search]);

  const sortedItems = useMemo(() => {
    if (!sortConfig) return filteredItems;
    const copy = [...filteredItems];
    const dir = sortConfig.direction === 'asc' ? 1 : -1;
    copy.sort(
      (a, b) =>
        getSortableValue(a, String(sortConfig.key)).localeCompare(
          getSortableValue(b, String(sortConfig.key)),
          'es',
          { numeric: true, sensitivity: 'base' },
        ) * dir,
    );
    return copy;
  }, [filteredItems, sortConfig]);

  const kpis = useMemo(() => {
    const pendingReview = items.filter(
      (i) => i.status === 'DOCS_SUBMITTED' || i.status === 'PAGO_PENDIENTE',
    ).length;
    const inField = items.filter(
      (i) =>
        i.status === 'OT_INSTALACION_EMITIDA' ||
        i.status === 'INSTALACION_EN_PROCESO' ||
        i.status === 'INSTALACION_COMPLETADA',
    ).length;
    const completed = items.filter(
      (i) => i.status === 'SUMINISTRO_ACTIVO',
    ).length;
    return { total, pendingReview, inField, completed };
  }, [items, total]);

  const columns = useMemo<Column<SuspensionRequestResponseDto>[]>(
    () => [
      {
        id: 'requestNumber',
        header: 'N° Solicitud',
        accessor: 'requestNumber',
        sortable: true,
      },
      {
        id: 'connectionId',
        header: 'Acometida',
        accessor: (item) => item.connectionId ?? '—',
        sortable: true,
        sortKey: 'connectionId',
        filterValueGetter: (item) => item.connectionId ?? '',
      },
      {
        id: 'client',
        header: 'Titular',
        accessor: (item) => item.clientName || item.clientId,
        sortable: true,
        sortKey: 'clientName',
        filterValueGetter: (item) =>
          `${item.clientName ?? ''} ${item.clientId}`.trim(),
      },
      {
        id: 'suspensionType',
        header: 'Modalidad',
        accessor: (item) => <SuspensionTypeBadge type={item.suspensionType} />,
        sortable: true,
        sortKey: 'suspensionType',
        filterValueGetter: (item) => item.suspensionType,
      },
      {
        id: 'status',
        header: 'Estado',
        accessor: (item) => <SuspensionStatusBadge status={item.status} />,
        sortable: true,
        sortKey: 'status',
        filterValueGetter: (item) => item.status,
      },
      {
        id: 'reason',
        header: 'Motivo',
        accessor: (item) => item.reason || '—',
        filterValueGetter: (item) => item.reason ?? '',
      },
      {
        id: 'createdAt',
        header: 'Fecha',
        accessor: (item) => formatSuspensionDate(item.createdAt),
        sortable: true,
        sortKey: 'createdAt',
        filterValueGetter: (item) => formatSuspensionDate(item.createdAt),
      },
    ],
    [],
  );

  return (
    <PageLayout>
      <div className="sp-page sp-page--list">
        <header className="sp-header">
          <div className="sp-header__left">
            <div className="sp-header__icon">
              <XCircle size={22} />
            </div>
            <div>
              <h1 className="sp-header__title">
                Solicitudes de Suspensión de Servicio (Trámite 7)
              </h1>
              <p className="sp-header__subtitle">
                Gestión integral de suspensiones temporales
                (SUSPENDIDA_VOLUNTARIA) y definitivas (RETIRADA / CLAUSURA)
              </p>
            </div>
          </div>

          <div className="sp-header__actions">
            <Button
              size="xs"
              variant="dashed"
              onClick={() => void loadList()}
              leftIcon={<RefreshCw size={14} />}
            >
              Actualizar
            </Button>
            <Button
              size="xs"
              variant="dashed"
              onClick={() => navigate('/suspension-process/kardex')}
              leftIcon={<History size={14} />}
            >
              Kardex
            </Button>
            <Button
              size="xs"
              variant="dashed"
              onClick={() => navigate('/suspension-process/direct')}
              leftIcon={<Zap size={14} />}
            >
              Suspensión Directa
            </Button>
            <Button
              size="xs"
              variant="dashed"
              onClick={() => navigate('/suspension-process/new')}
              leftIcon={<FilePlus2 size={14} />}
            >
              Nueva Solicitud
            </Button>
          </div>
        </header>

        <section className="sp-kpi-grid">
          <div className="sp-kpi-card">
            <span className="sp-kpi-card__label">Total trámites</span>
            <span className="sp-kpi-card__value">{kpis.total}</span>
          </div>
          <div className="sp-kpi-card">
            <span className="sp-kpi-card__label">
              Revisión / Pago pendiente
            </span>
            <span className="sp-kpi-card__value sp-kpi-card__value--pending">
              {kpis.pendingReview}
            </span>
          </div>
          <div className="sp-kpi-card">
            <span className="sp-kpi-card__label">Cuadrilla / Campo</span>
            <span className="sp-kpi-card__value sp-kpi-card__value--field">
              {kpis.inField}
            </span>
          </div>
          <div className="sp-kpi-card">
            <span className="sp-kpi-card__label">Suspendidas en Catastro</span>
            <span className="sp-kpi-card__value sp-kpi-card__value--completed">
              {kpis.completed}
            </span>
          </div>
        </section>

        <section className="sp-card">
          <div className="sp-card__body sp-stack">
            <div className="sp-tabs">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  className={`sp-tab ${statusFilter === tab.value ? 'is-active' : ''}`}
                  onClick={() => setStatusFilter(tab.value)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="sp-search-row">
              <Input
                size="small"
                leftIcon={<Search size={14} />}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrar por N° solicitud, acometida, cédula, titular o motivo..."
              />
              <div className="sp-tabs">
                {(['', 'TEMPORAL', 'DEFINITIVA'] as const).map((t) => (
                  <button
                    key={t || 'ALL'}
                    type="button"
                    className={`sp-tab ${typeFilter === t ? 'is-active' : ''}`}
                    onClick={() => setTypeFilter(t)}
                  >
                    {t === ''
                      ? 'Todas las modalidades'
                      : t === 'TEMPORAL'
                        ? 'Temporal'
                        : 'Definitiva'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {error && (
          <div className="sp-alert sp-alert--danger">
            <div className="sp-alert__content">
              <AlertTriangle size={16} />
              <span>{error}</span>
            </div>
          </div>
        )}

        <div className="sp-list-board">
          {!isLoading && sortedItems.length > 0 && (
            <div className="sp-list-head" role="row">
              <button
                type="button"
                className={`sp-list-head__btn ${sortConfig?.key === 'requestNumber' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('requestNumber')}
              >
                <span>Solicitud</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`sp-list-head__btn ${sortConfig?.key === 'connectionId' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('connectionId')}
              >
                <span>Acometida</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`sp-list-head__btn ${sortConfig?.key === 'clientName' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('clientName')}
              >
                <span>Titular</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`sp-list-head__btn ${sortConfig?.key === 'suspensionType' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('suspensionType')}
              >
                <span>Modalidad / Motivo</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`sp-list-head__btn ${sortConfig?.key === 'status' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('status')}
              >
                <span>Estado</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`sp-list-head__btn ${sortConfig?.key === 'createdAt' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('createdAt')}
              >
                <span>Fecha</span>
                <ArrowUpDown size={11} />
              </button>
              <span className="sp-list-head__action">Acción</span>
            </div>
          )}

          <DataList<SuspensionRequestResponseDto>
            data={isLoading ? [] : sortedItems}
            columns={columns}
            isLoading={isLoading}
            loadingState={<CircularProgress />}
            emptyState={
              <div className="sp-empty-box">
                No existen solicitudes de suspensión para los filtros
                seleccionados.
              </div>
            }
            gridClassName="sp-request-rows"
            containerClassName="sp-datalist-container"
            fullHeight={true}
            pagination={true}
            pageSize={12}
            showRowsPerPage={true}
            showColumnModal={true}
            showFilters={true}
            showTotalRecords={true}
            sortConfig={sortConfig}
            onSort={(key, direction) => setSortConfig({ key, direction })}
            renderItem={(item) => (
              <article
                key={item.requestId}
                className="sp-list-row"
                onClick={() =>
                  navigate(`/suspension-process/requests/${item.requestId}`)
                }
              >
                <div className="sp-list-row__cell">
                  <span className="sp-list-row__number">
                    {item.requestNumber}
                  </span>
                  <span className="sp-list-row__sub" title={item.address}>
                    <MapPin size={11} className="sp-list-row__sub-icon" />
                    {item.address || 'Sin dirección'}
                  </span>
                </div>

                <div className="sp-list-row__cell">
                  <span className="sp-list-row__conn-pill">
                    <Hash size={11} />
                    {item.connectionId ?? '—'}
                  </span>
                </div>

                <div className="sp-list-row__cell">
                  <span
                    className="sp-list-row__primary"
                    title={item.clientName || item.clientId}
                  >
                    <UserCheck size={13} className="sp-list-row__sub-icon" />
                    {item.clientName || item.clientId}
                  </span>
                  <span className="sp-list-row__sub">{item.clientId}</span>
                </div>

                <div className="sp-list-row__cell">
                  <SuspensionTypeBadge type={item.suspensionType} />
                  <span
                    className="sp-list-row__sub"
                    title={item.reason || undefined}
                  >
                    {item.reason || 'Sin motivo detallado'}
                  </span>
                </div>

                <div className="sp-list-row__cell">
                  <SuspensionStatusBadge status={item.status} />
                </div>

                <div className="sp-list-row__cell">
                  <span className="sp-list-row__date">
                    <Calendar size={12} />
                    {formatSuspensionDate(item.createdAt)}
                  </span>
                </div>

                <div className="sp-list-row__action">
                  <Button
                    size="xs"
                    variant="dashed"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/suspension-process/requests/${item.requestId}`);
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
