import React from 'react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { CheckCircle2, Droplets, Hash, MapPin, Search } from 'lucide-react';
import type {
  CurrentOwnerResponseDto,
  OwnerConnectionOptionDto
} from '../../domain/dto/owner-process.dto';
import '../styles/OwnerProcess.css';
import '../styles/OwnerConnectionSelector.css';

interface OwnerConnectionSelectorProps {
  title?: string;
  icon?: React.ReactNode;
  footer?: React.ReactNode;
  query: string;
  onQueryChange: (value: string) => void;
  onSearch: () => void;
  isSearching: boolean;
  matchedConnections: OwnerConnectionOptionDto[];
  currentOwner: CurrentOwnerResponseDto | null;
  isLoadingSelectedOwner: boolean;
  onSelectConnection: (connectionId: string) => void;
}

/**
 * OwnerConnectionSelector (SRP + ISP)
 * Componente presentacional para buscar acometidas por cédula/RUC, clave catastral o código,
 * seleccionar una coincidencia y visualizar los datos del titular vigente en catastro.
 */
export const OwnerConnectionSelector: React.FC<
  OwnerConnectionSelectorProps
> = ({
  title,
  icon,
  footer,
  query,
  onQueryChange,
  onSearch,
  isSearching,
  matchedConnections,
  currentOwner,
  isLoadingSelectedOwner,
  onSelectConnection
}) => {
  const searchBar = (
    <div className="op-search-row">
      <div className="op-conn-selector__search-field">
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
    matchedConnections.length > 0 || Boolean(currentOwner) || Boolean(footer);

  const resultsContent = (
    <>
      {matchedConnections.length > 0 && (
        <div className="op-stack">
          <div className="op-conn-selector__hint">
            <Droplets size={15} />
            <span>
              Acometidas encontradas ({matchedConnections.length}) — Seleccione
              la acometida a transferir:
            </span>
          </div>

          <div className="op-conn-grid">
            {matchedConnections.map((conn) => {
              const isSelected =
                currentOwner?.connectionId === conn.connectionId;
              return (
                <button
                  key={conn.connectionId}
                  type="button"
                  disabled={isLoadingSelectedOwner}
                  className={`op-conn-card ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => onSelectConnection(conn.connectionId)}
                >
                  <div className="op-conn-card__head">
                    <span className="op-conn-card__title">
                      {isSelected && (
                        <CheckCircle2
                          size={16}
                          className="op-conn-card__selected-icon"
                        />
                      )}
                      Acometida {conn.connectionId}
                    </span>
                    {conn.status && (
                      <span className="op-pill op-pill--neutral">
                        {conn.status}
                      </span>
                    )}
                  </div>

                  <div className="op-conn-card__meta">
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
                    <div className="op-conn-card__address">
                      <MapPin
                        size={13}
                        className="op-conn-card__address-icon"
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

      {currentOwner && (
        <div className="op-owner-box">
          <span className="op-owner-box__tag">
            Titular vigente verificado en catastro
          </span>
          <span className="op-owner-box__name">
            {currentOwner.currentClientName}
          </span>
          <div className="op-info-grid op-conn-selector__owner-grid">
            <div className="op-info-item">
              <span className="op-info-item__label">Acometida</span>
              <span className="op-info-item__value">
                {currentOwner.connectionId}
              </span>
            </div>
            <div className="op-info-item">
              <span className="op-info-item__label">Cédula/RUC Actual</span>
              <span className="op-info-item__value">
                {currentOwner.currentClientId}
              </span>
            </div>
            <div className="op-info-item">
              <span className="op-info-item__label">Clave Catastral</span>
              <span className="op-info-item__value">
                {currentOwner.cadastralKey}
              </span>
            </div>
            <div className="op-info-item">
              <span className="op-info-item__label">Medidor</span>
              <span className="op-info-item__value">
                {currentOwner.meterNumber ?? 'Sin medidor'}
              </span>
            </div>
            <div className="op-info-item">
              <span className="op-info-item__label">Sector / Cuenta</span>
              <span className="op-info-item__value">
                {currentOwner.sector} / {currentOwner.account}
              </span>
            </div>
          </div>
        </div>
      )}

      {footer}
    </>
  );

  if (title) {
    return (
      <>
        <div className="op-card__header">
          <div className="op-card__header-left">
            {icon ?? <Search size={16} />}
            <h2 className="op-card__title">{title}</h2>
          </div>
          {searchBar}
        </div>

        {hasResultsBody && (
          <div className="op-card__body op-stack">{resultsContent}</div>
        )}
      </>
    );
  }

  return (
    <div className="op-stack">
      {searchBar}
      {resultsContent}
    </div>
  );
};
