import React from 'react';
import {
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  Zap,
  CheckSquare,
  Lock,
  AlertCircle
} from 'lucide-react';
import { WoModalShell } from './WoModalShell';
import type { SubmitInstallationReportCommand } from '../../../domain/schemas/dto/commands/submit-installation-report.command';
import {
  useSubmitInstallationReportViewModel,
  type InstallationResult,
  type SubmitInstallationReportViewModelDependencies
} from '../../hooks/useSubmitInstallationReportViewModel';
import {
  REPORT_SERVICE_TYPE_LABELS,
  REPORT_SERVICE_TYPES,
  type ReportServiceType
} from '@/modules/processes/solicitudes/domain/enums/ReportServiceEnums';
import { WaterInstallationFields } from './installation-report/WaterInstallationFields';
import { SewerInstallationFields } from './installation-report/SewerInstallationFields';
import { Input } from '@/shared/presentation/components/Input/Input';
import { Select } from '@/shared/presentation/components/Input/Select';
import { TextArea } from '@/shared/presentation/components/TextArea/TextArea';
import { Button } from '@/shared/presentation/components/Button/Button';
import { GeoLocationDisplay } from '@/shared/presentation/components/GeoLocation';
import { EvidenceDropzoneField } from '@/shared/presentation/components/EvidenceDropzone';

