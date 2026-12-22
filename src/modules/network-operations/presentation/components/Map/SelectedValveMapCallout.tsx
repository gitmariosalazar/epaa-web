import React from 'react';
import { Lock, Unlock, X } from 'lucide-react';
import type { ValveGeoJsonFeature } from '../../../domain/models/HydraulicGis';

export interface SelectedValveMapCalloutProps {
  readonly valveFeature: ValveGeoJsonFeature;
  readonly isClosed: boolean;
  readonly onToggleValveClosure?: (code: string) => void;
  readonly onClose?: () => void;
}

/**
 * Single Responsibility map callout rendered on the currently focused valve,
 * displaying its simulated state and an explicit toggle button to open or
 * close it directly from the info window.
 */
export const SelectedValveMapCallout: React.FC<
  SelectedValveMapCalloutProps
> = ({ valveFeature, isClosed, onToggleValveClosure, onClose }) => {
  const props = valveFeature.properties;
  const typeLabel =
    props.valveType === 'regulating'
      ? `Reguladora ${props.diameter ?? ''}`.trim()
      : 'Válvula de Control';

  const handleToggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onToggleValveClosure?.(props.code);
  };

  const handleClose = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onClose?.();
  };

  return (
    <div
      className={`gis-selected-zone-callout ${isClosed ? 'is-cut' : 'is-active'}`}
      onClick={(event) => event.stopPropagation()}
    >
      <div className="gis-selected-zone-header">
        <span className="gis-selected-zone-pill">
          <span className="gis-selected-zone-dot" />
          VÁLVULA ({props.code})
        </span>
        <div className="gis-selected-zone-header-right">
          <span
            className={`gis-selected-zone-status ${isClosed ? 'cut' : 'active'}`}
          >
            {isClosed ? 'CERRADA' : 'ABIERTA'}
          </span>
          {onClose && (
            <button
              type="button"
              className="gis-selected-zone-close-btn"
              onClick={handleClose}
              aria-label="Cerrar etiqueta de válvula"
              title="Cerrar"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      <div className="gis-selected-zone-title">
        <strong>{props.code}</strong> · {typeLabel}
      </div>

      <div className="gis-selected-zone-meta">
        {props.zoneCode ? `${props.zoneCode} · ` : ''}
        {props.sector ?? 'Sin sector'}
      </div>

      {onToggleValveClosure && (
        <button
          type="button"
          className={`gis-selected-zone-toggle-btn ${isClosed ? 'restore' : 'cut'}`}
          onClick={handleToggle}
          title={
            isClosed
              ? `Habilitar y abrir válvula ${props.code}`
              : `Deshabilitar y cerrar válvula ${props.code}`
          }
        >
          {isClosed ? (
            <>
              <Unlock size={12} />
              Habilitar (Abrir válvula)
            </>
          ) : (
            <>
              <Lock size={12} />
              Deshabilitar (Cerrar válvula)
            </>
          )}
        </button>
      )}
    </div>
  );
};
