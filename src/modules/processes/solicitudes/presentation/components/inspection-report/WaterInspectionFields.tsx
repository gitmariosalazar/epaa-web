import React from 'react';
import { Droplets, Gauge, Lock } from 'lucide-react';
import {
  WATER_MAIN_MATERIAL_LABELS,
  WATER_MAIN_MATERIALS,
  type WaterMainMaterial
} from '../../../domain/enums/ReportServiceEnums';

interface WaterInspectionFieldsProps {
  readonly isFeasible: boolean;
  readonly connectionDiameter: string;
  readonly isDiameterFromSolicitud: boolean;
  readonly loadingSolicitudDiameter: boolean;
  readonly waterMainMaterial: WaterMainMaterial | '';
  readonly estimatedPressurePsi: string;
  readonly onConnectionDiameterChange: (value: string) => void;
  readonly onWaterMainMaterialChange: (value: WaterMainMaterial | '') => void;
  readonly onEstimatedPressurePsiChange: (value: string) => void;
}

export const WaterInspectionFields: React.FC<WaterInspectionFieldsProps> = ({
  isFeasible,
  connectionDiameter,
  isDiameterFromSolicitud,
  loadingSolicitudDiameter,
  waterMainMaterial,
  estimatedPressurePsi,
  onConnectionDiameterChange,
  onWaterMainMaterialChange,
  onEstimatedPressurePsiChange
}) => (
  <>
    <div className="action-modal__section-title">
      <Droplets size={13} style={{ display: 'inline', marginRight: 6 }} />
      Detalle Técnico — Agua Potable
    </div>

    <div className="action-modal__row">
      <div className="action-modal__field">
        <label className="action-modal__label submit-inspection-report-modal__label-row">
          <span className="submit-inspection-report-modal__label-text">
            {isDiameterFromSolicitud && <Lock size={12} />}
            Diámetro de Conexión {isFeasible ? '*' : ''}
          </span>
          {isDiameterFromSolicitud && (
            <span className="submit-inspection-report-modal__source-badge">
              De la solicitud
            </span>
          )}
        </label>
        <input
          type="text"
          className={`action-modal__input${isDiameterFromSolicitud ? ' submit-inspection-report-modal__input--readonly' : ''}`}
          placeholder={
            loadingSolicitudDiameter ? 'Cargando de la solicitud...' : 'Ej: 1/2"'
          }
          value={connectionDiameter}
          readOnly={isDiameterFromSolicitud || loadingSolicitudDiameter}
          aria-readonly={isDiameterFromSolicitud || loadingSolicitudDiameter}
          title={
            isDiameterFromSolicitud
              ? 'Tomado automáticamente de la solicitud'
              : undefined
          }
          onChange={(e) => onConnectionDiameterChange(e.target.value)}
        />
      </div>

      <div className="action-modal__field">
        <label className="action-modal__label">Material de Red Matriz</label>
        <select
          className="action-modal__select"
          value={waterMainMaterial}
          onChange={(e) =>
            onWaterMainMaterialChange(e.target.value as WaterMainMaterial | '')
          }
        >
          <option value="">— Seleccionar —</option>
          {WATER_MAIN_MATERIALS.map((mat) => (
            <option key={mat} value={mat}>
              {WATER_MAIN_MATERIAL_LABELS[mat]}
            </option>
          ))}
        </select>
      </div>
    </div>

    <div className="action-modal__row">
      <div className="action-modal__field">
        <label className="action-modal__label">
          <Gauge size={13} /> Presión Estimada (PSI)
        </label>
        <input
          type="number"
          min="0"
          step="0.1"
          className="action-modal__input"
          placeholder="Ej: 42.5"
          value={estimatedPressurePsi}
          onChange={(e) => onEstimatedPressurePsiChange(e.target.value)}
        />
      </div>
    </div>
  </>
);
