/**
 * RegisterCadastralModal — Fase 14
 *
 * Clean Architecture (Presentation View):
 *   Thin declarative component that renders installation report details and
 *   delegates all state, solicitud auto-fill, validation, and use-case
 *   orchestration to `useRegisterCadastralViewModel`. Zero `any`.
 */
import React from 'react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { DatePicker } from '@/shared/presentation/components/DatePicker/DatePicker';
import {
  ShieldCheck,
  X,
  Clock,
  Zap,
  Hash,
  MapPin,
  XCircle,
  FileText,
  Lock
} from 'lucide-react';
import '../styles/ActionModal.css';
import './RegisterCadastralModal.css';
import { WorkOrderRequestProvider } from '../context/WorkOrderRequestProvider';
import { MdMessage } from 'react-icons/md';
import { Alert } from '@/shared/presentation/components/Alert';
import type {
  EvidenceAttachmentResponse,
  MaterialResponse,
  WorkerResponse,
  WorkOrderObservationResponse
} from '../../domain/dto/WorkOrderReportResponse';
import type { RequestDetailByClientResponse } from '../../domain/models/Solicitud';
import {
  CADASTRAL_SERVICE_TYPE_LABELS,
  type CadastralServiceType
} from '../../domain/policies/CadastralPrefillPolicy';
import {
  useRegisterCadastralViewModel,
  type RegisterCadastralViewModelDependencies
} from '../hooks/useRegisterCadastralViewModel';
import WorkOrderDetails from './WorkOrderDetails';
import { GeoSection } from '@/shared/presentation/components/GeoLocation';
import { InputCadastralKey } from '@/shared/presentation/components/Input/InputCadastralKey';

interface RegisterCadastralModalProps {
  isOpen: boolean;
  onClose: () => void;
  solicitudId: string;
  solicitudNumero: string;
  contractId?: string;
  registratorId: string;
  /** Optional full solicitud detail to pre-fill instantaneously without extra lookup */
  solicitud?: RequestDetailByClientResponse | null;
  /** Pre-fill from solicitud (legacy fallback props) */
  defaultCadastralKey?: string;
  defaultAddress?: string;
  onSuccess: () => void;
  /** Optional dependency injection for testing (DIP) */
  dependencies?: RegisterCadastralViewModelDependencies;
}

