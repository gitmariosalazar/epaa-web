import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Home,
  ShieldAlert,
  SlidersHorizontal,
  Unlock
} from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import type {
  HydraulicMapFeature,
  ValveAffectedConnectionsSummary
} from '../../../domain/models/HydraulicGis';
import type { ValveClosureSimulationImpact } from '../../../domain/models/HydraulicSimulation';
import { HydraulicGisVisualPolicy } from '../../../domain/services/HydraulicGisVisualPolicy';
import {
  ValveSimulationCatalogPolicy,
  type ValveCatalogTab
} from '../../../domain/services/ValveSimulationCatalogPolicy';
import { HydraulicGisPanelShell } from './HydraulicGisPanelShell';
import { HydraulicGisModalWorkspace } from './HydraulicGisModalWorkspace';
import { ValveSimulationCatalog } from './ValveSimulationCatalog';
import { AffectedZonesImpactList } from './AffectedZonesImpactList';
import shellStyles from './HydraulicGisPanelShell.module.css';
import panelStyles from './ScadaPanels.module.css';
import styles from './ValveSimulationPanel.module.css';

export interface ValveSimulationPanelProps {
  readonly features: readonly HydraulicMapFeature[];
  readonly simulationImpact: ValveClosureSimulationImpact;
  readonly affectedConnectionsSummary: ValveAffectedConnectionsSummary | null;
  readonly loadingAffectedConnections: boolean;
  readonly showAffectedConnectionsOnMap: boolean;
  readonly onToggleShowAffectedConnectionsOnMap: () => void;
  readonly onOpenAffectedConnectionsModal: () => void;
  readonly isExpanded: boolean;
  readonly isModalOpen?: boolean;
  readonly onOpenModal?: () => void;
  readonly onCloseModal?: () => void;
  readonly onTogglePanel: () => void;
  readonly selectedZoneId?: number | null;
  readonly selectedValveCode?: string | null;
  readonly onToggleValveClosure: (code: string) => void;
  readonly onOpenZoneValves?: (zoneId: number) => void;
  readonly onOpenAllValves: () => void;
  readonly onFocusFeature: (feature: HydraulicMapFeature) => void;
}

/**
 * Single Responsibility presentation panel dedicated exclusively to interactive
 * valve open/close simulation and red-zone impact inspection.
 */
