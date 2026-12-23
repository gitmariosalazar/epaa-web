import React, { useCallback } from 'react';
import { Home, ShieldAlert } from 'lucide-react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import type { GeoJsonFeature } from '../../../domain/models/GeoJsonFeature';
import type {
  AffectedConnectionGeoJsonFeature,
  HydraulicMapFeature,
  ValveAffectedConnectionsSummary
} from '../../../domain/models/HydraulicGis';
import type { ValveClosureSimulationImpact } from '../../../domain/models/HydraulicSimulation';
import { useAffectedConnectionsExplorerViewModel } from '../../hooks/useAffectedConnectionsExplorerViewModel';
import { AffectedConnectionsKpiStrip } from './ValveAffectedConnections/AffectedConnectionsKpiStrip';
import { AffectedConnectionsTablePanel } from './ValveAffectedConnections/AffectedConnectionsTablePanel';
import { AffectedConnectionsMapPanel } from './ValveAffectedConnections/AffectedConnectionsMapPanel';
import styles from './ValveAffectedConnections/ValveAffectedConnectionsModal.module.css';
import { truncateText } from '@/shared/utils/text/truncate-text';

export interface ValveAffectedConnectionsModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly connections: readonly AffectedConnectionGeoJsonFeature[];
  readonly summary: ValveAffectedConnectionsSummary | null;
  readonly loading: boolean;
  readonly hydraulicMapFeatures?: readonly HydraulicMapFeature[];
  readonly simulationImpact?: ValveClosureSimulationImpact | null;
  readonly dmaCoveragePolygons?: readonly GeoJsonFeature[];
  readonly initialSelectedConnection?: AffectedConnectionGeoJsonFeature | null;
  readonly onSelectConnection?: (
    connection: AffectedConnectionGeoJsonFeature
  ) => void;
}

/**
 * Full-screen Clean Architecture explorer modal combining the affected
 * connections operational table (left) with an interactive GIS map displaying
 * the complete affected polygon(s), closed valves, and live in-modal location
 * focusing (right).
 */
export const ValveAffectedConnectionsModal: React.FC<
  ValveAffectedConnectionsModalProps
> = ({
  isOpen,
  onClose,
  connections,
  summary,
  loading,
  hydraulicMapFeatures = [],
  simulationImpact = null,
  dmaCoveragePolygons = [],
  initialSelectedConnection = null,
  onSelectConnection
}) => {
    const explorer = useAffectedConnectionsExplorerViewModel({
      isOpen,
      connections,
      summary,
      hydraulicMapFeatures,
      simulationImpact,
      initialSelectedConnection
    });

    const handleClose = useCallback(() => {
      explorer.resetExplorer();
      onClose();
    }, [explorer, onClose]);

    const handleOpenInMainMap = useCallback(
      (connection: AffectedConnectionGeoJsonFeature) => {
        onSelectConnection?.(connection);
        explorer.resetExplorer();
        onClose();
      },
      [explorer, onClose, onSelectConnection]
    );

    const valvesLabel = summary?.matchedValveCodes.join(', ') || '';
    const peopleLabel =
      summary && summary.estimatedAffectedPeople > 0
        ? ` · ~${summary.estimatedAffectedPeople} hab. estimados`
        : '';

    return (
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        size="full"
        headerColor="orange"
        icon={<ShieldAlert size={22} color="#ffffff" />}
        title={
          <div className={styles.titleRow}>
            <span>Acometidas Afectadas por Cierre de Válvulas</span>
            {valvesLabel && (
              <span className={styles.titleBadge}>{truncateText(valvesLabel, 35)}</span>
            )}
          </div>
        }
        description={
          summary
            ? `${truncateText(valvesLabel, 50)} — ${summary.totalAffectedConnections} acometidas en ${summary.affectedZoneCodes.length} zona(s)${peopleLabel}`
            : 'Listado de acometidas domiciliarias y polígono completo afectado por el corte simulado.'
        }
        footer={
          <div className={styles.footerBar}>
            <span className={styles.footerMeta}>
              <Home size={14} color="#f97316" />
              <span>
                Mostrando <strong>{explorer.visibleConnections.length}</strong> de{' '}
                <strong>{explorer.filteredConnections.length}</strong> acometidas
                {explorer.selectedConnection
                  ? ` · Ubicada: ${explorer.selectedConnection.properties.cadastralKey}`
                  : ''}
              </span>
            </span>
            <div className={styles.footerActions}>
              {explorer.hasMore && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={explorer.loadMore}
                >
                  Cargar más ({Math.min(100, explorer.remainingCount)})
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClose}
              >
                Cerrar
              </Button>
            </div>
          </div>
        }
      >
        <div className={styles.workspaceRoot}>
          <AffectedConnectionsKpiStrip
            metrics={explorer.metrics}
            isFiltered={explorer.hasActiveFilter}
          />

          <div className={styles.splitGrid}>
            <AffectedConnectionsTablePanel
              visibleConnections={explorer.visibleConnections}
              totalFilteredCount={explorer.filteredConnections.length}
              loading={loading}
              filterCriteria={explorer.filterCriteria}
              availableZoneCodes={explorer.availableZoneCodes}
              hasActiveFilter={explorer.hasActiveFilter}
              hasMore={explorer.hasMore}
              remainingCount={explorer.remainingCount}
              selectedConnection={explorer.selectedConnection}
              onSearchChange={explorer.setSearchTerm}
              onZoneChange={explorer.setZoneCode}
              onToggleOnlyWithMeter={explorer.toggleOnlyWithMeter}
              onResetFilters={explorer.resetFilters}
              onLoadMore={explorer.loadMore}
              onLocateConnection={explorer.locateConnection}
            />

            <AffectedConnectionsMapPanel
              polygonContext={explorer.polygonContext}
              connections={explorer.filteredConnections}
              selectedConnection={explorer.selectedConnection}
              activeZoneCode={explorer.filterCriteria.zoneCode}
              focusAction={explorer.focusAction}
              simulationImpact={simulationImpact}
              dmaCoveragePolygons={dmaCoveragePolygons}
              showClosedValves={explorer.showClosedValves}
              showContextZones={explorer.showContextZones}
              showDmaPolygons={explorer.showDmaPolygons}
              mapType={explorer.mapType}
              loadingPolygons={explorer.loadingFallbackPolygons}
              onSelectConnection={explorer.locateConnection}
              onClearSelectedConnection={explorer.clearSelectedConnection}
              onFitFullPolygon={explorer.fitFullPolygon}
              onToggleShowClosedValves={explorer.toggleShowClosedValves}
              onToggleShowContextZones={explorer.toggleShowContextZones}
              onToggleShowDmaPolygons={explorer.toggleShowDmaPolygons}
              onChangeMapType={explorer.setMapType}
              onOpenInMainMap={
                onSelectConnection ? handleOpenInMainMap : undefined
              }
            />
          </div>
        </div>
      </Modal>
    );
  };
