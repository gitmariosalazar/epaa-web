import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import {
  DataList,
  type Column
} from '@/shared/presentation/components/Table/DataList';
import {
  ArrowUpDown,
  Award,
  Calendar,
  Eye,
  FilePlus2,
  Hash,
  Heart,
  MapPin,
  RefreshCw,
  Search,
  UserCheck,
  Zap
} from 'lucide-react';
import type {
  BenefitRequestResponseDto,
  BenefitStatus,
  BenefitType
} from '../../domain/dto/benefit-process.dto';
import { useBenefitProcessContext } from '../context/BenefitProcessContext';
import {
  BenefitStatusBadge,
  BenefitTypeBadge
} from '../components/BenefitStatusBadge';
import { formatBenefitDate } from '../config/benefitProcessConfig';
import { extractBenefitProcessErrorMessage } from '../../infrastructure/mappers/benefit-process-error.helper';
import '../styles/BenefitProcess.css';
import '../styles/BenefitRequestsListPage.css';

interface BenefitListSortConfig {
  key: keyof BenefitRequestResponseDto | string;
  direction: 'asc' | 'desc';
}

function getSortableValue(
  item: BenefitRequestResponseDto,
  key: string
): string {
  switch (key) {
    case 'requestNumber':
      return item.requestNumber ?? '';
    case 'benefitType':
      return item.benefitType ?? '';
    case 'connectionId':
      return item.connectionId ?? '';
    case 'clientName':
      return item.clientName || item.clientId || '';
    case 'status':
      return item.status ?? '';
    case 'createdAt':
      return item.createdAt ?? '';
    default:
      return '';
  }
}