export const ValveSimulationPanel: React.FC<ValveSimulationPanelProps> = ({
  features,
  simulationImpact,
  affectedConnectionsSummary,
  loadingAffectedConnections,
  showAffectedConnectionsOnMap,
  onToggleShowAffectedConnectionsOnMap,
  onOpenAffectedConnectionsModal,
  isExpanded,
  isModalOpen = false,
  onOpenModal,
  onCloseModal,
  onTogglePanel,
  selectedZoneId = null,
  selectedValveCode = null,
  onToggleValveClosure,
  onOpenZoneValves,
  onOpenAllValves,
  onFocusFeature
}) => {
  const [activeTab, setActiveTab] = useState<ValveCatalogTab>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const valveFeatures = useMemo(
    () => ValveSimulationCatalogPolicy.extractValveFeatures(features),
    [features]
  );

  const filteredValves = useMemo(
    () =>
      ValveSimulationCatalogPolicy.filterValves(
        valveFeatures,
        activeTab,
        searchTerm,
        simulationImpact.closedValveCodes
      ),
    [activeTab, searchTerm, simulationImpact.closedValveCodes, valveFeatures]
  );

  const handleFocusAffectedZone = (zoneId: number) => {
    const zoneFeature = features.find(
      (feature) =>
        HydraulicGisVisualPolicy.isZoningFeature(feature) &&
        feature.properties.zoneId === zoneId
    );
    if (zoneFeature) {
      onFocusFeature(zoneFeature);
    }
  };

  const isModalMode = isModalOpen;

  const modalFooter = isModalMode ? (
    <div className={shellStyles.modalFooterBar}>
      {simulationImpact.isActive && (
        <Button
          type="button"
          size="xs"
          variant="outline"
          color="teal"
          leftIcon={<Unlock size={13} />}
          onClick={onOpenAllValves}
        >
          Abrir todas (Restaurar Red)
        </Button>
      )}
      <Button
        type="button"
        size="xs"
        variant="secondary"
        onClick={onCloseModal ?? onTogglePanel}
      >
        Cerrar
      </Button>
    </div>
  ) : undefined;

  const catalogElement = (
    <ValveSimulationCatalog
      allValves={valveFeatures}
      filteredValves={filteredValves}
      closedValveCodes={simulationImpact.closedValveCodes}
      closedValvesCount={simulationImpact.closedValves.length}
      selectedValveCode={selectedValveCode}
      activeTab={activeTab}
      searchTerm={searchTerm}
      isModalMode={isModalMode}
      onChangeTab={setActiveTab}
      onChangeSearch={setSearchTerm}
      onFocusValve={onFocusFeature}
      onToggleValveClosure={onToggleValveClosure}
    />
  );

  const modalRightImpactContent = simulationImpact.isActive ? (
    <>
      <div className={styles.metricsGridModal}>
        <div className={styles.metricCard}>
          <span className={styles.metricValue}>
            {simulationImpact.closedValves.length}
          </span>
          <span className={styles.metricLabel}>Cerradas</span>
        </div>
        <div className={styles.metricCard}>
          <span className={styles.metricValue}>
            {simulationImpact.affectedZones.length}
          </span>
          <span className={styles.metricLabel}>Zonas</span>
        </div>
        <div className={styles.metricCard}>
          <span className={styles.metricValue}>
            {loadingAffectedConnections
              ? '...'
              : (affectedConnectionsSummary?.totalAffectedConnections ?? 0)}
          </span>
          <span className={styles.metricLabel}>Acometidas</span>
        </div>
        <div className={styles.metricCard}>
          <span className={styles.metricValue}>
            {simulationImpact.totalAffectedAreaHectares}
          </span>
          <span className={styles.metricLabel}>ha</span>
        </div>
      </div>

      {affectedConnectionsSummary &&
        affectedConnectionsSummary.estimatedAffectedPeople > 0 && (
          <div className={panelStyles.statRow}>
            <span>Población estimada afectada</span>
            <span className={panelStyles.valueMonospace}>
              ~{affectedConnectionsSummary.estimatedAffectedPeople} hab.
            </span>
          </div>
        )}

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          style={{ flex: 1 }}
          className={`${styles.modeToggleBtn} ${showAffectedConnectionsOnMap ? styles.modeToggleBtnActive : ''}`}
          onClick={onToggleShowAffectedConnectionsOnMap}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Home size={13} />
            Acometidas en mapa
          </span>
          <span className={styles.modeBadge}>
            {showAffectedConnectionsOnMap ? 'ON' : 'OFF'}
          </span>
        </button>

        <Button
          type="button"
          size="xs"
          variant="outline"
          color="red"
          leftIcon={<Home size={13} />}
          disabled={
            loadingAffectedConnections ||
            !affectedConnectionsSummary ||
            affectedConnectionsSummary.totalAffectedConnections === 0
          }
          onClick={onOpenAffectedConnectionsModal}
        >
          Ver Acometidas (
          {affectedConnectionsSummary?.totalAffectedConnections ?? 0})
        </Button>
      </div>

      <AffectedZonesImpactList
        affectedZones={simulationImpact.affectedZones}
        selectedZoneId={selectedZoneId}
        variant="modal"
        onFocusZone={handleFocusAffectedZone}
        onOpenZoneValves={onOpenZoneValves}
      />
    </>
  ) : (
    <div className={styles.emptyImpactBox}>
      <AlertTriangle size={26} color="#94a3b8" />
      <strong>Sin cortes simulados activos</strong>
      <span>
        Cierra una o más válvulas en la columna izquierda para visualizar aquí
        las zonas afectadas, hectáreas impactadas y acometidas domiciliarias en
        tiempo real.
      </span>
    </div>
  );

  return (
    <HydraulicGisPanelShell
      title="Simulación de Válvulas"
      modalDescription="Simula el cierre o apertura de válvulas y analiza en tiempo real las zonas y acometidas afectadas"
      icon={
        <ShieldAlert
          size={15}
          color={simulationImpact.isActive ? '#ef4444' : undefined}
        />
      }
      modalIcon={<ShieldAlert size={20} color="#ffffff" />}
      modalHeaderColor="orange"
      modalSize="xxl"
      isExpanded={isExpanded}
      onToggle={onTogglePanel}
      isModalOpen={isModalOpen}
      onOpenModal={onOpenModal}
      onCloseModal={onCloseModal}
      openModalLabel="Abrir simulación de válvulas en modal"
      overlayClassName={
        isExpanded ? panelStyles.panelExpanded : panelStyles.panelMinimized
      }
      minimizedSummary={
        simulationImpact.isActive
          ? `${simulationImpact.closedValves.length} cerradas · ${simulationImpact.affectedZones.length} zonas`
          : 'Normal'
      }
      expandLabel="Maximizar simulación de válvulas"
      collapseLabel="Minimizar simulación de válvulas"
      modalFooter={modalFooter}
    >
      {isModalMode ? (
        <HydraulicGisModalWorkspace
          primaryTitle="Catálogo y Control de Válvulas"
          primaryIcon={<SlidersHorizontal size={14} />}
          primaryBadge={`${filteredValves.length} / ${valveFeatures.length}`}
          primaryContent={
            <div className={`${styles.wrapper} ${styles.wrapperModal}`}>
              <span className={styles.hint}>
                Usa los botones Cerrar/Abrir o selecciona una válvula para
                enfocarla en el mapa y controlarla desde su ventana emergente.
              </span>
              {catalogElement}
            </div>
          }
          secondaryTitle="Zonas Afectadas e Impacto"
          secondaryIcon={<ShieldAlert size={14} />}
          secondaryBadge={
            simulationImpact.isActive
              ? `${simulationImpact.affectedZones.length} zona(s)`
              : 'Normal'
          }
          secondaryAlert={simulationImpact.isActive}
          secondaryContent={modalRightImpactContent}
        />
      ) : (
        <div className={styles.wrapper}>
          <span className={styles.hint}>
            Usa los botones Cerrar/Abrir de abajo o selecciona una válvula o
            zona en el mapa para abrir o cerrar desde su etiqueta.
          </span>

          {simulationImpact.isActive && (
            <>
              <div className={styles.metricsGrid}>
                <div className={styles.metricCard}>
                  <span className={styles.metricValue}>
                    {simulationImpact.closedValves.length}
                  </span>
                  <span className={styles.metricLabel}>Cerradas</span>
                </div>
                <div className={styles.metricCard}>
                  <span className={styles.metricValue}>
                    {simulationImpact.affectedZones.length}
                  </span>
                  <span className={styles.metricLabel}>Zonas Rojo</span>
                </div>
                <div className={styles.metricCard}>
                  <span className={styles.metricValue}>
                    {loadingAffectedConnections
                      ? '...'
                      : (affectedConnectionsSummary?.totalAffectedConnections ??
                        0)}
                  </span>
                  <span className={styles.metricLabel}>Acometidas</span>
                </div>
              </div>

              {affectedConnectionsSummary &&
                affectedConnectionsSummary.estimatedAffectedPeople > 0 && (
                  <div className={panelStyles.statRow}>
                    <span>Personas estimadas afectadas</span>
                    <span className={panelStyles.valueMonospace}>
                      ~{affectedConnectionsSummary.estimatedAffectedPeople} hab.
                    </span>
                  </div>
                )}

              <button
                type="button"
                className={`${styles.modeToggleBtn} ${showAffectedConnectionsOnMap ? styles.modeToggleBtnActive : ''}`}
                onClick={onToggleShowAffectedConnectionsOnMap}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <Home size={13} />
                  Acometidas en mapa
                </span>
                <span className={styles.modeBadge}>
                  {showAffectedConnectionsOnMap ? 'ON' : 'OFF'}
                </span>
              </button>

              <Button
                type="button"
                size="xs"
                variant="outline"
                color="red"
                leftIcon={<Home size={13} />}
                disabled={
                  loadingAffectedConnections ||
                  !affectedConnectionsSummary ||
                  affectedConnectionsSummary.totalAffectedConnections === 0
                }
                onClick={onOpenAffectedConnectionsModal}
              >
                Ver Acometidas Afectadas (
                {affectedConnectionsSummary?.totalAffectedConnections ?? 0})
              </Button>

              <AffectedZonesImpactList
                affectedZones={simulationImpact.affectedZones}
                selectedZoneId={selectedZoneId}
                variant="compact"
                onFocusZone={handleFocusAffectedZone}
                onOpenZoneValves={onOpenZoneValves}
              />

              <Button
                type="button"
                size="xs"
                variant="outline"
                color="teal"
                leftIcon={<Unlock size={13} />}
                onClick={onOpenAllValves}
              >
                Abrir todas (Restaurar Red)
              </Button>
            </>
          )}

          <div className={panelStyles.sectionDivider} />

          {catalogElement}
        </div>
      )}
    </HydraulicGisPanelShell>
  );
};