const RegisterCadastralModalInner: React.FC<RegisterCadastralModalProps> = ({
  isOpen,
  onClose,
  solicitudId,
  solicitudNumero,
  contractId,
  registratorId,
  solicitud,
  defaultCadastralKey,
  defaultAddress,
  onSuccess,
  dependencies
}) => {
  const { state, setters, handlers } = useRegisterCadastralViewModel({
    isOpen,
    onClose,
    solicitudId,
    solicitudNumero,
    contractId,
    registratorId,
    solicitud,
    defaultCadastralKey,
    defaultAddress,
    onSuccess,
    dependencies
  });

  const { installationReport, loadingReport, reportError } = state;

  const materialList: MaterialResponse[] =
    installationReport?.workOrder?.materials ?? [];
  const workersList: WorkerResponse[] =
    installationReport?.workOrder?.workers ?? [];
  const evidenceAttachmentsList: EvidenceAttachmentResponse[] =
    installationReport?.workOrder?.evidenceAttachments ?? [];
  const observationsList: WorkOrderObservationResponse[] =
    installationReport?.workOrder?.observations ?? [];

  if (!isOpen) return null;

  const diameterBadgeLabel = state.isDiameterFromSolicitud
    ? 'De la solicitud'
    : 'Del informe';

  return (
    <div className="action-modal-overlay" onClick={handlers.handleClose}>
      <div
        className="action-modal action-modal--wide register-cadastral-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="action-modal__header action-modal__header--teal">
          <div className="action-modal__header-icon">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h3 className="action-modal__title">
              Registro Catastral y Activación
            </h3>
            <p className="action-modal__subtitle">
              Solicitud {solicitudNumero} · Fase 14 — Estado Final
            </p>
          </div>
          <button
            type="button"
            className="action-modal__close"
            onClick={handlers.handleClose}
            disabled={state.loading}
          >
            <X size={18} />
          </button>
        </div>

        <form className="action-modal__body" onSubmit={handlers.handleSubmit}>
          <div className="action-modal__info-box action-modal__info-box--info">
            <Zap size={14} />
            <span>
              Esta es la fase final del proceso BPMN. Al completar, el
              suministro quedará ACTIVO y el cliente ingresará a cartera de
              facturación.
            </span>
          </div>

          <div className="register-cadastral-content">
            <div className="register-cadastral-subcontent register-cadastral-subcontent--left">
              {loadingReport ? (
                <div className="approve-modal__loading">
                  <Clock className="spin-icon" size={18} />{' '}
                  <span>Cargando datos del informe...</span>
                </div>
              ) : reportError ? (
                <div className="approve-modal__error">
                  <XCircle size={18} /> <span>{reportError}</span>
                </div>
              ) : installationReport ? (
                <div className="approve-modal__report-box installation-report">
                  <h4 className="approve-modal__report-title">
                    <FileText size={15} /> Detalles de la Instalación
                  </h4>
                  <div className="approve-modal__report-grid">
                    <div>
                      <strong className="approve-modal__report-label">
                        ESTADO DE INSTALACIÓN
                      </strong>
                      <span
                        className={
                          installationReport.result === 'FINALIZADA' ||
                            installationReport.result === 'COMPLETADO' ||
                            installationReport.result === 'EXITOSO'
                            ? 'approve-modal__report-value--success'
                            : 'approve-modal__report-value--info'
                        }
                      >
                        {installationReport.result}
                      </span>
                    </div>
                    {installationReport.installationDate && (
                      <div>
                        <strong className="approve-modal__report-label">
                          FECHA DE EJECUCIÓN
                        </strong>
                        <span className="approve-modal__report-value">
                          {new Date(
                            installationReport.installationDate
                          ).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                    {installationReport.meterNumber && (
                      <div>
                        <strong className="approve-modal__report-label">
                          N° DE MEDIDOR INSTALADO
                        </strong>
                        <span className="approve-modal__report-value">
                          {installationReport.meterNumber}
                        </span>
                      </div>
                    )}
                    {installationReport.initialReading != null && (
                      <div>
                        <strong className="approve-modal__report-label">
                          LECTURA INICIAL
                        </strong>
                        <span className="approve-modal__report-value">
                          {installationReport.initialReading} m³
                        </span>
                      </div>
                    )}
                    {installationReport.securitySeal && (
                      <div>
                        <strong className="approve-modal__report-label">
                          SELLO DE SEGURIDAD
                        </strong>
                        <span className="approve-modal__report-value">
                          {installationReport.securitySeal}
                        </span>
                      </div>
                    )}
                    {installationReport.connectionDiameter && (
                      <div>
                        <strong className="approve-modal__report-label">
                          DIÁMETRO ACOMETIDA
                        </strong>
                        <span className="approve-modal__report-value">
                          {installationReport.connectionDiameter}
                        </span>
                      </div>
                    )}
                    {installationReport.finalConditions && (
                      <div style={{ gridColumn: '1 / -1' }}>
                        <strong className="approve-modal__report-label">
                          CONDICIONES FINALES
                        </strong>
                        <span className="approve-modal__report-value">
                          {installationReport.finalConditions}
                        </span>
                      </div>
                    )}
                  </div>
                  {installationReport.observations && (
                    <div className="approve-modal__report-observations">
                      <strong className="approve-modal__report-label">
                        OBSERVACIONES DEL TÉCNICO
                      </strong>
                      <Alert
                        icon={<MdMessage size={12} />}
                        type="info"
                        dismissible={false}
                        size="xsmall"
                        message={installationReport.observations}
                      />
                    </div>
                  )}

                  {installationReport.location?.latitude != null &&
                    installationReport.location?.longitude != null && (
                      <div className="approve-modal__report-location-map-wrapper">
                        <GeoSection
                          lat={Number(installationReport.location.latitude)}
                          lng={Number(installationReport.location.longitude)}
                        />
                      </div>
                    )}

                  <WorkOrderDetails
                    className="work-order-details-installation"
                    materialList={materialList}
                    workersList={workersList}
                    evidenceAttachmentsList={evidenceAttachmentsList}
                    observationsList={observationsList}
                  />
                </div>
              ) : null}
            </div>

            <div className="register-cadastral-subcontent">
              <div className="action-modal__section-title">
                Datos del Predio
              </div>
              <div className="action-modal__row">
                <div className="action-modal__field">
                  <label className="action-modal__label register-cadastral-modal__label-row">
                    <span className="register-cadastral-modal__label-text">
                      <Hash size={13} /> Clave Catastral *
                    </span>
                    {state.isCadastralKeyFromSolicitud && (
                      <span className="register-cadastral-modal__source-badge">
                        De la solicitud
                      </span>
                    )}
                  </label>
                  <InputCadastralKey
                    className="action-modal__input"
                    placeholder={
                      state.loadingSolicitud
                        ? 'Cargando de la solicitud...'
                        : 'Ej: 01-03-045-001-000-000'
                    }
                    value={state.cadastralKey}
                    onChange={(e) => setters.setCadastralKey(e)}
                  />
                </div>
                <div className="action-modal__field">
                  <label className="action-modal__label register-cadastral-modal__label-row">
                    <span className="register-cadastral-modal__label-text">
                      {state.isServiceTypeFromSolicitud && <Lock size={12} />}
                      Tipo de Servicio
                    </span>
                    {state.isServiceTypeFromSolicitud && (
                      <span className="register-cadastral-modal__source-badge">
                        De la solicitud
                      </span>
                    )}
                  </label>
                  {state.isServiceTypeFromSolicitud ? (
                    <input
                      type="text"
                      className="action-modal__input register-cadastral-modal__input--readonly"
                      value={CADASTRAL_SERVICE_TYPE_LABELS[state.serviceType]}
                      readOnly
                      aria-readonly="true"
                      title="Tomado automáticamente de la solicitud (no editable)"
                    />
                  ) : (
                    <select
                      className="action-modal__select"
                      value={state.serviceType}
                      disabled={state.loadingSolicitud}
                      onChange={(e) =>
                        setters.setServiceType(
                          e.target.value as CadastralServiceType
                        )
                      }
                    >
                      <option value="AGUA_POTABLE">Agua Potable</option>
                      <option value="ALCANTARILLADO">Alcantarillado</option>
                      <option value="MIXTO">
                        Mixto (Agua + Alcantarillado)
                      </option>
                    </select>
                  )}
                </div>
              </div>

              <div className="action-modal__field">
                <label className="action-modal__label register-cadastral-modal__label-row">
                  <span className="register-cadastral-modal__label-text">
                    <MapPin size={13} /> Dirección Exacta *
                  </span>
                  {state.isAddressFromSolicitud && (
                    <span className="register-cadastral-modal__source-badge">
                      De la solicitud
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  className="action-modal__input"
                  placeholder={
                    state.loadingSolicitud
                      ? 'Cargando de la solicitud...'
                      : 'Calle, número, barrio, referencia...'
                  }
                  value={state.exactAddress}
                  onChange={(e) => setters.setExactAddress(e.target.value)}
                />
              </div>

              <div className="action-modal__row">
                <div className="action-modal__field">
                  <label className="action-modal__label">Longitud</label>
                  <input
                    type="number"
                    step="any"
                    className="action-modal__input"
                    placeholder="-78.12345"
                    value={state.longitude}
                    onChange={(e) => setters.setLongitude(e.target.value)}
                  />
                </div>
                <div className="action-modal__field">
                  <label className="action-modal__label">Latitud</label>
                  <input
                    type="number"
                    step="any"
                    className="action-modal__input"
                    placeholder="-0.98765"
                    value={state.latitude}
                    onChange={(e) => setters.setLatitude(e.target.value)}
                  />
                </div>
              </div>

              <div className="action-modal__section-title">
                Datos del Medidor y Cuenta
              </div>
              <div className="action-modal__row">
                <div className="action-modal__field">
                  <label className="action-modal__label">
                    <Hash size={13} /> N° de Medidor *
                  </label>
                  <input
                    type="text"
                    className="action-modal__input"
                    placeholder="Ej: MED-2026-00451"
                    value={state.meterNumber}
                    onChange={(e) => setters.setMeterNumber(e.target.value)}
                  />
                </div>
                <div className="action-modal__field">
                  <label className="action-modal__label">
                    <Hash size={13} /> N° de Cuenta (Facturación) *
                  </label>
                  <input
                    type="text"
                    className="action-modal__input"
                    placeholder="Ej: CTA-2026-00451"
                    value={state.accountNumber}
                    onChange={(e) => setters.setAccountNumber(e.target.value)}
                  />
                </div>
              </div>

              <div className="action-modal__row">
                <div className="action-modal__field">
                  <label className="action-modal__label register-cadastral-modal__label-row">
                    <span className="register-cadastral-modal__label-text">
                      {state.isDiameterLocked && <Lock size={12} />}
                      Diámetro de Conexión
                    </span>
                    {state.isDiameterLocked && (
                      <span className="register-cadastral-modal__source-badge">
                        {diameterBadgeLabel}
                      </span>
                    )}
                  </label>
                  <input
                    type="text"
                    className={`action-modal__input${state.isDiameterLocked ? ' register-cadastral-modal__input--readonly' : ''}`}
                    placeholder={
                      state.loadingSolicitud
                        ? 'Cargando de la solicitud...'
                        : 'Ej: 1/2"'
                    }
                    value={state.connectionDiameter}
                    readOnly={state.isDiameterLocked || state.loadingSolicitud}
                    aria-readonly={
                      state.isDiameterLocked || state.loadingSolicitud
                    }
                    title={
                      state.isDiameterLocked
                        ? 'Tomado automáticamente para mantener consistencia en el proceso'
                        : undefined
                    }
                    onChange={(e) =>
                      setters.setConnectionDiameter(e.target.value)
                    }
                  />
                </div>
                <div className="action-modal__field">
                  <label className="action-modal__label">
                    Fecha de Instalación *
                  </label>
                  <DatePicker
                    value={state.installationDate}
                    onChange={setters.setInstallationDate}
                    size="medium"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="action-modal__actions">
            <Button
              variant="dashed"
              type="button"
              color='red'
              size='xs'
              onClick={handlers.handleClose}
              disabled={state.loading}
            >
              Cancelar
            </Button>
            <Button
              variant="dashed"
              size="xs"
              type="submit"
              disabled={state.loading || state.loadingSolicitud}
              color='cyan'
              leftIcon={
                state.loading ? (
                  <Clock size={15} className="spin-icon" />
                ) : (
                  <Zap size={15} />
                )
              }
            >
              {state.loading
                ? 'Activando...'
                : 'Registrar y Activar Suministro'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const RegisterCadastralModal: React.FC<RegisterCadastralModalProps> = (
  props
) => {
  return (
    <WorkOrderRequestProvider>
      <RegisterCadastralModalInner {...props} />
    </WorkOrderRequestProvider>
  );
};
