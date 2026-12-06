import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import {
  ArrowLeft,
  Award,
  RefreshCw,
  Search,
  ShieldOff,
} from 'lucide-react';
import type {
  BenefitRecordResponseDto,
  BenefitRecordStatus,
  BenefitType,
} from '../../domain/dto/benefit-process.dto';
import { useBenefitProcessContext } from '../context/BenefitProcessContext';
import {
  BenefitRecordStatusBadge,
  BenefitTypeBadge,
} from '../components/BenefitStatusBadge';
import { RevokeBenefitModal } from '../components/RevokeBenefitModal';
import { formatBenefitOnlyDate } from '../config/benefitProcessConfig';
import { extractBenefitProcessErrorMessage } from '../../infrastructure/mappers/benefit-process-error.helper';
import '../styles/BenefitProcess.css';
import '../styles/BenefitRecordsPage.css';
import { Select } from '@/shared/presentation/components/Input/Select';

export const BenefitRecordsPage: React.FC = () => {
  const navigate = useNavigate();
  const { listRecordsUseCase } = useBenefitProcessContext();

  const [records, setRecords] = useState<BenefitRecordResponseDto[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [benefitType, setBenefitType] = useState<BenefitType | ''>('');
  const [status, setStatus] = useState<BenefitRecordStatus | ''>('ACTIVO');
  const [connectionQuery, setConnectionQuery] = useState('');
  const [clientId, setClientId] = useState('');
  const [revokeTarget, setRevokeTarget] =
    useState<BenefitRecordResponseDto | null>(null);

  const loadRecords = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await listRecordsUseCase.execute({
        benefitType: benefitType || undefined,
        status: status || undefined,
        connectionId: connectionQuery.trim() || undefined,
        clientId: clientId.trim() || undefined,
        limit: 50,
        offset: 0,
      });
      setRecords(res.items);
      setTotal(res.total);
    } catch (err: unknown) {
      setError(
        extractBenefitProcessErrorMessage(
          err,
          'No se pudo cargar el padrón de beneficios sociales.',
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [listRecordsUseCase, benefitType, status, connectionQuery, clientId]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  return (
    <PageLayout>
      <div className="bp-page">
        <header className="bp-header">
          <div className="bp-header__left">
            <Button
              size="xs"
              variant="dashed"
              onClick={() => navigate('/benefit-process/list')}
              leftIcon={<ArrowLeft size={14} />}
            >
              Solicitudes
            </Button>
            <div className="bp-header__icon">
              <Award size={22} />
            </div>
            <div>
              <h1 className="bp-header__title">
                Padrón e Historial de Beneficios ({total})
              </h1>
              <p className="bp-header__subtitle">
                Registros oficiales en <code>public.acometida_beneficio</code>{' '}
                (Tercera Edad y Discapacidad)
              </p>
            </div>
          </div>
          <Button
            size="xs"
            variant="dashed"
            onClick={() => void loadRecords()}
            leftIcon={<RefreshCw size={14} />}
          >
            Actualizar
          </Button>
        </header>

        <section className="bp-card">
          <div className="bp-card__body">
            <div className="bp-filters">
              <div className="bp-field bp-records__filter--type">
                <label className="bp-field__label">Tipo de Beneficio</label>
                <select
                  className="bp-select"
                  value={benefitType}
                  onChange={(e) =>
                    setBenefitType(e.target.value as BenefitType | '')
                  }
                >
                  <option value="">Todos</option>
                  <option value="TERCERA_EDAD">Tercera Edad</option>
                  <option value="DISCAPACIDAD">Discapacidad</option>
                </select>
              </div>
              <div className="bp-field bp-records__filter--status">
                <label className="bp-field__label">Estado</label>
                <Select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as BenefitRecordStatus | '')
                  }
                >
                  <option value="">Todos</option>
                  <option value="ACTIVO">ACTIVO</option>
                  <option value="REVOCADO">REVOCADO</option>
                  <option value="VENCIDO">VENCIDO</option>
                </Select>
              </div>
              <div className="bp-records__filter--connection">
                <Input
                  label="Acometida / Resolución"
                  value={connectionQuery}
                  onChange={(e) => setConnectionQuery(e.target.value)}
                  placeholder="Ej. 14-293"
                />
              </div>
              <div className="bp-records__filter--client">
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
                onClick={() => void loadRecords()}
                leftIcon={<Search size={14} />}
              >
                Filtrar
              </Button>
            </div>
          </div>
        </section>

        {error && (
          <div className="bp-alert bp-alert--danger">
            <div className="bp-alert__content">{error}</div>
          </div>
        )}

        <section className="bp-card">
          <div className="bp-card__body bp-records__table-body">
            {isLoading ? (
              <div className="bp-empty-box">
                <CircularProgress />
              </div>
            ) : records.length === 0 ? (
              <div className="bp-empty-box">
                No existen beneficios registrados con los criterios indicados.
              </div>
            ) : (
              <div className="bp-table-wrap">
                <table className="bp-table">
                  <thead>
                    <tr>
                      <th>Acometida</th>
                      <th>Beneficiario</th>
                      <th>Beneficio</th>
                      <th>Resolución / Trámite</th>
                      <th>CONADIS / Grado</th>
                      <th>Vigencia</th>
                      <th>Estado</th>
                      <th>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((rec) => (
                      <tr key={rec.benefitId}>
                        <td>
                          <strong>{rec.connectionId}</strong>
                        </td>
                        <td>
                          <div className="bp-records__client-name">
                            {rec.clientName}
                          </div>
                          <div className="bp-doc-row__sub">{rec.clientId}</div>
                        </td>
                        <td>
                          <BenefitTypeBadge type={rec.benefitTypeCode} />
                        </td>
                        <td>
                          {rec.requestId ? (
                            <Button
                              size="xs"
                              variant="ghost"
                              onClick={() =>
                                navigate(
                                  `/benefit-process/requests/${rec.requestId}`,
                                )
                              }
                            >
                              {rec.resolutionNumber || rec.requestNumber}
                            </Button>
                          ) : (
                            rec.resolutionNumber || 'Aplicación directa'
                          )}
                        </td>
                        <td>
                          {rec.benefitTypeCode === 'DISCAPACIDAD' ? (
                            <span>
                              {rec.conadisCard ?? '—'}
                              {rec.disabilityPercentage !== null
                                ? ` (${rec.disabilityPercentage}%)`
                                : ''}
                            </span>
                          ) : (
                            <span className="bp-doc-row__sub">N/A (65+)</span>
                          )}
                        </td>
                        <td>
                          <div>Inicio: {formatBenefitOnlyDate(rec.startDate)}</div>
                          {rec.expirationDate && (
                            <div className="bp-doc-row__sub">
                              Vence: {formatBenefitOnlyDate(rec.expirationDate)}
                            </div>
                          )}
                          {rec.endDate && (
                            <div className="bp-doc-row__sub">
                              Fin: {formatBenefitOnlyDate(rec.endDate)} (
                              {rec.terminationReason ?? 'Revocado'})
                            </div>
                          )}
                        </td>
                        <td>
                          <BenefitRecordStatusBadge status={rec.status} />
                        </td>
                        <td>
                          {rec.status.toUpperCase() === 'ACTIVO' ? (
                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() => setRevokeTarget(rec)}
                              leftIcon={<ShieldOff size={12} />}
                            >
                              Revocar
                            </Button>
                          ) : (
                            <span className="bp-doc-row__sub">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        <RevokeBenefitModal
          isOpen={revokeTarget !== null}
          onClose={() => setRevokeTarget(null)}
          record={revokeTarget}
          onSuccess={() => void loadRecords()}
        />
      </div>
    </PageLayout>
  );
};
