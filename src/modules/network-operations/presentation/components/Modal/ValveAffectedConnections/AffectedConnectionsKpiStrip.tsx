import React from 'react';
import { Home, Layers, Lock, Users } from 'lucide-react';
import type { AffectedConnectionsMetrics } from '../../../../domain/models/AffectedConnectionsExplorer';
import styles from './ValveAffectedConnectionsModal.module.css';

export interface AffectedConnectionsKpiStripProps {
  readonly metrics: AffectedConnectionsMetrics;
  readonly isFiltered: boolean;
}

function formatInt(value: number): string {
  return Math.round(value).toLocaleString('es-EC');
}

/**
 * Single Responsibility operational KPI header strip for the Affected
 * Connections modal.
 */
export const AffectedConnectionsKpiStrip: React.FC<
  AffectedConnectionsKpiStripProps
> = ({ metrics, isFiltered }) => {
  return (
    <div className={styles.kpiStrip}>
      <div className={`${styles.kpiCard} ${styles.kpiCardOrange}`}>
        <div className={styles.kpiContent}>
          <span className={styles.kpiLabel}>
            {isFiltered ? 'Acometidas Filtradas' : 'Acometidas Afectadas'}
          </span>
          <span className={`${styles.kpiValue} ${styles.kpiValueOrange}`}>
            {formatInt(metrics.filteredCount)}
            {isFiltered && (
              <span
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  marginLeft: '4px'
                }}
              >
                / {formatInt(metrics.totalCount)}
              </span>
            )}
          </span>
          <span className={styles.kpiSubtext}>
            {formatInt(metrics.withMeterCount)} con medidor registrado
          </span>
        </div>
        <div className={`${styles.kpiIcon} ${styles.kpiIconOrange}`}>
          <Home size={17} />
        </div>
      </div>

      <div className={`${styles.kpiCard} ${styles.kpiCardDanger}`}>
        <div className={styles.kpiContent}>
          <span className={styles.kpiLabel}>Polígonos / Zonas</span>
          <span className={`${styles.kpiValue} ${styles.kpiValueDanger}`}>
            {formatInt(metrics.affectedZonesCount)}
          </span>
          <span className={styles.kpiSubtext}>
            {metrics.affectedAreaHectares > 0
              ? `Área total: ${metrics.affectedAreaHectares.toFixed(2)} ha`
              : 'Cobertura en corte simulado'}
          </span>
        </div>
        <div className={`${styles.kpiIcon} ${styles.kpiIconDanger}`}>
          <Layers size={17} />
        </div>
      </div>

      <div className={`${styles.kpiCard} ${styles.kpiCardAmber}`}>
        <div className={styles.kpiContent}>
          <span className={styles.kpiLabel}>Válvulas Cerradas</span>
          <span className={`${styles.kpiValue} ${styles.kpiValueAmber}`}>
            {formatInt(metrics.closedValvesCount)}
          </span>
          <span className={styles.kpiSubtext}>
            Origen del corte hidráulico
          </span>
        </div>
        <div className={`${styles.kpiIcon} ${styles.kpiIconAmber}`}>
          <Lock size={17} />
        </div>
      </div>

      <div className={`${styles.kpiCard} ${styles.kpiCardSky}`}>
        <div className={styles.kpiContent}>
          <span className={styles.kpiLabel}>Habitantes Estimados</span>
          <span className={`${styles.kpiValue} ${styles.kpiValueSky}`}>
            ~{formatInt(metrics.estimatedPeopleCount)}
          </span>
          <span className={styles.kpiSubtext}>
            Población dentro del polígono
          </span>
        </div>
        <div className={`${styles.kpiIcon} ${styles.kpiIconSky}`}>
          <Users size={17} />
        </div>
      </div>
    </div>
  );
};
