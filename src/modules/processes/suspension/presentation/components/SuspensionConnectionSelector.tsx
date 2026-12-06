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
  SuspensionConnectionOptionDto,
  SuspensionConnectionStatusResponseDto,
} from '../../domain/dto/suspension-process.dto';
import '../styles/SuspensionProcess.css';
import '../styles/SuspensionConnectionSelector.css';

interface SuspensionConnectionSelectorProps {
  title?: string;
  icon?: React.ReactNode;
  footer?: React.ReactNode;
  query: string;
  onQueryChange: (value: string) => void;
  onSearch: () => void;
  isSearching: boolean;
  matchedConnections: SuspensionConnectionOptionDto[];
  selectedConnectionStatus: SuspensionConnectionStatusResponseDto | null;
  isLoadingSelectedStatus: boolean;
  onSelectConnection: (connectionId: string) => void;
}

/**
 * SuspensionConnectionSelector (SRP + ISP)
 * Componente presentacional para buscar acometidas por cédula/RUC, clave catastral o código,
 * seleccionar una de la lista de coincidencias y visualizar su estado actual de suspensión.
 */
export const SuspensionConnectionSelector: React.FC<
  SuspensionConnectionSelectorProps
> = ({
  title,
  icon,
  footer,
  query,
  onQueryChange,
  onSearch,
  isSearching,
  matchedConnections,
  selectedConnectionStatus,
  isLoadingSelectedStatus,
  onSelectConnection,
}) => {
    const searchBar = (
      <div className="sp-search-row">
        <div className="sp-conn-selector__search-field">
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
      Boolean(selectedConnectionStatus) ||
      Boolean(footer);

    const resultsContent = (
      <>
        {matchedConnections.length > 0 && (
          <div className="sp-stack">
            <div className="sp-conn-selector__hint">
              <Droplets size={15} />
              <span>
                Acometidas encontradas ({matchedConnections.length}) — Seleccione
                la acometida a suspender:
              </span>
            </div>

            <div className="sp-conn-grid">
              {matchedConnections.map((conn) => {
                const isSelected =
                  selectedConnectionStatus?.connectionId === conn.connectionId;
                return (
                  <button
                    key={conn.connectionId}
                    type="button"
                    disabled={isLoadingSelectedStatus}
                    className={`sp-conn-card ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => onSelectConnection(conn.connectionId)}
                  >
                    <div className="sp-conn-card__head">
                      <span className="sp-conn-card__title">
                        {isSelected && (
                          <CheckCircle2
                            size={16}
                            className="sp-conn-card__selected-icon"
                          />
                        )}
                        Acometida {conn.connectionId}
                      </span>
                      {conn.status && (
                        <span className="sp-pill sp-pill--neutral">
                          {conn.status}
                        </span>
                      )}
                    </div>

                    <div className="sp-conn-card__meta">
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
                      <div className="sp-conn-card__address">
                        <MapPin
                          size={13}
                          className="sp-conn-card__address-icon"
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

        {selectedConnectionStatus && (
          <div className="sp-resubmit-card">
            <div className="sp-doc-row__title">
              <span>Acometida {selectedConnectionStatus.connectionId}</span>
              <span className="sp-pill sp-pill--neutral">
                Estado actual: {selectedConnectionStatus.currentStateName} (ID{' '}
                {selectedConnectionStatus.currentStateId})
              </span>
            </div>
            <div className="sp-info-grid">
              <div className="sp-info-item">
                <span className="sp-info-item__label">Titular</span>
                <span className="sp-info-item__value">
                  {selectedConnectionStatus.clientName} (
                  {selectedConnectionStatus.clientId})
                </span>
              </div>
              <div className="sp-info-item">
                <span className="sp-info-item__label">Medidor</span>
                <span className="sp-info-item__value">
                  {selectedConnectionStatus.meterNumber ?? 'Sin medidor'}
                </span>
              </div>
              <div className="sp-info-item">
                <span className="sp-info-item__label">Sector / Cuenta</span>
                <span className="sp-info-item__value">
                  {selectedConnectionStatus.sector} /{' '}
                  {selectedConnectionStatus.account}
                </span>
              </div>
              <div className="sp-info-item">
                <span className="sp-info-item__label">Dirección</span>
                <span className="sp-info-item__value">
                  {selectedConnectionStatus.address ?? '—'}
                </span>
              </div>
            </div>
          </div>
        )}

        {selectedConnectionStatus?.activeRequestNumber && (
          <div className="sp-alert sp-alert--danger">
            <div className="sp-alert__content">
              <AlertTriangle size={16} />
              <span>
                Ya existe una solicitud de suspensión activa (
                <strong>{selectedConnectionStatus.activeRequestNumber}</strong>)
                sobre esta acometida.
              </span>
            </div>
          </div>
        )}

        {selectedConnectionStatus &&
          !selectedConnectionStatus.canSuspendTemporarily &&
          !selectedConnectionStatus.canSuspendDefinitively && (
            <div className="sp-alert sp-alert--warning">
              <div className="sp-alert__content">
                <AlertTriangle size={16} />
                <span>
                  La acometida ya se encuentra en estado de suspensión definitiva (
                  {selectedConnectionStatus.currentStateName}).
                </span>
              </div>
            </div>
          )}

        {footer}
      </>
    );

    if (title) {
      return (
        <>
          <div className="sp-card__header">
            <div className="sp-card__header-left">
              {icon ?? <Search size={16} />}
              <h2 className="sp-card__title">{title}</h2>
            </div>
            {searchBar}
          </div>

          {hasResultsBody && (
            <div className="sp-card__body sp-stack">{resultsContent}</div>
          )}
        </>
      );
    }

    return (
      <div className="sp-stack">
        {searchBar}
        {resultsContent}
      </div>
    );
  };
