import React, { useEffect, useRef } from 'react';
import {
  Crosshair,
  Filter,
  Gauge,
  Home,
  ListFilter,
  MapPin,
  RotateCcw,
  Search
} from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { Select } from '@/shared/presentation/components/Input/Select';
import type { AffectedConnectionGeoJsonFeature } from '../../../../domain/models/HydraulicGis';
import type { AffectedConnectionsFilterCriteria } from '../../../../domain/models/AffectedConnectionsExplorer';
import { AffectedConnectionsExplorerPolicy } from '../../../../domain/services/AffectedConnectionsExplorerPolicy';
import styles from './ValveAffectedConnectionsModal.module.css';

export interface AffectedConnectionsTablePanelProps {
  readonly visibleConnections: readonly AffectedConnectionGeoJsonFeature[];
  readonly totalFilteredCount: number;
  readonly loading: boolean;
  readonly filterCriteria: AffectedConnectionsFilterCriteria;
  readonly availableZoneCodes: readonly string[];
  readonly hasActiveFilter: boolean;
  readonly hasMore: boolean;
  readonly remainingCount: number;
  readonly selectedConnection: AffectedConnectionGeoJsonFeature | null;
  readonly onSearchChange: (value: string) => void;
  readonly onZoneChange: (zoneCode: string | null) => void;
  readonly onToggleOnlyWithMeter: () => void;
  readonly onResetFilters: () => void;
  readonly onLoadMore: () => void;
  readonly onLocateConnection: (
    connection: AffectedConnectionGeoJsonFeature
  ) => void;
}

/**
 * Single Responsibility left panel displaying filters and the interactive list
 * of affected connections. Selecting a row or clicking "Ubicar" focuses the
 * connection directly inside the sibling map panel without closing the modal.
 */
export const AffectedConnectionsTablePanel: React.FC<
  AffectedConnectionsTablePanelProps
