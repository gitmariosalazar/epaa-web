import React from 'react';
import { ArrowDownToLine, Layers } from 'lucide-react';
import { CheckBox } from '@/shared/presentation/components/Input/CheckBox';
import {
  SEWER_COLLECTOR_MATERIAL_LABELS,
  SEWER_COLLECTOR_MATERIALS,
  SEWER_SYSTEM_TYPE_LABELS,
  SEWER_SYSTEM_TYPES,
  type SewerCollectorMaterial,
  type SewerSystemType
} from '../../../domain/enums/ReportServiceEnums';
import { SEWER_DIAMETER_OPTIONS } from '../../../domain/policies/ConnectionDiameterCatalogPolicy';

interface SewerInspectionFieldsProps {
  readonly isFeasible: boolean;
  readonly systemType: SewerSystemType;
  readonly pipeDiameter: string;
  readonly collectorDepthMeters: string;
  readonly gravityDischarge: boolean;
  readonly requiresInspectionBox: boolean;
  readonly collectorMainMaterial: SewerCollectorMaterial | '';
  readonly onSystemTypeChange: (value: SewerSystemType) => void;
  readonly onPipeDiameterChange: (value: string) => void;
  readonly onCollectorDepthMetersChange: (value: string) => void;
  readonly onGravityDischargeChange: (value: boolean) => void;
  readonly onRequiresInspectionBoxChange: (value: boolean) => void;
  readonly onCollectorMainMaterialChange: (
    value: SewerCollectorMaterial | ''
  ) => void;
}

export const SewerInspectionFields: React.FC<SewerInspectionFieldsProps> = ({
  isFeasible,
  systemType,
  pipeDiameter,
  collectorDepthMeters,
  gravityDischarge,
  requiresInspectionBox,
  collectorMainMaterial,
  onSystemTypeChange,
  onPipeDiameterChange,
  onCollectorDepthMetersChange,
  onGravityDischargeChange,
  onRequiresInspectionBoxChange,
  onCollectorMainMaterialChange
}) => (
  <>
    <div className="action-modal__section-title">
      <Layers size={13} style={{ display: 'inline', marginRight: 6 }} />
      Detalle Técnico — Alcantarillado
    </div>

    <div className="action-modal__row">
      <div className="action-modal__field">
        <label className="action-modal__label">
          Tipo de Sistema {isFeasible ? '*' : ''}
        </label>
        <select
          className="action-modal__select"
          value={systemType}
          onChange={(e) =>
            onSystemTypeChange(e.target.value as SewerSystemType)
          }
        >
          {SEWER_SYSTEM_TYPES.map((type) => (
            <option key={type} value={type}>
              {SEWER_SYSTEM_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </div>

      <div className="action-modal__field">
        <label className="action-modal__label">
          Diámetro de Tubería {isFeasible ? '*' : ''}
        </label>
        <input
          type="text"
          list="sewer-pipe-diameter-options"
          className="action-modal__input"
          placeholder='Ej: 160 mm (6")'
          value={pipeDiameter}
          onChange={(e) => onPipeDiameterChange(e.target.value)}
        />
        <datalist id="sewer-pipe-diameter-options">
          {SEWER_DIAMETER_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value} />
          ))}
        </datalist>
      </div>
    </div>

    <div className="action-modal__row">
      <div className="action-modal__field">
        <label className="action-modal__label">
          <ArrowDownToLine size={13} /> Profundidad del Colector (m){' '}
          {isFeasible ? '*' : ''}
        </label>
        <input
          type="number"
          min="0.01"
          step="0.01"
          className="action-modal__input"
          placeholder="Ej: 2.10"
          value={collectorDepthMeters}
          onChange={(e) => onCollectorDepthMetersChange(e.target.value)}
        />
      </div>

      <div className="action-modal__field">
        <label className="action-modal__label">
          Material del Colector Matriz
        </label>
        <select
          className="action-modal__select"
          value={collectorMainMaterial}
          onChange={(e) =>
            onCollectorMainMaterialChange(
              e.target.value as SewerCollectorMaterial | ''
            )
          }
        >
          <option value="">— Seleccionar —</option>
          {SEWER_COLLECTOR_MATERIALS.map((mat) => (
            <option key={mat} value={mat}>
              {SEWER_COLLECTOR_MATERIAL_LABELS[mat]}
            </option>
          ))}
        </select>
      </div>
    </div>

    <div className="action-modal__row">
      <div className="action-modal__field">
        <label
          className="action-modal__radio"
          style={{ alignItems: 'center', padding: '0.6rem 0.85rem' }}
        >
          <CheckBox
            name="gravityDischarge"
            value="gravityDischarge"
            checked={gravityDischarge}
            onCheckedChange={onGravityDischargeChange}
            className="action-modal__custom-checkbox"
          />
          <span
            className="action-modal__radio-title"
            style={{ margin: 0, fontSize: '0.82rem' }}
          >
            Descarga por gravedad
          </span>
        </label>
      </div>

      <div className="action-modal__field">
        <label
          className="action-modal__radio"
          style={{ alignItems: 'center', padding: '0.6rem 0.85rem' }}
        >
          <CheckBox
            name="requiresInspectionBox"
            value="requiresInspectionBox"
            checked={requiresInspectionBox}
            onCheckedChange={onRequiresInspectionBoxChange}
            className="action-modal__custom-checkbox"
          />
          <span
            className="action-modal__radio-title"
            style={{ margin: 0, fontSize: '0.82rem' }}
          >
            Requiere caja de revisión
          </span>
        </label>
      </div>
    </div>
  </>
);
