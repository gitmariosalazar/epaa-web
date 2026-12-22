import React from 'react';
import { Lock, MapPin, Unlock } from 'lucide-react';
import type { ValveGeoJsonFeature } from '../../../domain/models/HydraulicGis';
import {
  ValveSimulationCatalogPolicy,
  type ValveCatalogTab
} from '../../../domain/services/ValveSimulationCatalogPolicy';
import styles from './ValveSimulationPanel.module.css';
import { FaDotCircle } from 'react-icons/fa';

export interface ValveSimulationCatalogProps {
  readonly allValves: readonly ValveGeoJsonFeature[];
  readonly filteredValves: readonly ValveGeoJsonFeature[];
  readonly closedValveCodes: ReadonlySet<string>;
  readonly closedValvesCount: number;
  readonly selectedValveCode?: string | null;
  readonly activeTab: ValveCatalogTab;
  readonly searchTerm: string;
  readonly isModalMode: boolean;
  readonly onChangeTab: (tab: ValveCatalogTab) => void;
  readonly onChangeSearch: (value: string) => void;
  readonly onFocusValve: (feature: ValveGeoJsonFeature) => void;
  readonly onToggleValveClosure: (code: string) => void;
}

/**
 * Single Responsibility presentation component for filtering, inspecting,
 * focusing, and opening/closing hydraulic valves with clear active-focus cues.
 */
export const ValveSimulationCatalog: React.FC<ValveSimulationCatalogProps> = ({
  allValves,
  filteredValves,
  closedValveCodes,
  closedValvesCount,
  selectedValveCode = null,
  activeTab,
  searchTerm,
  isModalMode,
  onChangeTab,
  onChangeSearch,
  onFocusValve,
  onToggleValveClosure
}) => {
  const focusedValve = selectedValveCode
    ? allValves.find((feature) =>
      ValveSimulationCatalogPolicy.isValveFocused(
        feature.properties.code,
        selectedValveCode
      )
    ) ?? null
    : null;

  const isFocusedValveClosed = focusedValve
    ? ValveSimulationCatalogPolicy.isValveClosed(
      focusedValve.properties.code,
      closedValveCodes
    )
    : false;

  return (
    <>
      {focusedValve && (
        <div
          className={`${styles.focusedSummaryCard} ${isFocusedValveClosed ? styles.focusedSummaryCardClosed : ''}`}
        >
          <div className={styles.focusedSummaryTop}>
            <span className={styles.focusedSummaryLabel}>
              <span className={styles.focusedPulseDot} />
              VÁLVULA {focusedValve.properties.code}
            </span>
            <span
              className={`${styles.statusPill} ${isFocusedValveClosed ? styles.statusPillClosed : styles.statusPillOpen}`}
            >
              {isFocusedValveClosed ? 'CERRADA' : 'ABIERTA'}
            </span>
          </div>
          <div className={styles.focusedSummaryBody}>
            <div className={styles.focusedSummaryInfo}>
              <span className={styles.focusedSummaryCode}>
                {focusedValve.properties.code}
                {focusedValve.properties.diameter
                  ? ` · ${focusedValve.properties.diameter}`
                  : ''}
              </span>
              <span className={styles.valveMeta}>
                {focusedValve.properties.zoneCode ?? 'Sin zona'} ·{' '}
                {focusedValve.properties.sector ?? 'Sin sector'}
              </span>
            </div>
            <button
              type="button"
              className={`${styles.actionToggleBtn} ${isFocusedValveClosed ? styles.actionToggleBtnOpen : styles.actionToggleBtnClose}`}
              onClick={() =>
                onToggleValveClosure(focusedValve.properties.code)
              }
              title={
                isFocusedValveClosed
                  ? `Abrir válvula ${focusedValve.properties.code}`
                  : `Cerrar válvula ${focusedValve.properties.code}`
              }
            >
              {isFocusedValveClosed ? (
                <>
                  <Unlock size={12} />
                  Abrir
                </>
              ) : (
                <>
                  <Lock size={12} />
                  Cerrar
                </>
              )}
            </button>
          </div>
        </div>
      )}

      <div className={styles.filterTabs} role="tablist">
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'all' ? styles.tabBtnActive : ''}`}
          onClick={() => onChangeTab('all')}
        >
          Todas ({allValves.length})
        </button>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'regulating' ? styles.tabBtnActive : ''}`}
          onClick={() => onChangeTab('regulating')}
        >
          Regulad.
        </button>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'control' ? styles.tabBtnActive : ''}`}
          onClick={() => onChangeTab('control')}
        >
          Control
        </button>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'closed' ? styles.tabBtnActive : ''}`}
          onClick={() => onChangeTab('closed')}
        >
          Cerradas ({closedValvesCount})
        </button>
      </div>

      <input
        type="text"
        className={styles.searchInput}
        placeholder="Filtrar por código, sector o zona..."
        value={searchTerm}
        onChange={(e) => onChangeSearch(e.target.value)}
      />

      <div
        className={`${styles.valveList} ${isModalMode ? styles.valveListModal : ''}`}
      >
        {filteredValves.length === 0 ? (
          <div className={styles.emptyText}>
            No hay válvulas para el filtro actual.
          </div>
        ) : (
          filteredValves.map((feature) => {
            const props = feature.properties;
            const isClosed = ValveSimulationCatalogPolicy.isValveClosed(
              props.code,
              closedValveCodes
            );
            const isFocused = ValveSimulationCatalogPolicy.isValveFocused(
              props.code,
              selectedValveCode
            );

            return (
              <div
                key={props.code}
                className={`${styles.valveRow} ${isClosed ? styles.valveRowClosed : ''} ${isFocused ? styles.valveRowFocused : ''}`}
              >
                <button
                  type="button"
                  className={styles.valveInfoBtn}
                  onClick={() => onFocusValve(feature)}
                  title={`Ubicar ${props.code} en el mapa`}
                >
                  <span className={styles.valveCodeRow}>
                    {isFocused && (
                      <MapPin
                        size={12}
                        className={styles.focusedPinIcon}
                        aria-hidden="true"
                      />
                    )}
                    <span className={styles.valveCode}>
                      {props.code}
                      {props.diameter ? ` · ${props.diameter}` : ''}
                    </span>
                    {isFocused && (
                      <span className={styles.focusedZoneBadge}>
                        <FaDotCircle size={12} />
                      </span>
                    )}
                  </span>
                  <span className={styles.valveMeta}>
                    {props.zoneCode ?? 'Sin zona'} ·{' '}
                    {props.sector ?? 'Sin sector'}
                  </span>
                </button>

                <button
                  type="button"
                  className={`${styles.actionToggleBtn} ${isClosed ? styles.actionToggleBtnOpen : styles.actionToggleBtnClose}`}
                  onClick={() => onToggleValveClosure(props.code)}
                  title={
                    isClosed
                      ? `Abrir válvula ${props.code} (restaurar flujo)`
                      : `Cerrar válvula ${props.code} (simular corte)`
                  }
                >
                  {isClosed ? (
                    <>
                      <Unlock size={11} />
                      Abrir
                    </>
                  ) : (
                    <>
                      <Lock size={11} />
                      Cerrar
                    </>
                  )}
                </button>
              </div>
            );
          })
        )}
      </div>
    </>
  );
};