interface SubmitInstallationReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  workOrderId: string;
  orderCode: string;
  /** Optional origin solicitud UUID used to auto-load `tipoAcometida` & `diametro_solicitado` */
  solicitudId?: string | null;
  /** Optional pre-loaded diameter from solicitud to skip extra lookup */
  initialConnectionDiameter?: string | null;
  /** Optional pre-loaded service type (`AGUA_POTABLE` | `ALCANTARILLADO`) */
  initialServiceType?: string | null;
  onSubmit: (
    cmd: SubmitInstallationReportCommand,
    evidenceFiles?: File[]
  ) => Promise<void>;
  isLoading?: boolean;
  /** Habilita adjuntar evidencias fotográficas/PDF para subirlas a la OT en el mismo paso */
  enableEvidenceUpload?: boolean;
  /** Etiqueta personalizada para el botón de envío cuando el resultado es EXITOSO */
  submitSuccessLabel?: string;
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
  initialServiceType,
  onSubmit,
  isLoading = false,
  enableEvidenceUpload = false,
  submitSuccessLabel = 'Enviar Informe Técnico',
  dependencies
}) => {
  const { state, setters, handlers } = useSubmitInstallationReportViewModel({
    isOpen,
    workOrderId,
    solicitudId,
    initialConnectionDiameter,
    initialServiceType,
    onSubmit,
    onClose,
    dependencies
  });

  const isWater = state.serviceType === 'AGUA_POTABLE';

  return (
    <WoModalShell
      isOpen={isOpen}
      onClose={handlers.handleClose}
      title={`Informe de Instalación — ${REPORT_SERVICE_TYPE_LABELS[state.serviceType]}`}
      subtitle={`Orden de Trabajo: ${orderCode}`}
      maxWidth="840px"
    >
      <form
        onSubmit={handlers.handleSubmit}
        style={{
          backgroundColor: 'var(--surface-color)',
          padding: 0,
          margin: 0
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1.75rem',
            minHeight: '560px'
          }}
        >
          {/* Tipo de Servicio (resuelto automáticamente de la solicitud) */}
          <section
            style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
          >
            {state.isServiceTypeFromSolicitud ? (
              <Input
                label="Tipo de Servicio (De la solicitud)"
                type="text"
                leftIcon={<Lock size={14} />}
                value={REPORT_SERVICE_TYPE_LABELS[state.serviceType]}
                readOnly
                aria-readonly="true"
                info="Determinado automáticamente según el tipo de acometida de la solicitud."
              />
            ) : state.loadingSolicitudData ? (
              <Input
                label="Tipo de Servicio"
                type="text"
                value=""
                placeholder="Cargando tipo de servicio de la solicitud..."
                readOnly
                aria-readonly="true"
              />
            ) : (
              <Select
                label="Tipo de Servicio"
                value={state.serviceType}
                onChange={(e) =>
                  setters.setServiceType(e.target.value as ReportServiceType)
                }
                required
              >
                {REPORT_SERVICE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {REPORT_SERVICE_TYPE_LABELS[type]}
                  </option>
                ))}
              </Select>
            )}
          </section>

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
                description={
                  isWater
                    ? 'La instalación de agua potable se realizó correctamente y el medidor está operativo.'
                    : 'La acometida de alcantarillado y empalme fueron ejecutados correctamente.'
                }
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

          {/* Detalle técnico específico según tipo de servicio (solo si fue exitoso) */}
          {state.result === 'EXITOSO' &&
            (isWater ? (
              <WaterInstallationFields
                meterNumber={state.meterNumber}
                meterBrand={state.meterBrand}
                meterModel={state.meterModel}
                initialReading={state.initialReading}
                securitySeal={state.securitySeal}
                connectionDiameter={state.connectionDiameter}
                isDiameterFromSolicitud={state.isDiameterFromSolicitud}
                loadingSolicitudData={state.loadingSolicitudData}
                networkPressurePsi={state.networkPressurePsi}
                meterLocation={state.meterLocation}
                onMeterNumberChange={setters.setMeterNumber}
                onMeterBrandChange={setters.setMeterBrand}
                onMeterModelChange={setters.setMeterModel}
                onInitialReadingChange={setters.setInitialReading}
                onSecuritySealChange={setters.setSecuritySeal}
                onConnectionDiameterChange={setters.setConnectionDiameter}
                onNetworkPressurePsiChange={setters.setNetworkPressurePsi}
                onMeterLocationChange={setters.setMeterLocation}
              />
            ) : (
              <SewerInstallationFields
                sewerSystemType={state.sewerSystemType}
                sewerPipeDiameter={state.sewerPipeDiameter}
                pipeMaterial={state.pipeMaterial}
                connectionLengthMeters={state.connectionLengthMeters}
                junctionDepthMeters={state.junctionDepthMeters}
                junctionType={state.junctionType}
                hasInspectionBox={state.hasInspectionBox}
                inspectionBoxDimension={state.inspectionBoxDimension}
                boxCoverMaterial={state.boxCoverMaterial}
                intervenedSurfaceType={state.intervenedSurfaceType}
                requiresSurfaceRestoration={state.requiresSurfaceRestoration}
                junctionLongitude={state.junctionLongitude}
                junctionLatitude={state.junctionLatitude}
                onSewerSystemTypeChange={setters.setSewerSystemType}
                onSewerPipeDiameterChange={setters.setSewerPipeDiameter}
                onPipeMaterialChange={setters.setPipeMaterial}
                onConnectionLengthMetersChange={
                  setters.setConnectionLengthMeters
                }
                onJunctionDepthMetersChange={setters.setJunctionDepthMeters}
                onJunctionTypeChange={setters.setJunctionType}
                onHasInspectionBoxChange={setters.setHasInspectionBox}
                onInspectionBoxDimensionChange={
                  setters.setInspectionBoxDimension
                }
                onBoxCoverMaterialChange={setters.setBoxCoverMaterial}
                onIntervenedSurfaceTypeChange={setters.setIntervenedSurfaceType}
                onRequiresSurfaceRestorationChange={
                  setters.setRequiresSurfaceRestoration
                }
                onJunctionLongitudeChange={setters.setJunctionLongitude}
                onJunctionLatitudeChange={setters.setJunctionLatitude}
              />
            ))}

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
              <h3 style={{ margin: 0 }}>Ubicación, Condiciones y Observaciones</h3>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '1.25rem'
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
                  {isWater
                    ? 'Ubicación GPS del Medidor'
                    : 'Ubicación GPS de la Caja de Revisión'}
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

              {enableEvidenceUpload && (
                <EvidenceDropzoneField
                  files={state.evidenceFiles}
                  onChange={setters.setEvidenceFiles}
                  title="Evidencias fotográficas de la instalación"
                  subtitle="Opcional: adjunta fotos del medidor/acometida o documentos de respaldo para subirlos a la OT."
                  disabled={isLoading}
                />
              )}
            </div>
          </section>

          {state.validationError && (
            <div
              role="alert"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.75rem 1rem',
                borderRadius: '0.5rem',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#ef4444',
                fontSize: '0.85rem'
              }}
            >
              <AlertCircle size={16} />
              <span>{state.validationError}</span>
            </div>
          )}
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
            disabled={isLoading || state.loadingSolicitudData}
            leftIcon={
              !isLoading ? (
                <ClipboardCheck style={{ width: '20px', height: '20px' }} />
              ) : undefined
            }
          >
            {isLoading
              ? 'Enviando...'
              : state.result === 'EXITOSO'
                ? submitSuccessLabel
                : 'Enviar Informe Técnico'}
          </Button>
        </div>
      </form>
    </WoModalShell>
  );
};
