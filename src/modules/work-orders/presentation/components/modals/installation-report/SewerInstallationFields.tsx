import React from 'react';
import { Layers } from 'lucide-react';
import { Input } from '@/shared/presentation/components/Input/Input';
import { Select } from '@/shared/presentation/components/Input/Select';
import { CheckBox } from '@/shared/presentation/components/Input/CheckBox';
import {
  BOX_COVER_MATERIAL_LABELS,
  BOX_COVER_MATERIALS,
  JUNCTION_TYPE_LABELS,
  JUNCTION_TYPES,
  PIPE_MATERIAL_LABELS,
  PIPE_MATERIALS,
  ROAD_SURFACE_TYPE_LABELS,
  ROAD_SURFACE_TYPES,
  SEWER_SYSTEM_TYPE_LABELS,
  SEWER_SYSTEM_TYPES,
  type BoxCoverMaterial,
  type JunctionType,
  type PipeMaterial,
  type RoadSurfaceType,
  type SewerSystemType
} from '@/modules/processes/solicitudes/domain/enums/ReportServiceEnums';
import { SEWER_DIAMETER_OPTIONS } from '@/modules/processes/solicitudes/domain/policies/ConnectionDiameterCatalogPolicy';

interface SewerInstallationFieldsProps {
  readonly sewerSystemType: SewerSystemType;
  readonly sewerPipeDiameter: string;
  readonly pipeMaterial: PipeMaterial;
  readonly connectionLengthMeters: string;
  readonly junctionDepthMeters: string;
  readonly junctionType: JunctionType;
  readonly hasInspectionBox: boolean;
  readonly inspectionBoxDimension: string;
  readonly boxCoverMaterial: BoxCoverMaterial | '';
  readonly intervenedSurfaceType: RoadSurfaceType;
  readonly requiresSurfaceRestoration: boolean;
  readonly junctionLongitude: string;
  readonly junctionLatitude: string;
  readonly onSewerSystemTypeChange: (value: SewerSystemType) => void;
  readonly onSewerPipeDiameterChange: (value: string) => void;
  readonly onPipeMaterialChange: (value: PipeMaterial) => void;
  readonly onConnectionLengthMetersChange: (value: string) => void;
  readonly onJunctionDepthMetersChange: (value: string) => void;
  readonly onJunctionTypeChange: (value: JunctionType) => void;
  readonly onHasInspectionBoxChange: (value: boolean) => void;
  readonly onInspectionBoxDimensionChange: (value: string) => void;
  readonly onBoxCoverMaterialChange: (value: BoxCoverMaterial | '') => void;
  readonly onIntervenedSurfaceTypeChange: (value: RoadSurfaceType) => void;
  readonly onRequiresSurfaceRestorationChange: (value: boolean) => void;
  readonly onJunctionLongitudeChange: (value: string) => void;
  readonly onJunctionLatitudeChange: (value: string) => void;
}

export const SewerInstallationFields: React.FC<
  SewerInstallationFieldsProps
