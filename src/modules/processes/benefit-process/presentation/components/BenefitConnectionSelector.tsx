import React from 'react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Hash,
  MapPin,
  Search,
} from 'lucide-react';
import type {
  BenefitConnectionOptionDto,
  BenefitConnectionStatusResponseDto,
} from '../../domain/dto/benefit-process.dto';
import { formatBenefitOnlyDate } from '../config/benefitProcessConfig';
import '../styles/BenefitProcess.css';
import '../styles/BenefitConnectionSelector.css';

interface BenefitConnectionSelectorProps {
  title?: string;
  icon?: React.ReactNode;
  footer?: React.ReactNode;
  query: string;
  onQueryChange: (value: string) => void;
  onSearch: () => void;
  isSearching: boolean;
  matchedConnections: BenefitConnectionOptionDto[];
  connectionStatus: BenefitConnectionStatusResponseDto | null;
  isLoadingSelectedStatus: boolean;
  onSelectConnection: (connectionId: string) => void;
}

/**
 * BenefitConnectionSelector (SRP + ISP)
 * Componente presentacional para buscar acometidas por cédula/RUC, clave catastral o código,
 * seleccionar una coincidencia y visualizar el estado actual de beneficios de la acometida.
 */
export const BenefitConnectionSelector: React.FC<
  BenefitConnectionSelectorProps
> = ({
  title,
  icon,
  footer,
  query,
  onQueryChange,
  onSearch,
  isSearching,
  matchedConnections,
  connectionStatus,
  isLoadingSelectedStatus,
  onSelectConnection,
}) => {
    const searchBar = (
      <div className="bp-filters">
        <div className="bp-conn-selector__search-field">
          <Input
            label="Cédula/RUC del Cliente, Código de Acometida o Clave Catastral *"
            size="small"
            leftIcon={<Hash size={14} />}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onSearch();
              }
            }}
            placeholder="Ej. 1001590650 o 14-293"
          />
        </div>
        <Button
          type="button"
          size="xs"
          variant="dashed"
          isLoading={isSearching}
          disabled={isSearching}
          onClick={onSearch}
          leftIcon={<Search size={14} />}
        >
          {isSearching ? 'Buscando...' : 'Consultar'}
        </Button>
      </div>
    );

    const hasResultsBody =
      matchedConnections.length > 0 ||
      Boolean(connectionStatus) ||
      Boolean(footer);

    const resultsContent = (
      <>
        {matchedConnections.length > 0 && (
          <div className="bp-stack">
            <div className="bp-conn-selector__hint">
              <Droplets size={15} />
              <span>
                Acometidas encontradas ({matchedConnections.length}) — Seleccione
                la acometida a beneficiar:
              </span>
            </div>

            <div className="bp-conn-selector__grid">
              {matchedConnections.map((conn) => {
                const isSelected =
                  connectionStatus?.connectionId === conn.connectionId;
                return (
                  <button
                    key={conn.connectionId}
                    type="button"
                    disabled={isLoadingSelectedStatus}
                    className={`bp-conn-selector__card ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => onSelectConnection(conn.connectionId)}
                  >
                    <div className="bp-conn-selector__card-head">
                      <span className="bp-conn-selector__card-title">
                        {isSelected && (
                          <CheckCircle2
                            size={16}
                            className="bp-conn-selector__selected-icon"
                          />
                        )}
                        Acometida {conn.connectionId}
                      </span>
                      {conn.status && (
                        <span className="bp-pill bp-pill--neutral">
                          {conn.status}
                        </span>
                      )}
                    </div>

                    <div className="bp-conn-selector__card-meta">
                      <span>
                        <strong>Catastral:</strong> {conn.cadastralKey}
                      </span>
                      <span>
                        <strong>Medidor:</strong>{' '}
                        {conn.meterNumber ?? 'Sin medidor'}
                      </span>
                      <span>
                        <strong>Sector / Cta:</strong> {conn.sector ?? '—'} /{' '}
                        {conn.account ?? '—'}
                      </span>
                      <span>
                        <strong>Tarifa:</strong> {conn.rateName ?? '—'}
                      </span>
                    </div>

                    {conn.address && (
                      <div className="bp-conn-selector__card-address">
                        <MapPin
                          size={13}
                          className="bp-conn-selector__card-address-icon"
                        />
                        <span>{conn.address}</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {connectionStatus && (
          <>
            <div className="bp-info-grid">
              <div className="bp-info-item">
                <span className="bp-info-item__label">Acometida</span>
                <span className="bp-info-item__value">
                  {connectionStatus.connectionId} (Clave:{' '}
                  {connectionStatus.cadastralKey})
                </span>
              </div>
              <div className="bp-info-item">
                <span className="bp-info-item__label">Titular</span>
                <span className="bp-info-item__value">
                  {connectionStatus.clientName} ({connectionStatus.clientId})
                </span>
              </div>
              <div className="bp-info-item">
                <span className="bp-info-item__label">Estado Servicio</span>
                <span className="bp-info-item__value">
                  {connectionStatus.currentStateName}
                </span>
              </div>
              <div className="bp-info-item">
                <span className="bp-info-item__label">Beneficio Actual</span>
                <span className="bp-info-item__value">
                  {connectionStatus.activeBenefit
                    ? connectionStatus.activeBenefit.benefitTypeName
                    : 'Ninguno activo'}
                </span>
              </div>
            </div>

            {connectionStatus.activeBenefit && (
              <div className="bp-alert bp-alert--warning">
                <div className="bp-alert__content">
                  <AlertTriangle size={18} />
                  <span>
                    Esta acometida ya posee un beneficio activo:{' '}
                    <strong>
                      {connectionStatus.activeBenefit.benefitTypeName}
                    </strong>{' '}
                    (desde{' '}
                    {formatBenefitOnlyDate(
                      connectionStatus.activeBenefit.startDate,
                    )}
                    ). Al aplicar el nuevo subsidio, el anterior se revocará
                    automáticamente por exclusión mutua.
                  </span>
                </div>
              </div>
            )}

            {connectionStatus.clientActiveBenefitOtherConnection && (
              <div className="bp-alert bp-alert--warning">
                <div className="bp-alert__content">
                  <AlertTriangle size={18} />
                  <span>
                    <strong>
                      Principio de Residencia Habitual (LOPAM Art. 73):
                    </strong>{' '}
                    El titular ya goza de un subsidio activo en otra acometida (
                    <strong>
                      {
                        connectionStatus.clientActiveBenefitOtherConnection
                          .connectionId
                      }
                    </strong>
                    ). Al activar éste, el anterior se revocará por mudanza.
                  </span>
                </div>
              </div>
            )}
          </>
        )}

        {footer}
      </>
    );

    if (title) {
      return (
        <>
          <div className="bp-card__header">
            <div className="bp-card__header-left">
              {icon ?? <Search size={16} />}
              <h2 className="bp-card__title">{title}</h2>
            </div>
            {searchBar}
          </div>

          {hasResultsBody && (
            <div className="bp-card__body bp-stack">{resultsContent}</div>
          )}
        </>
      );
    }

    return (
      <div className="bp-stack">
        {searchBar}
        {resultsContent}
      </div>
    );
  };
