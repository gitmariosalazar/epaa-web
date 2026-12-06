import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import {
  AlertTriangle,
  ArrowLeft,
  History,
  RefreshCw,
  Search,
} from 'lucide-react';
import type {
  SuspensionHistoryEntryResponseDto,
  SuspensionType,
} from '../../domain/dto/suspension-process.dto';
import { useSuspensionProcessContext } from '../context/SuspensionProcessContext';
import { SuspensionKardexTimeline } from '../components/SuspensionKardexTimeline';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';
import '../styles/SuspensionProcess.css';

export const SuspensionKardexPage: React.FC = () => {
  const navigate = useNavigate();
  const { getSuspensionHistoryUseCase } = useSuspensionProcessContext();

  const [connectionFilter, setConnectionFilter] = useState('');
  const [clientFilter, setClientFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<SuspensionType | ''>('');
  const [entries, setEntries] = useState<SuspensionHistoryEntryResponseDto[]>(
    [],
  );
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadKardex = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await getSuspensionHistoryUseCase.execute({
        connectionId: connectionFilter.trim() || undefined,
        clientId: clientFilter.trim() || undefined,
        suspensionType: typeFilter,
        limit: 50,
        offset: 0,
      });
      setEntries(res.items);
      setTotal(res.total);
    } catch (err: unknown) {
      setError(
        extractSuspensionProcessErrorMessage(
          err,
          'No se pudo cargar el Kardex de suspensiones.',
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [
    getSuspensionHistoryUseCase,
    connectionFilter,
    clientFilter,
    typeFilter,
  ]);

  useEffect(() => {
    void loadKardex();
  }, [loadKardex]);

  return (
    <PageLayout>
      <div className="sp-page">
        <header className="sp-header">
          <div className="sp-header__left">
            <Button
              size="xs"
              variant="dashed"
              onClick={() => navigate('/suspension-process/list')}
              leftIcon={<ArrowLeft size={14} />}
            >
              Volver
            </Button>
            <div className="sp-header__icon">
              <History size={22} />
            </div>
            <div>
              <h1 className="sp-header__title">
                Kardex Histórico de Suspensiones ({total})
              </h1>
              <p className="sp-header__subtitle">
                Auditoría de suspensiones temporales (SUSPENDIDA_VOLUNTARIA) y
                definitivas (RETIRADA / CLAUSURADA) con respaldo digital
              </p>
            </div>
          </div>
          <Button
            size="xs"
            variant="dashed"
            onClick={() => void loadKardex()}
            leftIcon={<RefreshCw size={14} />}
          >
            Actualizar
          </Button>
        </header>

        <section className="sp-card">
          <div className="sp-card__body sp-stack">
            <div className="sp-form-grid">
              <Input
                label="Código de Acometida"
                size="small"
                leftIcon={<Search size={14} />}
                value={connectionFilter}
                onChange={(e) => setConnectionFilter(e.target.value)}
                placeholder="Ej. 14-293"
              />
              <Input
                label="Cédula / RUC Titular"
                size="small"
                leftIcon={<Search size={14} />}
                value={clientFilter}
                onChange={(e) => setClientFilter(e.target.value)}
                placeholder="Ej. 1001590650"
              />
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.45rem' }}>
                {(['', 'TEMPORAL', 'DEFINITIVA'] as const).map((t) => (
                  <button
                    key={t || 'ALL'}
                    type="button"
                    className={`sp-tab ${typeFilter === t ? 'is-active' : ''}`}
                    onClick={() => setTypeFilter(t)}
                  >
                    {t === ''
                      ? 'Todas'
                      : t === 'TEMPORAL'
                        ? 'Temporales'
                        : 'Definitivas'}
                  </button>
                ))}
              </div>
            </div>

            {isLoading ? (
              <div className="sp-empty-box">
                <CircularProgress />
              </div>
            ) : error ? (
              <div className="sp-alert sp-alert--danger">
                <div className="sp-alert__content">
                  <AlertTriangle size={16} />
                  <span>{error}</span>
                </div>
              </div>
            ) : (
              <SuspensionKardexTimeline entries={entries} />
            )}
          </div>
        </section>
      </div>
    </PageLayout>
  );
};
