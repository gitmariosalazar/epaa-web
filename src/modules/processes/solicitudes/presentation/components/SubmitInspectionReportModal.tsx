import React from 'react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { CheckBox } from '@/shared/presentation/components/Input/CheckBox';
import { EvidenceDropzoneField } from '@/shared/presentation/components/EvidenceDropzone';
import {
  FileText,
  DollarSign,
  MapPin,
  Clock,
  CheckCircle,
  Lock
} from 'lucide-react';
import {
  REPORT_SERVICE_TYPE_LABELS,
  REPORT_SERVICE_TYPES,
  ROAD_SURFACE_TYPE_LABELS,
  ROAD_SURFACE_TYPES,
  type ReportServiceType,
  type RoadSurfaceType
} from '../../domain/enums/ReportServiceEnums';
import {
  useSubmitInspectionReportViewModel,
  type InspectionReportSuccessPayload
} from '../hooks/useSubmitInspectionReportViewModel';
import { InspectionDetailsPanel } from './inspection-details/InspectionDetailsPanel';
import { WaterInspectionFields } from './inspection-report/WaterInspectionFields';
import { SewerInspectionFields } from './inspection-report/SewerInspectionFields';
import '../styles/ActionModal.css';
import '../styles/SubmitInspectionReportModal.css';

interface SubmitInspectionReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  solicitudId: string;
  solicitudNumero: string;
  workOrderId: string;
  codigoOrden?: string;
  technicianId: string;
  initialConnectionDiameter?: string | null;
  initialServiceType?: string | null;
  onSuccess: (payload?: InspectionReportSuccessPayload) => void;
  allowInconsistentSuccess?: boolean;
  /** Habilita adjuntar evidencias fotográficas/PDF para subirlas a la OT en el mismo paso */
  enableEvidenceUpload?: boolean;
  /** Etiqueta personalizada para el botón principal de envío */
  submitButtonLabel?: string;
}

const RESULTS = [
  { value: 'FACTIBLE', label: 'Factible - Se puede realizar la acometida' },
  {
    value: 'NO_FACTIBLE',
    label: 'No Factible - No es posible realizar la acometida'
  },
  {
    value: 'CONDICIONADA',
    label: 'Condicionada - Viable con condiciones especiales'
  }
] as const;

export const SubmitInspectionReportModal: React.FC<
  SubmitInspectionReportModalProps
