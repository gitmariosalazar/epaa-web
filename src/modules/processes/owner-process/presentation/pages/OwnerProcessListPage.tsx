import React from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  FilePlus2,
  Hash,
  History,
  MapPin,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';
import type { OwnerChangeStatus } from '../../domain/dto/owner-process.dto';
import { useOwnerProcessListViewModel } from '../hooks/useOwnerProcessListViewModel';
import { OwnerProcessStatusBadge } from '../components/OwnerProcessStatusBadge';
import {
  formatOwnerDate,
  OWNER_PERSON_TYPE_LABELS,
} from '../config/ownerProcessConfig';
import '../styles/OwnerProcess.css';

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
  { label: 'Anuladas', value: 'ANULADA' },
];

interface OwnerProcessListPageProps {
  initialStatus?: OwnerChangeStatus | '';
}

export const OwnerProcessListPage: React.FC<OwnerProcessListPageProps> = ({
  initialStatus = '',
}) => {
  const navigate = useNavigate();
  const {
    items,
    total,
    totalPages,
    page,
    setPage,
    filters,
    updateFilters,
    resetFilters,
    kpis,
    isLoading,
    error,
    refresh,
  } = useOwnerProcessListViewModel(initialStatus);

  return (
    <PageLayout>
      <div className="op-page">
        {/* Header */}
        <header className="op-header">
          <div className="op-header__left">
            <div className="op-header__icon">
              <Users size={22} />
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
              size="sm"
              variant="outline"
              onClick={() => void refresh()}
              leftIcon={<RefreshCw size={14} />}
            >
              Actualizar
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate('/owner-process/kardex')}
              leftIcon={<History size={14} />}
            >
              Kardex
            </Button>
            <Button
              size="sm"
              variant="subtle"
              color="amber"
              onClick={() => navigate('/owner-process/direct-change')}
              leftIcon={<Zap size={14} />}
            >
              Cambio Directo
            </Button>
            <Button
              size="sm"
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
            <span className="op-kpi-card__value" style={{ color: '#2563eb' }}>
              {kpis.inReview}
            </span>
          </div>
          <div className="op-kpi-card">
            <span className="op-kpi-card__label">Observadas (pág.)</span>
            <span className="op-kpi-card__value" style={{ color: '#dc2626' }}>
              {kpis.rejected}
            </span>
          </div>
          <div className="op-kpi-card">
            <span className="op-kpi-card__label">Aprobadas / Pago</span>
            <span className="op-kpi-card__value" style={{ color: '#d97706' }}>
              {kpis.approvedOrPayment}
            </span>
          </div>
          <div className="op-kpi-card">
            <span className="op-kpi-card__label">Completadas</span>
            <span className="op-kpi-card__value" style={{ color: '#16a34a' }}>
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
              <Button size="sm" variant="outline" onClick={resetFilters}>
                Limpiar
              </Button>
            </div>
          </div>
        </section>

        {/* Listado */}
        {isLoading ? (
          <div className="op-empty-box">
            <CircularProgress />
          </div>
        ) : error ? (
          <div className="op-alert op-alert--danger">
            <AlertTriangle size={16} />
            <span>{error}</span>
          </div>
        ) : items.length === 0 ? (
          <div className="op-empty-box">
            No se encontraron solicitudes de cambio de propietario con los
            filtros aplicados.
          </div>
        ) : (
          <section className="op-request-grid">
            {items.map((req) => (
              <article
                key={req.requestId}
                className="op-request-card"
                onClick={() =>
                  navigate(`/owner-process/requests/${req.requestId}`)
                }
              >
                <div className="op-request-card__top">
                  <span className="op-request-card__number">
                    {req.requestNumber}
                  </span>
                  <OwnerProcessStatusBadge status={req.status} compact />
                </div>

                <div className="op-request-card__owners">
                  <span>
                    {req.previousClientName || req.previousClientId || '—'}
                  </span>
                  <ArrowRight size={13} />
                  <strong>{req.newClientName || req.newClientId}</strong>
                </div>

                <div className="op-request-card__meta">
                  <span>
                    <Hash size={12} /> Acometida:{' '}
                    <strong>{req.connectionId ?? '—'}</strong>
                  </span>
                  <span>
                    <UserCheck size={12} />{' '}
                    {OWNER_PERSON_TYPE_LABELS[
                      req.personType as 'NATURAL' | 'JURIDICA'
                    ] ?? req.personType}
                  </span>
                  <span>
                    <Calendar size={12} /> {formatOwnerDate(req.createdAt)}
                  </span>
                </div>

                <div className="op-request-card__meta">
                  <span>
                    <MapPin size={12} /> {req.address || 'Sin dirección'}
                  </span>
                </div>
              </article>
            ))}
          </section>
        )}

        {/* Paginación */}
        {total > 0 && (
          <div className="op-pagination">
            <span className="op-muted-inline">
              Mostrando página {page} de {totalPages} ({total} solicitudes)
            </span>
            <div className="op-modal-footer__actions">
              <Button
                size="xs"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Anterior
              </Button>
              <Button
                size="xs"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Siguiente
              </Button>
            </div>
          </div>
        )}
      </div>
    </PageLayout>
  );
};
