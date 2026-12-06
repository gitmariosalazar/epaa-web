import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import {
  ArrowLeft,
  Hash,
  History,
  Search,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import type {
  CurrentOwnerResponseDto,
  OwnerHistoryEntryResponseDto
} from '../../domain/dto/owner-process.dto';
import { useOwnerProcessContext } from '../context/OwnerProcessContext';
import { OwnerKardexTimeline } from '../components/OwnerKardexTimeline';
import { formatOwnerDate } from '../config/ownerProcessConfig';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';
import '../styles/OwnerProcess.css';
import { InputCadastralKey } from '@/shared/presentation/components/Input/InputCadastralKey';

type SearchMode = 'connection' | 'client';

/**
 * Consulta y Auditoría de Titular Vigente + Kardex Histórico de Propietarios
 * (por acometida o por cédula/RUC de cliente).
 */
export const OwnerKardexPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    getCurrentOwnerUseCase,
    getHistoryByConnectionUseCase,
    getHistoryByClientUseCase
  } = useOwnerProcessContext();

  const [mode, setMode] = useState<SearchMode>('connection');
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [currentOwner, setCurrentOwner] =
    useState<CurrentOwnerResponseDto | null>(null);
  const [entries, setEntries] = useState<OwnerHistoryEntryResponseDto[]>([]);
  const [total, setTotal] = useState(0);

  const handleSearch = async () => {
    const q = query.trim();
    if (!q) return;

    setIsLoading(true);
    setCurrentOwner(null);
    setEntries([]);
    setTotal(0);

    try {
      if (mode === 'connection') {
        const [owner, history] = await Promise.all([
          getCurrentOwnerUseCase.execute(q),
          getHistoryByConnectionUseCase.execute(q)
        ]);
        setCurrentOwner(owner);
        setEntries(history);
        setTotal(history.length);
      } else {
        const result = await getHistoryByClientUseCase.execute(q, 50, 0);
        setEntries(result.items);
        setTotal(result.total);
      }
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractOwnerProcessErrorMessage(
          err,
          'No se encontraron registros para el criterio ingresado.'
        ),
        'Sin resultados'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <PageLayout>
      <div className="op-page">
        <header className="op-header">
          <div className="op-header__left">
            <Button
              size="xs"
              variant="dashed"
              onClick={() => navigate('/owner-process/list')}
              leftIcon={<ArrowLeft size={14} />}
            >
              Volver
            </Button>
            <div className="op-header__icon">
              <History size={22} />
            </div>
            <div>
              <h1 className="op-header__title">
                Kardex Histórico de Propietarios
              </h1>
              <p className="op-header__subtitle">
                Auditoría forense de titularidad en{' '}
                <code>public.propietario_acometida</code> con respaldos
                digitales en <code>documents.documento</code>
              </p>
            </div>
          </div>
        </header>

        <section className="op-card">
          <div className="op-card__body op-stack op-card__body--with-tabs">
            <div className="op-tabs">
              <button
                type="button"
                className={`op-tab ${mode === 'connection' ? 'is-active' : ''}`}
                onClick={() => {
                  setMode('connection');
                  setCurrentOwner(null);
                  setEntries([]);
                }}
              >
                Consultar por Acometida
              </button>
              <button
                type="button"
                className={`op-tab ${mode === 'client' ? 'is-active' : ''}`}
                onClick={() => {
                  setMode('client');
                  setCurrentOwner(null);
                  setEntries([]);
                }}
              >
                Consultar por Cliente (Cédula / RUC)
              </button>
            </div>

            <div className="op-search-row">
              {mode === 'connection' ? (
                <InputCadastralKey
                  label={'Código de Acometida o Clave Catastral'}
                  size="small"
                  leftIcon={<Hash size={14} />}
                  value={query}
                  onChange={(e) => setQuery(e)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleSearch();
                    }
                  }}
                  placeholder={'Ej. 14-293'}
                />
              ) : (
                <Input
                  label={'Cédula o RUC del Cliente'}
                  size="small"
                  leftIcon={<UserCheck size={14} />}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleSearch();
                    }
                  }}
                  placeholder={'Ej. 1102548963'}
                />
              )}
              <Button
                size="sm"
                variant="primary"
                isLoading={isLoading}
                onClick={() => void handleSearch()}
                leftIcon={<Search size={14} />}
              >
                Buscar Kardex
              </Button>
            </div>
          </div>
        </section>

        {currentOwner && (
          <section className="op-card">
            <div className="op-card__header">
              <div className="op-card__header-left">
                <ShieldCheck size={16} />
                <h2 className="op-card__title">
                  Titular Vigente — Acometida {currentOwner.connectionId}
                </h2>
              </div>
              <span className="op-pill op-pill--success">VIGENTE</span>
            </div>
            <div className="op-card__body">
              <div className="op-info-grid">
                <div className="op-info-item">
                  <span className="op-info-item__label">Propietario</span>
                  <span className="op-info-item__value">
                    {currentOwner.currentClientName}
                  </span>
                </div>
                <div className="op-info-item">
                  <span className="op-info-item__label">Identificación</span>
                  <span className="op-info-item__value">
                    {currentOwner.currentClientId}
                  </span>
                </div>
                <div className="op-info-item">
                  <span className="op-info-item__label">Clave catastral</span>
                  <span className="op-info-item__value">
                    {currentOwner.cadastralKey}
                  </span>
                </div>
                <div className="op-info-item">
                  <span className="op-info-item__label">Medidor</span>
                  <span className="op-info-item__value">
                    {currentOwner.meterNumber ?? '—'}
                  </span>
                </div>
                <div className="op-info-item">
                  <span className="op-info-item__label">Sector / Cuenta</span>
                  <span className="op-info-item__value">
                    {currentOwner.sector} / {currentOwner.account}
                  </span>
                </div>
                <div className="op-info-item">
                  <span className="op-info-item__label">Vigencia desde</span>
                  <span className="op-info-item__value">
                    {formatOwnerDate(currentOwner.ownershipStartDate)}
                  </span>
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="op-card">
          <div className="op-card__header">
            <div className="op-card__header-left">
              <History size={16} />
              <h2 className="op-card__title">
                Línea de Tiempo de Propietarios ({total})
              </h2>
            </div>
          </div>
          <div className="op-card__body">
            <OwnerKardexTimeline
              entries={entries}
              emptyMessage="Realice una búsqueda por acometida o cliente para visualizar el Kardex histórico."
            />
          </div>
        </section>
      </div>
    </PageLayout>
  );
};
