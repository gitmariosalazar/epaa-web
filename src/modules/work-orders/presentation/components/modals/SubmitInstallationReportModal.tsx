import React from 'react';
import {
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  Hash,
  Zap,
  CheckSquare,
  Lock
} from 'lucide-react';
import { WoModalShell } from './WoModalShell';
import type { SubmitInstallationReportCommand } from '../../../domain/schemas/dto/commands/submit-installation-report.command';
import {
  useSubmitInstallationReportViewModel,
  type InstallationResult,
  type SubmitInstallationReportViewModelDependencies
} from '../../hooks/useSubmitInstallationReportViewModel';

import { Input } from '@/shared/presentation/components/Input/Input';
import { Select } from '@/shared/presentation/components/Input/Select';
import { TextArea } from '@/shared/presentation/components/TextArea/TextArea';
import { Button } from '@/shared/presentation/components/Button/Button';
import { GeoLocationDisplay } from '@/shared/presentation/components/GeoLocation';

interface SubmitInstallationReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  workOrderId: string;
  orderCode: string;
  /** Optional origin solicitud UUID used to auto-load `diametro_solicitado` */
  solicitudId?: string | null;
  /** Optional pre-loaded diameter from solicitud to skip extra lookup */
  initialConnectionDiameter?: string | null;
  onSubmit: (cmd: SubmitInstallationReportCommand) => Promise<void>;
  isLoading?: boolean;
  dependencies?: SubmitInstallationReportViewModelDependencies;
}

interface ResultOptionProps {
  value: InstallationResult;
  selected: InstallationResult;
  onChange: (v: InstallationResult) => void;
  icon: React.ReactNode;
  label: string;
  description: string;
  color: string;
}

const ResultOption: React.FC<ResultOptionProps> = ({
  value,
  selected,
  onChange,
  icon,
  label,
  description,
  color
}) => {
  const isSelected = value === selected;
  return (
    <button
      type="button"
      onClick={() => onChange(value)}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: '1rem',
        padding: '1rem',
        borderRadius: '0.75rem',
        border: '2px solid',
        borderColor: isSelected ? color : 'var(--border-color)',
        backgroundColor: isSelected
          ? 'var(--surface-color)'
          : 'var(--surface-hover)',
        textAlign: 'left',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        transform: isSelected ? 'scale(1.02)' : 'none',
        boxShadow: isSelected ? `0 0 0 1px ${color}` : 'none',
        opacity: isSelected ? 1 : 0.7
      }}
    >
      <div
        style={{
          flexShrink: 0,
          color: isSelected ? color : 'var(--text-muted)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        {icon}
      </div>
      <div>
        <h4
          style={{
            margin: '0 0 0.2rem 0',
            fontWeight: '700',
            fontSize: '1rem',
            color: isSelected ? color : 'var(--text-secondary)'
          }}
        >
          {label}
        </h4>
        <p
          style={{
            margin: 0,
            fontSize: '0.82rem',
            color: 'var(--text-muted)',
            lineHeight: '1.3'
          }}
        >
          {description}
        </p>
      </div>
    </button>
  );
};

export const SubmitInstallationReportModal: React.FC<
  SubmitInstallationReportModalProps