> = (props) => {
  const {
    isOpen,
    onClose,
    solicitudId,
    solicitudNumero,
    workOrderId,
    codigoOrden,
    technicianId,
    initialConnectionDiameter,
    initialServiceType,
    onSuccess,
    allowInconsistentSuccess,
    enableEvidenceUpload = false,
    submitButtonLabel = 'Enviar Informe'
  } = props;

  const { state, setters, handlers } = useSubmitInspectionReportViewModel({
    solicitudId,
    solicitudNumero,
    workOrderId,
    codigoOrden,
    technicianId,
    initialConnectionDiameter,
    initialServiceType,
    isOpen,
    onSuccess,
    allowInconsistentSuccess,
    onClose
  });

  if (!isOpen) return null;

  const isFeasible = state.result.toUpperCase() === 'FACTIBLE';

  const rightForm = (
    <form
      className="action-modal__body submit-inspection-report-modal__form"
      onSubmit={handlers.handleSubmit}
    >
      <div className="action-modal__section-title">
        Resultado de la Inspección
      </div>
      <div className="action-modal__field">
        <label className="action-modal__label">
          <CheckCircle size={13} /> Dictamen Técnico
        </label>
        <div className="action-modal__radio-group">
          {RESULTS.map((r) => (
            <div
              key={r.value}
              className={`action-modal__radio${state.result === r.value ? ' action-modal__radio--selected' : ''}`}
              style={{ alignItems: 'center', padding: '0.75rem 1rem' }}
              onClick={() => setters.setResult(r.value)}
            >
              <CheckBox
                name="result"
                value={r.value}
                checked={state.result === r.value}
                onCheckedChange={(checked) =>
                  setters.setResult(checked ? r.value : '')
                }
                className="action-modal__custom-checkbox"
              />
              <span
                className="action-modal__radio-title"
                style={{ margin: 0, fontSize: '0.85rem' }}
              >
                {r.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Servicio y condiciones de obra civil (tabla padre) */}
      <div className="action-modal__row">
        <div className="action-modal__field">
          <label className="action-modal__label submit-inspection-report-modal__label-row">
            <span className="submit-inspection-report-modal__label-text">
              {state.isServiceTypeFromSolicitud && <Lock size={12} />}
              Tipo de Servicio
            </span>
            {state.isServiceTypeFromSolicitud && (
              <span className="submit-inspection-report-modal__source-badge">
                De la solicitud
              </span>
            )}
          </label>
          {state.isServiceTypeFromSolicitud ? (
            <input
              type="text"
              className="action-modal__input submit-inspection-report-modal__input--readonly"
              value={REPORT_SERVICE_TYPE_LABELS[state.serviceType]}
              readOnly
              aria-readonly="true"
            />
          ) : (
            <select
              className="action-modal__select"
              value={state.serviceType}
              onChange={(e) =>
                setters.setServiceType(e.target.value as ReportServiceType)
              }
            >
              {REPORT_SERVICE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {REPORT_SERVICE_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="action-modal__field">
          <label className="action-modal__label">Tipo de Calzada</label>
          <select
            className="action-modal__select"
            value={state.roadSurfaceType}
            onChange={(e) =>
              setters.setRoadSurfaceType(e.target.value as RoadSurfaceType)
            }
          >
            {ROAD_SURFACE_TYPES.map((surface) => (
              <option key={surface} value={surface}>
                {ROAD_SURFACE_TYPE_LABELS[surface]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="action-modal__row">
        <div className="action-modal__field">
          <label className="action-modal__label">
            <MapPin size={13} /> Distancia a la Red (m)
          </label>
          <input
            type="number"
            min="0"
            step="0.1"
            className="action-modal__input"
            placeholder="Ej: 25.5"
            value={state.networkDistanceM}
            onChange={(e) => setters.setNetworkDistanceM(e.target.value)}
          />
        </div>

        <div className="action-modal__field" style={{ justifyContent: 'flex-end' }}>
          <label
            className="action-modal__radio"
            style={{ alignItems: 'center', padding: '0.6rem 0.85rem' }}
          >
            <CheckBox
              name="requiresStreetCrossing"
              value="requiresStreetCrossing"
              checked={state.requiresStreetCrossing}
              onCheckedChange={setters.setRequiresStreetCrossing}
              className="action-modal__custom-checkbox"
            />
            <span
              className="action-modal__radio-title"
              style={{ margin: 0, fontSize: '0.82rem' }}
            >
              Requiere cruce de calle
            </span>
          </label>
        </div>
      </div>

      {/* Detalle técnico polimórfico según tipo de servicio */}
      {state.serviceType === 'AGUA_POTABLE' ? (
        <WaterInspectionFields
          isFeasible={isFeasible}
          connectionDiameter={state.connectionDiameter}
          isDiameterFromSolicitud={state.isDiameterFromSolicitud}
          loadingSolicitudDiameter={state.loadingSolicitudDiameter}
          waterMainMaterial={state.waterMainMaterial}
          estimatedPressurePsi={state.estimatedPressurePsi}
          onConnectionDiameterChange={setters.setConnectionDiameter}
          onWaterMainMaterialChange={setters.setWaterMainMaterial}
          onEstimatedPressurePsiChange={setters.setEstimatedPressurePsi}
        />
      ) : (
        <SewerInspectionFields
          isFeasible={isFeasible}
          systemType={state.sewerSystemType}
          pipeDiameter={state.sewerPipeDiameter}
          collectorDepthMeters={state.collectorDepthMeters}
          gravityDischarge={state.gravityDischarge}
          requiresInspectionBox={state.requiresInspectionBox}
          collectorMainMaterial={state.collectorMainMaterial}
          onSystemTypeChange={setters.setSewerSystemType}
          onPipeDiameterChange={setters.setSewerPipeDiameter}
          onCollectorDepthMetersChange={setters.setCollectorDepthMeters}
          onGravityDischargeChange={setters.setGravityDischarge}
          onRequiresInspectionBoxChange={setters.setRequiresInspectionBox}
          onCollectorMainMaterialChange={setters.setCollectorMainMaterial}
        />
      )}

      <div className="action-modal__row">
        <div className="action-modal__field">
          <label className="action-modal__label">
            <DollarSign size={13} /> Costo Materiales ($)
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            className="action-modal__input"
            placeholder="0.00"
            value={state.materialCost}
            onChange={(e) => setters.setMaterialCost(e.target.value)}
          />
        </div>
        <div className="action-modal__field">
          <label className="action-modal__label">
            <DollarSign size={13} /> Costo Mano de Obra ($)
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            className="action-modal__input"
            placeholder="0.00"
            value={state.laborCost}
            onChange={(e) => setters.setLaborCost(e.target.value)}
          />
        </div>
      </div>

      <div className="action-modal__field">
        <label className="action-modal__label">Condiciones del Terreno</label>
        <input
          type="text"
          className="action-modal__input"
          placeholder="Ej: Terreno rocoso, acceso complicado..."
          value={state.terrainConditions}
          onChange={(e) => setters.setTerrainConditions(e.target.value)}
        />
      </div>

      <div className="action-modal__field submit-inspection-report-modal__field--flex">
        <label className="action-modal__label">
          <FileText size={13} /> Observaciones del Campo
        </label>
        <textarea
          className="action-modal__textarea submit-inspection-report-modal__textarea--flex"
          placeholder="Detalle cualquier observación relevante de la inspección..."
          rows={3}
          value={state.observations}
          onChange={(e) => setters.setObservations(e.target.value)}
        />
      </div>

      {enableEvidenceUpload && (
        <div className="action-modal__field">
          <EvidenceDropzoneField
            files={state.evidenceFiles}
            onChange={setters.setEvidenceFiles}
            title="Evidencias fotográficas de cierre"
            subtitle="Opcional: adjunta fotos o documentos de campo para subirlos a la OT junto con el informe."
            disabled={state.loading}
          />
        </div>
      )}
    </form>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={handlers.handleClose}
      size="full"
      icon={<FileText />}
      title={
        <div className="submit-inspection-report-modal__title-container">
          <span>
            Enviar Informe Técnico —{' '}
            {REPORT_SERVICE_TYPE_LABELS[state.serviceType]}
          </span>
        </div>
      }
      description={`Solicitud ${solicitudNumero || ''} · Fase 8`}
      footer={
        <div className="submit-inspection-report-modal__footer">
          <Button
            variant="dashed"
            type="button"
            size="xs"
            onClick={handlers.handleClose}
            disabled={state.loading}
          >
            Cancelar
          </Button>
          <Button
            variant="dashed"
            size="xs"
            type="button"
            onClick={handlers.handleSubmit}
            disabled={state.loading || state.loadingSolicitudDiameter}
            leftIcon={
              state.loading ? (
                <Clock size={15} className="spin-icon" />
              ) : (
                <CheckCircle size={15} />
              )
            }
          >
            {state.loading ? 'Enviando...' : submitButtonLabel}
          </Button>
        </div>
      }
    >
      <div className="submit-inspection-report-modal__content">
        {/* Left side: details */}
        <div className="submit-inspection-report-modal__left-panel">
          {state.loadingDetalle ? (
            <div className="submit-inspection-report-modal__loading-state">
              Cargando detalles...
            </div>
          ) : state.detalle ? (
            <InspectionDetailsPanel
              materiales={state.detalle.materiales}
              costosAdicionales={state.detalle.costosAdicionales}
              personalAsignado={state.detalle.personalAsignado}
              adjuntos={state.detalle.adjuntos}
            />
          ) : (
            <div className="submit-inspection-report-modal__loading-state">
              No se encontraron detalles de la orden.
            </div>
          )}
        </div>

        {/* Right side: form */}
        <div className="submit-inspection-report-modal__right-panel">
          {rightForm}
        </div>
      </div>
    </Modal>
  );
};
