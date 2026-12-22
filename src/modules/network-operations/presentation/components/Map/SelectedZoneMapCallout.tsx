import React from 'react';
import { Lock, Unlock, X } from 'lucide-react';
import type { ZoningGeoJsonFeature } from '../../../domain/models/HydraulicGis';
import type { AffectedZoneSummary } from '../../../domain/models/HydraulicSimulation';

export interface SelectedZoneMapCalloutProps {
  readonly zoneFeature: ZoningGeoJsonFeature;
  readonly affectedZoneInfo: AffectedZoneSummary | null;
  readonly onCloseZoneValves?: (zoneId: number) => void;
  readonly onOpenZoneValves?: (zoneId: number) => void;
  readonly onClose?: () => void;
}

/**
 * Single Responsibility map callout rendered at the centroid of the currently
 * focused zoning polygon, clearly showing its selected status and providing a
 * direct toggle button to enable or disable simulated valve closure.
 */
export const SelectedZoneMapCallout: React.FC<SelectedZoneMapCalloutProps> = ({
  zoneFeature,
  affectedZoneInfo,
  onCloseZoneValves,
  onOpenZoneValves,
  onClose
}) => {
  const props = zoneFeature.properties;
  const isCut = affectedZoneInfo !== null;
  const hasValves = props.totalValvesCount > 0;
  const canToggle = isCut
    ? Boolean(onOpenZoneValves)
    : Boolean(onCloseZoneValves && hasValves);

  const handleToggleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (isCut) {
      onOpenZoneValves?.(props.zoneId);
    } else if (hasValves) {
      onCloseZoneValves?.(props.zoneId);
    }
  };

  return (
    <div
      className={`gis-selected-zone-callout ${isCut ? 'is-cut' : 'is-active'}`}
      onClick={(event) => event.stopPropagation()}
    >
      <div className="gis-selected-zone-header">
        <span className="gis-selected-zone-pill">
          <span className="gis-selected-zone-dot" />
          {props.code}
        </span>
        <div className="gis-selected-zone-header-right">
          <span
            className={`gis-selected-zone-status ${isCut ? 'cut' : 'active'}`}
          >
            {isCut ? 'CORTADA' : 'ACTIVA'}
          </span>
          {onClose && (
            <button
              type="button"
              className="gis-selected-zone-close-btn"
              onClick={(event) => {
                event.stopPropagation();
                onClose();
              }}
              aria-label="Cerrar etiqueta de zona"
              title="Cerrar"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      <div className="gis-selected-zone-title">
        <strong>{props.code}</strong> · {props.sector}
      </div>

      <div className="gis-selected-zone-meta">
        {props.areaHectares !== null
          ? `${props.areaHectares.toFixed(2)} ha`
          : 'Línea aux.'}
        {' · '}
        {isCut
          ? `${affectedZoneInfo.closedValveCodes.length}/${props.totalValvesCount} válv. cerradas`
          : `${props.totalValvesCount} válv. en zona`}
      </div>

      {canToggle ? (
        <button
          type="button"
          className={`gis-selected-zone-toggle-btn ${isCut ? 'restore' : 'cut'}`}
          onClick={handleToggleClick}
          title={
            isCut
              ? `Habilitar servicio y abrir válvulas de ${props.code}`
              : `Deshabilitar servicio y cerrar válvulas de ${props.code}`
          }
        >
          {isCut ? (
            <>
              <Unlock size={12} />
              Habilitar (Abrir válvulas)
            </>
          ) : (
            <>
              <Lock size={12} />
              Deshabilitar (Cortar zona)
            </>
          )}
        </button>
      ) : (
        <div className="gis-selected-zone-no-valves">
          Sin válvulas asociadas en esta zona
        </div>
      )}
    </div>
  );
};
