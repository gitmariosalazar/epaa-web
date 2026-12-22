import React from 'react';
import {
  Crosshair,
  ExternalLink,
  Home,
  Maximize2,
  X
} from 'lucide-react';
import type { AffectedConnectionGeoJsonFeature } from '../../../../domain/models/HydraulicGis';
import styles from './ValveAffectedConnectionsModal.module.css';

export interface SelectedAffectedConnectionCalloutProps {
  readonly connection: AffectedConnectionGeoJsonFeature;
  readonly onFocusConnection: (
    connection: AffectedConnectionGeoJsonFeature
  ) => void;
  readonly onFitFullPolygon: () => void;
  readonly onOpenInMainMap?: (
    connection: AffectedConnectionGeoJsonFeature
  ) => void;
  readonly onClose: () => void;
}

/**
 * Single Responsibility floating inspector card displayed inside the modal map
 * whenever an affected connection is located, surfacing all cadastral, hydraulic,
 * and spatial metadata without obstructing or clipping outside the viewport.
 */
export const SelectedAffectedConnectionCallout: React.FC<
  SelectedAffectedConnectionCalloutProps
> = ({
  connection,
  onFocusConnection,
  onFitFullPolygon,
  onOpenInMainMap,
  onClose
}) => {
  const p = connection.properties;

  return (
    <div
      className={styles.inspectorCard}
      role="region"
      aria-label={`Detalle de acometida ${p.cadastralKey}`}
    >
      <div className={styles.inspectorHeader}>
        <div className={styles.inspectorTitleBlock}>
          <span className={styles.inspectorEyebrow}>
            <Home size={11} />
            Acometida Ubicada en Polígono
          </span>
          <span className={styles.inspectorKey}>{p.cadastralKey}</span>
        </div>
        <button
          type="button"
          className={styles.inspectorCloseBtn}
          onClick={onClose}
          aria-label="Cerrar tarjeta de acometida"
          title="Cerrar detalle"
        >
          <X size={13} />
        </button>
      </div>

      <div className={styles.inspectorGrid}>
        <div className={styles.inspectorField}>
          <span className={styles.inspectorFieldLabel}>Medidor</span>
          <span className={`${styles.inspectorFieldValue} ${styles.inspectorFieldMono}`}>
            {p.meterNumber || 'Sin medidor'}
          </span>
        </div>

        <div className={styles.inspectorField}>
          <span className={styles.inspectorFieldLabel}>Zona / Válvulas</span>
          <span className={`${styles.inspectorFieldValue} ${styles.inspectorFieldDanger}`}>
            {p.zoneCode} · {p.closedValveCodes.join(', ')}
          </span>
        </div>

        <div className={styles.inspectorField}>
          <span className={styles.inspectorFieldLabel}>Sector / Tanque</span>
          <span
            className={styles.inspectorFieldValue}
            title={`${p.sector}${p.suppliedByTank ? ` · ${p.suppliedByTank}` : ''}`}
          >
            {p.sector}
            {p.suppliedByTank ? ` · ${p.suppliedByTank}` : ''}
          </span>
        </div>

        <div className={styles.inspectorField}>
          <span className={styles.inspectorFieldLabel}>Coordenadas</span>
          <span className={`${styles.inspectorFieldValue} ${styles.inspectorFieldMono}`}>
            {p.latitude.toFixed(6)}, {p.longitude.toFixed(6)}
          </span>
        </div>

        {p.address && (
          <div className={`${styles.inspectorField} ${styles.inspectorFieldFull}`}>
            <span className={styles.inspectorFieldLabel}>Dirección</span>
            <span className={styles.inspectorFieldValue} title={p.address}>
              {p.address}
              {p.reference ? ` (${p.reference})` : ''}
            </span>
          </div>
        )}
      </div>

      <div className={styles.inspectorActions}>
        <button
          type="button"
          className={`${styles.inspectorActionBtn} ${styles.inspectorActionBtnPrimary}`}
          onClick={() => onFocusConnection(connection)}
          title="Acercar nuevamente a esta acometida"
        >
          <Crosshair size={12} />
          Centrar
        </button>

        <button
          type="button"
          className={styles.inspectorActionBtn}
          onClick={onFitFullPolygon}
          title="Encuadrar el polígono completo afectado"
        >
          <Maximize2 size={12} />
          Ver polígono completo
        </button>

        {onOpenInMainMap && (
          <button
            type="button"
            className={styles.inspectorActionBtn}
            onClick={() => onOpenInMainMap(connection)}
            title="Cerrar modal y abrir ficha completa en el mapa principal"
          >
            <ExternalLink size={12} />
            Ver en mapa principal
          </button>
        )}
      </div>
    </div>
  );
};