> = ({
  isOpen,
  onClose,
  workOrderId,
  orderCode,
  solicitudId,
  initialConnectionDiameter,
  onSubmit,
  isLoading = false,
  dependencies
}) => {
  const { state, setters, handlers } = useSubmitInstallationReportViewModel({
    isOpen,
    workOrderId,
    solicitudId,
    initialConnectionDiameter,
    onSubmit,
    onClose,
    dependencies
  });

  return (
    <WoModalShell
      isOpen={isOpen}
      onClose={handlers.handleClose}
      title="Informe de Instalación"
      subtitle={`Orden de Trabajo: ${orderCode}`}
      maxWidth="800px"
    >
      <form
        onSubmit={handlers.handleSubmit}
        style={{ backgroundColor: 'var(--surface-color)', padding: 0, margin: 0 }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '2rem',
            minHeight: '650px'
          }}
        >
          {/* Resultado de la instalación */}
          <section
            style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
          >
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
              <Zap
                style={{ width: '20px', height: '20px', color: '#6366f1' }}
              />
              <h3 style={{ margin: 0 }}>Resultado de la Instalación</h3>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '1rem'
              }}
            >
              <ResultOption
                value="EXITOSO"
                selected={state.result}
                onChange={setters.setResult}
                icon={
                  <CheckCircle2 style={{ width: '24px', height: '24px' }} />
                }
                label="Exitosa"
                description="La instalación se realizó correctamente y el medidor está operativo."
                color="#10b981"
              />
              <ResultOption
                value="FALLIDA"
                selected={state.result}
                onChange={setters.setResult}
                icon={<XCircle style={{ width: '24px', height: '24px' }} />}
                label="Fallida"
                description="No fue posible completar la instalación. Requiere revisión técnica adicional."
                color="#f43f5e"
              />
            </div>
          </section>

          {/* Datos del Medidor (Solo si fue exitoso) */}
          {state.result === 'EXITOSO' && (
            <section
              style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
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
                <Hash
                  style={{ width: '20px', height: '20px', color: '#10b981' }}
                />
                <h3 style={{ margin: 0 }}>Datos del Medidor y Conexión</h3>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '1.5rem'
                }}
              >
                <Input
                  label="Número de Medidor"
                  type="text"
                  value={state.meterNumber}
                  onChange={(e) => setters.setMeterNumber(e.target.value)}
                  placeholder="Ej. MED-2023-0891"
                  required
                />

                <Input
                  label="Lectura Inicial (m³)"
                  type="number"
                  min="0"
                  step="0.01"
                  value={state.initialReading}
                  onChange={(e) => setters.setInitialReading(e.target.value)}
                  placeholder="0.00"
                  required
                />

                <Input
                  label="Sello de Seguridad"
                  type="text"
                  value={state.securitySeal}
                  onChange={(e) => setters.setSecuritySeal(e.target.value)}
                  placeholder="Código o serie del sello"
                  required
                />

                {state.isDiameterFromSolicitud ? (
                  <Input
                    label="Diámetro de Conexión (De la solicitud)"
                    type="text"
                    leftIcon={<Lock size={14} />}
                    value={state.connectionDiameter}
                    readOnly
                    aria-readonly="true"
                    info="Tomado automáticamente del detalle de la solicitud para mantener consistencia."
                    title="Tomado automáticamente de la solicitud (no editable)"
                    required
                  />
                ) : state.loadingSolicitudDiameter ? (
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
                    value={state.connectionDiameter}
                    onChange={(e) =>
                      setters.setConnectionDiameter(e.target.value)
                    }
                    required
                  >
                    <option value="" disabled>
                      Seleccionar diámetro...
                    </option>
                    <option value="1/2">1/2&quot;</option>
                    <option value="3/4">3/4&quot;</option>
                    <option value="1">1&quot;</option>
                    <option value="1.5">1 1/2&quot;</option>
                    <option value="2">2&quot;</option>
                  </Select>
                )}
              </div>
            </section>
          )}

          {/* Condiciones y Observaciones */}
          <section
            style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
          >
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
              <CheckSquare
                style={{ width: '20px', height: '20px', color: '#3b82f6' }}
              />
              <h3 style={{ margin: 0 }}>Condiciones y Observaciones</h3>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '1.5rem'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem'
                }}
              >
                <label
                  style={{
                    fontSize: '0.875rem',
                    fontWeight: '600',
                    color: 'var(--text-color)'
                  }}
                >
                  Ubicación GPS de la Instalación
                </label>
                <div
                  style={{
                    backgroundColor: 'var(--surface-hover)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '0.75rem',
                    padding: '1rem'
                  }}
                >
                  <GeoLocationDisplay
                    address={state.geo.address}
                    isLocating={state.geo.isLocating}
                    isGeocoding={state.geo.isGeocoding}
                    error={state.geo.error}
                    onGetLocation={state.geo.getLocation}
                    onClear={state.geo.clear}
                    hideAddressCard={false}
                  />
                </div>
              </div>

              {state.result === 'EXITOSO' && (
                <TextArea
                  label="Condiciones Finales"
                  value={state.finalConditions}
                  onChange={(e) => setters.setFinalConditions(e.target.value)}
                  placeholder="Describa el estado en que quedó el área de instalación..."
                  rows={2}
                  required
                />
              )}

              <TextArea
                label={
                  state.result === 'FALLIDA'
                    ? 'Motivo de Falla / Observaciones'
                    : 'Observaciones adicionales'
                }
                value={state.observations}
                onChange={(e) => setters.setObservations(e.target.value)}
                placeholder={
                  state.result === 'FALLIDA'
                    ? 'Describa detalladamente por qué no se pudo realizar la instalación...'
                    : 'Cualquier nota adicional o comentario...'
                }
                rows={state.result === 'FALLIDA' ? 4 : 2}
                required={state.result === 'FALLIDA'}
              />
            </div>
          </section>
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '0.75rem',
            marginTop: '2rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border-color)'
          }}
        >
          <Button
            type="button"
            variant="outline"
            onClick={handlers.handleClose}
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isLoading || state.loadingSolicitudDiameter}
            leftIcon={
              !isLoading ? (
                <ClipboardCheck style={{ width: '20px', height: '20px' }} />
              ) : undefined
            }
          >
            {isLoading ? 'Enviando...' : 'Enviar Informe Técnico'}
          </Button>
        </div>
      </form>
    </WoModalShell>
  );
};