> = ({
  visibleConnections,
  totalFilteredCount,
  loading,
  filterCriteria,
  availableZoneCodes,
  hasActiveFilter,
  hasMore,
  remainingCount,
  selectedConnection,
  onSearchChange,
  onZoneChange,
  onToggleOnlyWithMeter,
  onResetFilters,
  onLoadMore,
  onLocateConnection
}) => {
  const rowRefs = useRef<Map<string, HTMLTableRowElement>>(new Map());
  const selectedKey = selectedConnection
    ? AffectedConnectionsExplorerPolicy.getConnectionKey(selectedConnection)
    : null;

  useEffect(() => {
    if (!selectedKey) return;
    const rowEl = rowRefs.current.get(selectedKey);
    if (rowEl) {
      rowEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedKey]);

  return (
    <section className={styles.panelColumn} aria-label="Listado de acometidas afectadas">
      <header className={styles.panelHeader}>
        <span className={styles.panelHeaderTitle}>
          <ListFilter size={14} />
          Listado de Acometidas
        </span>
        <div className={styles.panelHeaderRight}>
          <span className={styles.countPill}>
            {visibleConnections.length} / {totalFilteredCount}
          </span>
          {hasActiveFilter && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              leftIcon={<RotateCcw size={12} />}
              onClick={onResetFilters}
            >
              Limpiar
            </Button>
          )}
        </div>
      </header>

      <div className={styles.filtersBar}>
        <Input
          placeholder="Buscar por clave catastral, medidor, dirección, zona o válvula..."
          value={filterCriteria.searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          leftIcon={<Search size={15} />}
          size="small"
          width="100%"
        />

        <div className={styles.filtersRow}>
          {availableZoneCodes.length > 1 && (
            <Select
              size="small"
              width={205}
              leftIcon={<Filter size={13} />}
              value={filterCriteria.zoneCode ?? ''}
              onChange={(e) => onZoneChange(e.target.value || null)}
              aria-label="Filtrar por zona afectada"
            >
              <option value="">
                Todas las zonas ({availableZoneCodes.length})
              </option>
              {availableZoneCodes.map((zone) => (
                <option key={zone} value={zone}>
                  Zona {zone}
                </option>
              ))}
            </Select>
          )}

          <button
            type="button"
            className={`${styles.filterChip} ${filterCriteria.onlyWithMeter ? styles.filterChipActive : ''}`.trim()}
            onClick={onToggleOnlyWithMeter}
            title="Mostrar únicamente acometidas que tienen número de medidor registrado"
          >
            <Gauge size={13} />
            Solo con medidor
          </button>
        </div>
      </div>

      <div className={styles.tableViewport}>
        {loading ? (
          <div className={styles.statePlaceholder}>
            <span>Consultando acometidas afectadas en PostGIS...</span>
          </div>
        ) : visibleConnections.length === 0 ? (
          <div className={styles.statePlaceholder}>
            <span>
              {hasActiveFilter
                ? 'No se encontraron acometidas con los filtros aplicados.'
                : 'No se registran acometidas geolocalizadas activas dentro de las zonas afectadas.'}
            </span>
          </div>
        ) : (
          <>
            <table className={styles.table}>
              <thead>
                <tr className={styles.tableHeadRow}>
                  <th>#</th>
                  <th>Clave Catastral</th>
                  <th>Medidor / Dirección</th>
                  <th>Zona / Válvula</th>
                  <th style={{ textAlign: 'right' }}>Mapa</th>
                </tr>
              </thead>
              <tbody>
                {visibleConnections.map((conn, index) => {
                  const p = conn.properties;
                  const rowKey =
                    AffectedConnectionsExplorerPolicy.getConnectionKey(conn);
                  const isSelected = selectedKey === rowKey;

                  return (
                    <tr
                      key={`${rowKey}_${index}`}
                      ref={(el) => {
                        if (el) {
                          rowRefs.current.set(rowKey, el);
                        } else {
                          rowRefs.current.delete(rowKey);
                        }
                      }}
                      className={`${styles.tableRow} ${isSelected ? styles.tableRowSelected : ''}`.trim()}
                      onClick={() => onLocateConnection(conn)}
                      aria-selected={isSelected}
                    >
                      <td className={styles.indexCell}>{index + 1}</td>
                      <td>
                        <div className={styles.cadastralCell}>
                          <span className={styles.cadastralLine}>
                            {isSelected ? (
                              <span className={styles.cadastralActiveDot} />
                            ) : (
                              <Home size={13} color="#f97316" />
                            )}
                            {p.cadastralKey}
                          </span>
                          {p.peopleCount !== null && p.peopleCount > 0 && (
                            <span className={styles.sectorSubText}>
                              ~{p.peopleCount} hab.
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div
                          className={
                            p.meterNumber
                              ? styles.meterText
                              : styles.meterMuted
                          }
                        >
                          {p.meterNumber ? `Med: ${p.meterNumber}` : 'Sin medidor'}
                        </div>
                        {p.address && (
                          <div
                            className={styles.addressText}
                            title={p.address}
                          >
                            {p.address}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className={styles.zoneValveTag}>
                          {p.zoneCode} · {p.closedValveCodes.join(', ')}
                        </div>
                        <div
                          className={styles.sectorSubText}
                          title={`${p.sector}${p.suppliedByTank ? ` · ${p.suppliedByTank}` : ''}`}
                        >
                          {p.sector}
                          {p.suppliedByTank ? ` · ${p.suppliedByTank}` : ''}
                        </div>
                      </td>
                      <td className={styles.actionCell}>
                        <Button
                          type="button"
                          variant={isSelected ? 'primary' : 'outline'}
                          color={isSelected ? 'amber' : 'sky'}
                          size="xs"
                          leftIcon={
                            isSelected ? (
                              <Crosshair size={12} />
                            ) : (
                              <MapPin size={12} />
                            )
                          }
                          onClick={(event) => {
                            event.stopPropagation();
                            onLocateConnection(conn);
                          }}
                          title="Ubicar y enfocar esta acometida en el mapa del modal"
                        >
                          {isSelected ? 'Ubicada' : 'Ubicar'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {hasMore && (
              <div className={styles.loadMoreRow}>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={onLoadMore}
                >
                  Cargar más ({Math.min(100, remainingCount)} de {remainingCount}{' '}
                  restantes)
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};
