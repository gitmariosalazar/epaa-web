import React from 'react';
import { Droplets, Lock } from 'lucide-react';
import { Input } from '@/shared/presentation/components/Input/Input';
import { Select } from '@/shared/presentation/components/Input/Select';
import {
  METER_LOCATION_LABELS,
  METER_LOCATIONS,
  type MeterLocation
} from '@/modules/processes/solicitudes/domain/enums/ReportServiceEnums';
import { WATER_DIAMETER_OPTIONS } from '@/modules/processes/solicitudes/domain/policies/ConnectionDiameterCatalogPolicy';

interface WaterInstallationFieldsProps {
  readonly meterNumber: string;
  readonly meterBrand: string;
  readonly meterModel: string;
  readonly initialReading: string;
  readonly securitySeal: string;
  readonly connectionDiameter: string;
  readonly isDiameterFromSolicitud: boolean;
  readonly loadingSolicitudData: boolean;
  readonly networkPressurePsi: string;
  readonly meterLocation: MeterLocation;
  readonly onMeterNumberChange: (value: string) => void;
  readonly onMeterBrandChange: (value: string) => void;
  readonly onMeterModelChange: (value: string) => void;
  readonly onInitialReadingChange: (value: string) => void;
  readonly onSecuritySealChange: (value: string) => void;
  readonly onConnectionDiameterChange: (value: string) => void;
  readonly onNetworkPressurePsiChange: (value: string) => void;
  readonly onMeterLocationChange: (value: MeterLocation) => void;
}

export const WaterInstallationFields: React.FC<
  WaterInstallationFieldsProps
> = ({
  meterNumber,
  meterBrand,
  meterModel,
  initialReading,
  securitySeal,
  connectionDiameter,
  isDiameterFromSolicitud,
  loadingSolicitudData,
  networkPressurePsi,
  meterLocation,
  onMeterNumberChange,
  onMeterBrandChange,
  onMeterModelChange,
  onInitialReadingChange,
  onSecuritySealChange,
  onConnectionDiameterChange,
  onNetworkPressurePsiChange,
  onMeterLocationChange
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
      <Droplets style={{ width: '20px', height: '20px', color: '#10b981' }} />
      <h3 style={{ margin: 0 }}>Datos del Medidor — Agua Potable</h3>
    </div>

    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '1.25rem'
      }}
    >
      <Input
        label="Número de Medidor"
        type="text"
        value={meterNumber}
        onChange={(e) => onMeterNumberChange(e.target.value)}
        placeholder="Ej. MED-2026-0891"
        required
      />

      <Input
        label="Lectura Inicial (m³)"
        type="number"
        min="0"
        step="0.01"
        value={initialReading}
        onChange={(e) => onInitialReadingChange(e.target.value)}
        placeholder="0.00"
        required
      />

      <Input
        label="Marca del Medidor"
        type="text"
        value={meterBrand}
        onChange={(e) => onMeterBrandChange(e.target.value)}
        placeholder="Ej. ELSTER"
      />

      <Input
        label="Modelo del Medidor"
        type="text"
        value={meterModel}
        onChange={(e) => onMeterModelChange(e.target.value)}
        placeholder="Ej. V100"
      />

      <Input
        label="Sello de Seguridad"
        type="text"
        value={securitySeal}
        onChange={(e) => onSecuritySealChange(e.target.value)}
        placeholder="Código o serie del sello"
        required
      />

      {isDiameterFromSolicitud ? (
        <Input
          label="Diámetro de Conexión (De la solicitud)"
          type="text"
          leftIcon={<Lock size={14} />}
          value={connectionDiameter}
          readOnly
          aria-readonly="true"
          info="Tomado automáticamente del detalle de la solicitud para mantener consistencia."
          title="Tomado automáticamente de la solicitud (no editable)"
          required
        />
      ) : loadingSolicitudData ? (
        <Input
          label="Diámetro de Conexión"
          type="text"
          value=""
          placeholder="Cargando de la solicitud..."
          readOnly
          aria-readonly="true"
        />
      ) : (
        <Select
          label="Diámetro de Conexión"
          value={connectionDiameter}
          onChange={(e) => onConnectionDiameterChange(e.target.value)}
          required
        >
          <option value="" disabled>
            Seleccionar diámetro...
          </option>
          {WATER_DIAMETER_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>
      )}

      <Input
        label="Presión de Red (PSI)"
        type="number"
        min="0"
        step="0.1"
        value={networkPressurePsi}
        onChange={(e) => onNetworkPressurePsiChange(e.target.value)}
        placeholder="Ej. 42.5"
      />

      <Select
        label="Ubicación del Medidor"
        value={meterLocation}
        onChange={(e) => onMeterLocationChange(e.target.value as MeterLocation)}
      >
        {METER_LOCATIONS.map((loc) => (
          <option key={loc} value={loc}>
            {METER_LOCATION_LABELS[loc]}
          </option>
        ))}
      </Select>
    </div>
  </section>
);