> = ({
  sewerSystemType,
  sewerPipeDiameter,
  pipeMaterial,
  connectionLengthMeters,
  junctionDepthMeters,
  junctionType,
  hasInspectionBox,
  inspectionBoxDimension,
  boxCoverMaterial,
  intervenedSurfaceType,
  requiresSurfaceRestoration,
  junctionLongitude,
  junctionLatitude,
  onSewerSystemTypeChange,
  onSewerPipeDiameterChange,
  onPipeMaterialChange,
  onConnectionLengthMetersChange,
  onJunctionDepthMetersChange,
  onJunctionTypeChange,
  onHasInspectionBoxChange,
  onInspectionBoxDimensionChange,
  onBoxCoverMaterialChange,
  onIntervenedSurfaceTypeChange,
  onRequiresSurfaceRestorationChange,
  onJunctionLongitudeChange,
  onJunctionLatitudeChange
}) => (
  <section style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        fontWeight: '600',
        paddingBottom: '0.5rem',
        color: 'var(--text-color)',
        borderBottom: '1px solid var(--border-color)'
      }}
    >
      <Layers style={{ width: '20px', height: '20px', color: '#0ea5e9' }} />
      <h3 style={{ margin: 0 }}>
        Datos Técnicos de Instalación — Alcantarillado
      </h3>
    </div>

    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '1.25rem'
      }}
    >
      <Select
        label="Tipo de Sistema"
        value={sewerSystemType}
        onChange={(e) =>
          onSewerSystemTypeChange(e.target.value as SewerSystemType)
        }
        required
      >
        {SEWER_SYSTEM_TYPES.map((type) => (
          <option key={type} value={type}>
            {SEWER_SYSTEM_TYPE_LABELS[type]}
          </option>
        ))}
      </Select>

      <Select
        label="Diámetro de Tubería"
        value={sewerPipeDiameter}
        onChange={(e) => onSewerPipeDiameterChange(e.target.value)}
        required
      >
        <option value="" disabled>
          Seleccionar diámetro...
        </option>
        {SEWER_DIAMETER_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </Select>

      <Select
        label="Material de Tubería"
        value={pipeMaterial}
        onChange={(e) => onPipeMaterialChange(e.target.value as PipeMaterial)}
        required
      >
        {PIPE_MATERIALS.map((mat) => (
          <option key={mat} value={mat}>
            {PIPE_MATERIAL_LABELS[mat]}
          </option>
        ))}
      </Select>

      <Input
        label="Longitud de Acometida (m)"
        type="number"
        min="0.01"
        step="0.01"
        value={connectionLengthMeters}
        onChange={(e) => onConnectionLengthMetersChange(e.target.value)}
        placeholder="Ej. 12.50"
        required
      />

      <Input
        label="Profundidad del Empalme (m)"
        type="number"
        min="0.01"
        step="0.01"
        value={junctionDepthMeters}
        onChange={(e) => onJunctionDepthMetersChange(e.target.value)}
        placeholder="Ej. 1.80"
      />

      <Select
        label="Tipo de Empalme"
        value={junctionType}
        onChange={(e) => onJunctionTypeChange(e.target.value as JunctionType)}
      >
        {JUNCTION_TYPES.map((jt) => (
          <option key={jt} value={jt}>
            {JUNCTION_TYPE_LABELS[jt]}
          </option>
        ))}
      </Select>

      <Select
        label="Calzada Intervenida"
        value={intervenedSurfaceType}
        onChange={(e) =>
          onIntervenedSurfaceTypeChange(e.target.value as RoadSurfaceType)
        }
        required
      >
        {ROAD_SURFACE_TYPES.map((surface) => (
          <option key={surface} value={surface}>
            {ROAD_SURFACE_TYPE_LABELS[surface]}
          </option>
        ))}
      </Select>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: '0.75rem',
          padding: '0.5rem 0'
        }}
      >
        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            cursor: 'pointer',
            fontSize: '0.875rem',
            fontWeight: 500
          }}
        >
          <CheckBox
            name="hasInspectionBox"
            value="hasInspectionBox"
            checked={hasInspectionBox}
            onCheckedChange={onHasInspectionBoxChange}
          />
          <span>Tiene caja de revisión</span>
        </label>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            cursor: 'pointer',
            fontSize: '0.875rem',
            fontWeight: 500
          }}
        >
          <CheckBox
            name="requiresSurfaceRestoration"
            value="requiresSurfaceRestoration"
            checked={requiresSurfaceRestoration}
            onCheckedChange={onRequiresSurfaceRestorationChange}
          />
          <span>Requiere reposición de calzada</span>
        </label>
      </div>

      {hasInspectionBox && (
        <>
          <Input
            label="Dimensión Caja de Revisión"
            type="text"
            value={inspectionBoxDimension}
            onChange={(e) => onInspectionBoxDimensionChange(e.target.value)}
            placeholder="Ej. 0.60x0.60m"
          />

          <Select
            label="Material de Tapa de Caja"
            value={boxCoverMaterial}
            onChange={(e) =>
              onBoxCoverMaterialChange(
                e.target.value as BoxCoverMaterial | ''
              )
            }
          >
            <option value="">— Seleccionar —</option>
            {BOX_COVER_MATERIALS.map((mat) => (
              <option key={mat} value={mat}>
                {BOX_COVER_MATERIAL_LABELS[mat]}
              </option>
            ))}
          </Select>
        </>
      )}

      <Input
        label="Longitud Punto Empalme (opcional)"
        type="number"
        step="any"
        value={junctionLongitude}
        onChange={(e) => onJunctionLongitudeChange(e.target.value)}
        placeholder="Ej. -78.1175"
      />

      <Input
        label="Latitud Punto Empalme (opcional)"
        type="number"
        step="any"
        value={junctionLatitude}
        onChange={(e) => onJunctionLatitudeChange(e.target.value)}
        placeholder="Ej. 0.3519"
      />
    </div>
  </section>
);
