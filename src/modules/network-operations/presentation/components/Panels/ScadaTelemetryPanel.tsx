import React from 'react';
import { Activity, Home } from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { CollapsibleOverlayPanel } from './CollapsibleOverlayPanel';
import styles from './ScadaPanels.module.css';

export interface ScadaTelemetryPanelProps {
  activeTankName: string | null;
  connectionsCount: number;
  isExpanded: boolean;
  onToggle: () => void;
  onOpenConnectionsModal: () => void;
}

/**
 * Presentation component dedicated exclusively to displaying the
 * SCADA Telemetry (EPAA) summary panel with maximize/minimize controls. (SRP)
 */
export const ScadaTelemetryPanel: React.FC<ScadaTelemetryPanelProps> = ({
  activeTankName,
  connectionsCount,
  isExpanded,
  onToggle,
  onOpenConnectionsModal
}) => {
  const hasActiveTank = Boolean(activeTankName);

  return (
    <CollapsibleOverlayPanel
      title="SCADA Telemetry (EPAA)"
      icon={<Activity size={15} />}
      isExpanded={isExpanded}
      onToggle={onToggle}
      className={isExpanded ? styles.panelExpanded : styles.panelMinimized}
      minimizedSummary={
        hasActiveTank ? `${connectionsCount} acom.` : 'Sin tanque'
      }
      expandLabel="Maximizar panel SCADA Telemetry"
      collapseLabel="Minimizar panel SCADA Telemetry"
    >
      <div className={styles.statRow}>
        <span>Estado General</span>
        <span className={styles.highlightGlow}>Óptimo</span>
      </div>
      <div className={styles.statRow}>
        <span>Conexiones Activas</span>
        <span>Online</span>
      </div>
      <div className={styles.statRow}>
        <span>
          {hasActiveTank ? `Sector: ${activeTankName}` : 'Acometidas del Sector'}
        </span>
        <span className={hasActiveTank ? styles.highlightGlow : styles.mutedNote}>
          {hasActiveTank ? connectionsCount : 'Elige un tanque'}
        </span>
      </div>

      <Button
        className={styles.actionBtn}
        variant="outline"
        size="sm"
        leftIcon={<Home size={15} />}
        onClick={onOpenConnectionsModal}
        disabled={!hasActiveTank || connectionsCount === 0}
        title={
          hasActiveTank
            ? `Ver acometidas abastecidas por ${activeTankName}`
            : 'Selecciona un tanque en el filtro o en el mapa para ver sus acometidas'
        }
      >
        {hasActiveTank
          ? `Ver Acometidas (${connectionsCount})`
          : 'Selecciona un tanque'}
      </Button>
    </CollapsibleOverlayPanel>
  );
};
