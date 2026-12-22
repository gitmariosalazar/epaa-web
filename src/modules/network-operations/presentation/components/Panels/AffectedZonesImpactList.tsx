import React from 'react';
import { MapPin, Unlock } from 'lucide-react';
import type { AffectedZoneSummary } from '../../../domain/models/HydraulicSimulation';
import panelStyles from './ScadaPanels.module.css';
import styles from './ValveSimulationPanel.module.css';
import { FaDotCircle } from 'react-icons/fa';

export type AffectedZonesListVariant = 'modal' | 'compact';

export interface AffectedZonesImpactListProps {
  readonly affectedZones: readonly AffectedZoneSummary[];
  readonly selectedZoneId?: number | null;
  readonly variant: AffectedZonesListVariant;
  readonly onFocusZone: (zoneId: number) => void;
  readonly onOpenZoneValves?: (zoneId: number) => void;
}

/**
 * Single Responsibility presentation component rendering the impacted red zones
 * with unmistakable active-focus highlight and direct valve-reopen controls.
 */
export const AffectedZonesImpactList: React.FC<
  AffectedZonesImpactListProps
> = ({
  affectedZones,
  selectedZoneId = null,
  variant,
  onFocusZone,
  onOpenZoneValves
}) => {
    if (affectedZones.length === 0) {
      return null;
    }

    if (variant === 'modal') {
      return (
        <div className={styles.affectedSectionModal}>
          <span className={styles.sectionTitle}>
            Zonas afectadas en tiempo real (clic para enfocar en el mapa)
          </span>
          <div className={styles.affectedZonesListModal}>
            {affectedZones.map((zone) => {
              const isZoneFocused = selectedZoneId === zone.zoneId;
              return (
                <div
                  key={zone.zoneId}
                  className={`${styles.affectedZoneCardModal} ${isZoneFocused ? styles.affectedZoneCardFocused : ''}`}
                >
                  <button
                    type="button"
                    className={styles.affectedZoneCardClickArea}
                    onClick={() => onFocusZone(zone.zoneId)}
                  >
                    <div className={styles.affectedZoneCardMain}>
                      <span className={styles.affectedZoneCardTitle}>
                        {zone.code} · {zone.sector}
                        {isZoneFocused && (
                          <span className={styles.focusedZoneBadge}>
                            <FaDotCircle size={12} color="red" />
                          </span>
                        )}
                      </span>
                      <span className={styles.affectedZoneCardValves}>
                        Válvulas cerradas: {zone.closedValveCodes.join(', ')}
                      </span>
                      <span className={styles.affectedZoneCardMeta}>
                        Total válvulas en zona: {zone.totalValvesInZone}
                      </span>
                    </div>
                    <div className={styles.affectedZoneCardRight}>
                      <span className={panelStyles.valueMonospace}>
                        {zone.areaHectares !== null
                          ? `${zone.areaHectares.toFixed(2)} ha`
                          : 'N/A'}
                      </span>
                      <span
                        className={`${styles.focusActionHint} ${isZoneFocused ? styles.focusActionHintActive : ''}`}
                      >
                        <MapPin size={12} /> {isZoneFocused ? 'Activa' : 'Ubicar'}
                      </span>
                    </div>
                  </button>
                  {onOpenZoneValves && (
                    <button
                      type="button"
                      className={styles.zoneRestoreBtn}
                      onClick={() => onOpenZoneValves(zone.zoneId)}
                      title={`Abrir todas las válvulas de ${zone.code} y restaurar servicio`}
                    >
                      <Unlock size={12} />
                      Abrir
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div className={styles.affectedSection}>
        <span className={styles.sectionTitle}>
          Zonas afectadas (clic para enfocar)
        </span>
        {affectedZones.map((zone) => {
          const isZoneFocused = selectedZoneId === zone.zoneId;
          return (
            <div
              key={zone.zoneId}
              className={`${styles.affectedZoneRow} ${isZoneFocused ? styles.affectedZoneRowFocused : ''}`}
            >
              <button
                type="button"
                className={styles.affectedZoneBtn}
                onClick={() => onFocusZone(zone.zoneId)}
              >
                <span>
                  <strong>{zone.code}</strong> · {zone.sector}
                  {isZoneFocused && (
                    <span className={styles.focusedZoneBadge}>
                      <FaDotCircle size={12} />
                    </span>
                  )}
                </span>
                <span className={panelStyles.valueMonospace}>
                  {zone.areaHectares !== null
                    ? `${zone.areaHectares.toFixed(1)} ha`
                    : ''}
                </span>
              </button>
              {onOpenZoneValves && (
                <button
                  type="button"
                  className={styles.zoneRestoreBtnCompact}
                  onClick={() => onOpenZoneValves(zone.zoneId)}
                  title={`Abrir válvulas de ${zone.code}`}
                >
                  <Unlock size={11} />
                </button>
              )}
            </div>
          );
        })}
      </div>
    );
  };