export const BenefitRequestsListPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTypeParam = searchParams.get('type')?.toUpperCase();
  const initialType: BenefitType | '' =
    initialTypeParam === 'TERCERA_EDAD' || initialTypeParam === 'DISCAPACIDAD'
      ? initialTypeParam
      : '';

  const { listRequestsUseCase } = useBenefitProcessContext();

  const [items, setItems] = useState<BenefitRequestResponseDto[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [benefitType, setBenefitType] = useState<BenefitType | ''>(initialType);
  const [status, setStatus] = useState<BenefitStatus | ''>('');
  const [connectionQuery, setConnectionQuery] = useState('');
  const [clientId, setClientId] = useState('');
  const [sortConfig, setSortConfig] = useState<BenefitListSortConfig | null>(
    null
  );

  const toggleSort = (key: string) => {
    setSortConfig((prev) =>
      prev && prev.key === key
        ? { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' }
    );
  };

  useEffect(() => {
    setBenefitType(initialType);
  }, [initialType]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await listRequestsUseCase.execute({
        benefitType: benefitType || undefined,
        status: status || undefined,
        connectionId: connectionQuery.trim() || undefined,
        clientId: clientId.trim() || undefined,
        limit: 50,
        offset: 0
      });
      setItems(res.items);
      setTotal(res.total);
    } catch (err: unknown) {
      setError(
        extractBenefitProcessErrorMessage(
          err,
          'No se pudieron cargar las solicitudes de beneficios sociales.'
        )
      );
    } finally {
      setIsLoading(false);
    }
  }, [listRequestsUseCase, benefitType, status, connectionQuery, clientId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const kpis = useMemo(() => {
    const pendingReview = items.filter(
      (i) => i.status === 'DOCS_SUBMITTED'
    ).length;
    const readyToActivate = items.filter(
      (i) => i.status === 'DOCS_APPROVED'
    ).length;
    const active = items.filter((i) => i.status === 'SUMINISTRO_ACTIVO').length;
    const tercera = items.filter(
      (i) => i.benefitType === 'TERCERA_EDAD'
    ).length;
    const discap = items.filter((i) => i.benefitType === 'DISCAPACIDAD').length;
    return { pendingReview, readyToActivate, active, tercera, discap };
  }, [items]);

  const columns = useMemo<Column<BenefitRequestResponseDto>[]>(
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
        accessor: (item) => item.connectionId ?? '—',
        sortable: true,
        sortKey: 'connectionId',
        filterValueGetter: (item) => item.connectionId ?? ''
      },
      {
        id: 'beneficiary',
        header: 'Beneficiario',
        accessor: (item) => item.clientName || item.clientId,
        sortable: true,
        sortKey: 'clientName',
        filterValueGetter: (item) =>
          `${item.clientName ?? ''} ${item.clientId}`.trim()
      },
      {
        id: 'benefitType',
        header: 'Modalidad',
        accessor: (item) => <BenefitTypeBadge type={item.benefitType} />,
        sortable: true,
        sortKey: 'benefitType',
        filterValueGetter: (item) => item.benefitType
      },
      {
        id: 'conadis',
        header: 'CONADIS / Grado',
        accessor: (item) =>
          item.benefitType === 'DISCAPACIDAD'
            ? `${item.conadisCard ?? '—'}${
                item.disabilityPercentage !== null
                  ? ` (${item.disabilityPercentage}%)`
                  : ''
              }`
            : 'N/A (65+)',
        filterValueGetter: (item) => item.conadisCard ?? ''
      },
      {
        id: 'status',
        header: 'Estado',
        accessor: (item) => <BenefitStatusBadge status={item.status} />,
        sortable: true,
        sortKey: 'status',
        filterValueGetter: (item) => item.status
      },
      {
        id: 'createdAt',
        header: 'Fecha',
        accessor: (item) => formatBenefitDate(item.createdAt),
        sortable: true,
        sortKey: 'createdAt',
        filterValueGetter: (item) => formatBenefitDate(item.createdAt)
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
      <div className="op-page bp-page--list">
        <header className="op-header">
          <div className="op-header__left">
            <div className="op-header__icon">
              <Heart size={22} />
            </div>
            <div>
              <h1 className="op-header__title">
                Solicitudes de Beneficios Sociales
              </h1>
              <p className="op-header__subtitle">
                Gestión de Trámite 5 (Tercera Edad · $1.00) y Trámite 6
                (Discapacidad · $1.00)
              </p>
            </div>
          </div>

          <div className="bp-header__actions">
            <Button
              size="xs"
              variant="dashed"
              onClick={() => navigate('/benefit-process/records')}
              leftIcon={<Award size={14} />}
            >
              Padrón Activo
            </Button>
            <Button
              size="xs"
              variant="dashed"
              onClick={() => navigate('/benefit-process/direct')}
              leftIcon={<Zap size={14} />}
            >
              Aplicación Directa
            </Button>
            <Button
              size="xs"
              variant="primary"
              onClick={() =>
                navigate(
                  benefitType
                    ? `/benefit-process/new?type=${benefitType}`
                    : '/benefit-process/new'
                )
              }
              leftIcon={<FilePlus2 size={14} />}
            >
              Nueva Solicitud
            </Button>
          </div>
        </header>

        <section className="bp-kpi-grid">
          <div className="bp-kpi-card">
            <span className="bp-kpi-card__label">Total solicitudes</span>
            <span className="bp-kpi-card__value">{total}</span>
          </div>
          <div className="bp-kpi-card">
            <span className="bp-kpi-card__label">En revisión documental</span>
            <span className="bp-kpi-card__value bp-kpi-card__value--review">
              {kpis.pendingReview}
            </span>
          </div>
          <div className="bp-kpi-card">
            <span className="bp-kpi-card__label">Listas para activar</span>
            <span className="bp-kpi-card__value bp-kpi-card__value--ready">
              {kpis.readyToActivate}
            </span>
          </div>
          <div className="bp-kpi-card">
            <span className="bp-kpi-card__label">Beneficios activos</span>
            <span className="bp-kpi-card__value bp-kpi-card__value--active">
              {kpis.active}
            </span>
          </div>
          <div className="bp-kpi-card">
            <span className="bp-kpi-card__label">3ra Edad / Discapacidad</span>
            <span className="bp-kpi-card__value bp-kpi-card__value--split">
              {kpis.tercera} / {kpis.discap}
            </span>
          </div>
        </section>

        <section className="bp-card">
          <div className="bp-card__body">
            <div className="bp-filters">
              <div className="bp-field bp-list__filter--type">
                <label className="bp-field__label">Tipo de Beneficio</label>
                <select
                  className="bp-select"
                  value={benefitType}
                  onChange={(e) =>
                    setBenefitType(e.target.value as BenefitType | '')
                  }
                >
                  <option value="">Todos (3ra Edad y Discapacidad)</option>
                  <option value="TERCERA_EDAD">Tercera Edad (Trámite 5)</option>
                  <option value="DISCAPACIDAD">Discapacidad (Trámite 6)</option>
                </select>
              </div>

              <div className="bp-field bp-list__filter--status">
                <label className="bp-field__label">Estado</label>
                <select
                  className="bp-select"
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as BenefitStatus | '')
                  }
                >
                  <option value="">Todos los estados</option>
                  <option value="DOCS_SUBMITTED">Expediente Enviado</option>
                  <option value="DOCS_REJECTED">Documentos Observados</option>
                  <option value="DOCS_APPROVED">Derecho Validado</option>
                  <option value="SUMINISTRO_ACTIVO">Beneficio Activo</option>
                  <option value="ANULADA">Anulada</option>
                </select>
              </div>

              <div className="bp-list__filter--connection">
                <Input
                  label="Acometida / N° Solicitud"
                  value={connectionQuery}
                  onChange={(e) => setConnectionQuery(e.target.value)}
                  placeholder="Ej. 14-293 o SOL-..."
                />
              </div>

              <div className="bp-list__filter--client">
                <Input
                  label="Cédula Beneficiario"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  placeholder="Ej. 1001590650"
                />
              </div>

              <Button
                size="xs"
                variant="dashed"
                onClick={() => void loadData()}
                leftIcon={<Search size={14} />}
              >
                Buscar
              </Button>
              <Button
                size="xs"
                variant="dashed"
                onClick={() => {
                  setBenefitType('');
                  setStatus('');
                  setConnectionQuery('');
                  setClientId('');
                }}
                leftIcon={<RefreshCw size={14} />}
              >
                Limpiar
              </Button>
            </div>
          </div>
        </section>

        {error && (
          <div className="bp-alert bp-alert--danger">
            <div className="bp-alert__content">{error}</div>
          </div>
        )}

        <div className="bp-list-board">
          {!isLoading && sortedItems.length > 0 && (
            <div className="bp-list-head" role="row">
              <button
                type="button"
                className={`bp-list-head__btn ${sortConfig?.key === 'requestNumber' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('requestNumber')}
              >
                <span>Solicitud</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`bp-list-head__btn ${sortConfig?.key === 'connectionId' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('connectionId')}
              >
                <span>Acometida</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`bp-list-head__btn ${sortConfig?.key === 'clientName' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('clientName')}
              >
                <span>Beneficiario</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`bp-list-head__btn ${sortConfig?.key === 'benefitType' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('benefitType')}
              >
                <span>Modalidad / CONADIS</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`bp-list-head__btn ${sortConfig?.key === 'status' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('status')}
              >
                <span>Estado</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`bp-list-head__btn ${sortConfig?.key === 'createdAt' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('createdAt')}
              >
                <span>Fecha</span>
                <ArrowUpDown size={11} />
              </button>
              <span className="bp-list-head__action">Acción</span>
            </div>
          )}

          <DataList<BenefitRequestResponseDto>
            data={isLoading ? [] : sortedItems}
            columns={columns}
            isLoading={isLoading}
            loadingState={<CircularProgress />}
            emptyState={
              <div className="bp-empty-box">
                No se encontraron solicitudes de beneficios con los filtros
                seleccionados.
              </div>
            }
            gridClassName="bp-request-rows"
            containerClassName="bp-datalist-container"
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
                className="bp-list-row"
                onClick={() =>
                  navigate(`/benefit-process/requests/${item.requestId}`)
                }
              >
                <div className="bp-list-row__cell">
                  <span className="bp-list-row__number">
                    {item.requestNumber}
                  </span>
                  <span className="bp-list-row__sub" title={item.address}>
                    <MapPin size={11} className="bp-list-row__sub-icon" />
                    {item.address || 'Sin dirección'}
                  </span>
                </div>

                <div className="bp-list-row__cell">
                  <span className="bp-list-row__conn-pill">
                    <Hash size={11} />
                    {item.connectionId ?? '—'}
                  </span>
                </div>

                <div className="bp-list-row__cell">
                  <span
                    className="bp-list-row__primary"
                    title={item.clientName || item.clientId}
                  >
                    <UserCheck size={13} className="bp-list-row__sub-icon" />
                    {item.clientName || item.clientId}
                  </span>
                  <span className="bp-list-row__sub">{item.clientId}</span>
                </div>

                <div className="bp-list-row__cell">
                  <BenefitTypeBadge type={item.benefitType} />
                  <span className="bp-list-row__sub">
                    {item.benefitType === 'DISCAPACIDAD'
                      ? `${item.conadisCard ?? '—'}${
                          item.disabilityPercentage !== null
                            ? ` · ${item.disabilityPercentage}%`
                            : ''
                        }`
                      : 'Adulto Mayor (65+)'}
                  </span>
                </div>

                <div className="bp-list-row__cell">
                  <BenefitStatusBadge status={item.status} />
                </div>

                <div className="bp-list-row__cell">
                  <span className="bp-list-row__date">
                    <Calendar size={12} />
                    {formatBenefitDate(item.createdAt)}
                  </span>
                </div>

                <div className="bp-list-row__action">
                  <Button
                    size="xs"
                    variant="dashed"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/benefit-process/requests/${item.requestId}`);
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
