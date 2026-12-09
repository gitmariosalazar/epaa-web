import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import {
  Accessibility,
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Droplets,
  FileText,
  Heart,
  MapPin,
  Search,
  Send
} from 'lucide-react';
import type {
  BenefitConnectionOptionDto,
  BenefitConnectionStatusResponseDto,
  BenefitRequirementResponseDto,
  BenefitType,
  SubmitBenefitResponseDto
} from '../../domain/dto/benefit-process.dto';
import { useBenefitProcessContext } from '../context/BenefitProcessContext';
import {
  BENEFIT_TYPE_CONFIG,
  formatBenefitOnlyDate
} from '../config/benefitProcessConfig';
import { extractBenefitProcessErrorMessage } from '../../infrastructure/mappers/benefit-process-error.helper';
import { BenefitDocumentUploadCard } from '../components/BenefitDocumentUploadCard';
import '../styles/BenefitProcess.css';
import '../styles/BenefitNewRequestPage.css';

export const BenefitNewRequestPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTypeParam = searchParams.get('type')?.toUpperCase();

  const {
    getRequirementsUseCase,
    getConnectionStatusUseCase,
    findConnectionsByQueryUseCase,
    submitRequestUseCase
  } = useBenefitProcessContext();

  const [benefitType, setBenefitType] = useState<BenefitType>(
    initialTypeParam === 'DISCAPACIDAD' ? 'DISCAPACIDAD' : 'TERCERA_EDAD'
  );
  const [connectionQuery, setConnectionQuery] = useState('');
  const [matchedConnections, setMatchedConnections] = useState<
    BenefitConnectionOptionDto[]
  >([]);
  const [connectionStatus, setConnectionStatus] =
    useState<BenefitConnectionStatusResponseDto | null>(null);
  const [searchingConnection, setSearchingConnection] = useState(false);
  const [loadingSelectedStatus, setLoadingSelectedStatus] = useState(false);

  const [beneficiaryClientId, setBeneficiaryClientId] = useState('');
  const [conadisCard, setConadisCard] = useState('');
  const [disabilityPercentage, setDisabilityPercentage] = useState('');
  const [expirationDate, setExpirationDate] = useState('');
  const [observation, setObservation] = useState('');

  const [allRequirements, setAllRequirements] = useState<
    BenefitRequirementResponseDto[]
  >([]);
  const [filesByDocCode, setFilesByDocCode] = useState<Record<string, File>>(
    {}
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdResult, setCreatedResult] =
    useState<SubmitBenefitResponseDto | null>(null);

  useEffect(() => {
    getRequirementsUseCase
      .execute()
      .then(setAllRequirements)
      .catch(() => setAllRequirements([]));
  }, [getRequirementsUseCase]);

  const activeRequirements = useMemo(
    () => allRequirements.filter((r) => r.benefitType === benefitType),
    [allRequirements, benefitType]
  );

  const docProgress = useMemo(() => {
    const mandatory = activeRequirements.filter((r) => r.isMandatory);
    const totalCount =
      mandatory.length > 0 ? mandatory.length : activeRequirements.length;
    const uploadedMandatory = mandatory.filter((r) =>
      Boolean(filesByDocCode[r.documentTypeCode])
    ).length;
    const uploadedTotal = activeRequirements.filter((r) =>
      Boolean(filesByDocCode[r.documentTypeCode])
    ).length;
    const isComplete =
      totalCount > 0 &&
      (mandatory.length > 0
        ? uploadedMandatory === mandatory.length
        : uploadedTotal === activeRequirements.length);
    return {
      mandatoryCount: mandatory.length,
      uploadedMandatory,
      uploadedTotal,
      totalRequirements: activeRequirements.length,
      progressValue: mandatory.length > 0 ? uploadedMandatory : uploadedTotal,
      progressMax: Math.max(totalCount, 1),
      isComplete
    };
  }, [activeRequirements, filesByDocCode]);

  const handleSelectConnectionOption = async (connectionId: string) => {
    setLoadingSelectedStatus(true);
    try {
      const status = await getConnectionStatusUseCase.execute(connectionId);
      setConnectionStatus(status);
      setBeneficiaryClientId(status.clientId);
    } catch (err: unknown) {
      setConnectionStatus(null);
      MessageToastCustom(
        'error',
        extractBenefitProcessErrorMessage(
          err,
          'No se pudo obtener el estado de beneficio de la acometida.'
        ),
        'Error al consultar acometida'
      );
    } finally {
      setLoadingSelectedStatus(false);
    }
  };

  const handleSearchConnection = async () => {
    const query = connectionQuery.trim();
    if (!query) {
      MessageToastCustom(
        'error',
        'Ingrese la cédula/RUC del cliente, código de acometida o clave catastral.',
        'Dato requerido'
      );
      return;
    }
    setSearchingConnection(true);
    setConnectionStatus(null);
    setMatchedConnections([]);
    try {
      const list = await findConnectionsByQueryUseCase.execute(query);
      if (list.length > 0) {
        setMatchedConnections(list);
        if (list.length === 1) {
          await handleSelectConnectionOption(list[0].connectionId);
        }
        return;
      }

      // Fallback directo por acometida_id (ej. 14-293)
      const status = await getConnectionStatusUseCase.execute(query);
      setConnectionStatus(status);
      setBeneficiaryClientId(status.clientId);
    } catch (err: unknown) {
      setConnectionStatus(null);
      setMatchedConnections([]);
      MessageToastCustom(
        'error',
        extractBenefitProcessErrorMessage(
          err,
          'No se encontraron acometidas para la cédula, clave catastral o código ingresado.'
        ),
        'Sin resultados'
      );
    } finally {
      setSearchingConnection(false);
    }
  };

  const handleFileChange = (docCode: string, file: File | null) => {
    setFilesByDocCode((prev) => {
      const next = { ...prev };
      if (file) {
        next[docCode] = file;
      } else {
        delete next[docCode];
      }
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!connectionStatus) {
      MessageToastCustom(
        'error',
        'Primero consulte y seleccione una acometida válida.',
        'Acometida requerida'
      );
      return;
    }

    if (connectionStatus.activeRequestNumber) {
      MessageToastCustom(
        'error',
        `La acometida ya tiene una solicitud activa (${connectionStatus.activeRequestNumber}).`,
        'Solicitud en curso'
      );
      return;
    }

    const missingMandatory = activeRequirements.filter(
      (req) => req.isMandatory && !filesByDocCode[req.documentTypeCode]
    );
    if (missingMandatory.length > 0) {
      MessageToastCustom(
        'error',
        `Faltan documentos obligatorios: ${missingMandatory.map((m) => m.documentTypeName).join(', ')}.`,
        'Expediente incompleto'
      );
      return;
    }

    const orderedEntries = activeRequirements
      .filter((req) => Boolean(filesByDocCode[req.documentTypeCode]))
      .map((req) => ({
        code: req.documentTypeCode,
        file: filesByDocCode[req.documentTypeCode]
      }));

    setIsSubmitting(true);
    try {
      const res = await submitRequestUseCase.execute({
        connectionId: connectionStatus.connectionId,
        benefitType,
        beneficiaryClientId: beneficiaryClientId.trim() || undefined,
        address: connectionStatus.address ?? undefined,
        cadastralKey: connectionStatus.cadastralKey,
        channelCode: 'VENTANILLA_PRESENCIAL',
        conadisCard:
          benefitType === 'DISCAPACIDAD' ? conadisCard.trim() : undefined,
        disabilityPercentage:
          benefitType === 'DISCAPACIDAD' && disabilityPercentage.trim()
            ? Number(disabilityPercentage.trim())
            : undefined,
        expirationDate:
          benefitType === 'DISCAPACIDAD' && expirationDate.trim()
            ? expirationDate.trim()
            : undefined,
        observation: observation.trim() || undefined,
        files: orderedEntries.map((item) => item.file),
        documentTypeCodes: orderedEntries.map((item) => item.code)
      });

      setCreatedResult(res);
      MessageToastCustom(
        'success',
        `Solicitud ${res.requestNumber} registrada correctamente en revisión documental.`,
        'Solicitud Creada'
      );
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractBenefitProcessErrorMessage(
          err,
          'No se pudo enviar la solicitud de beneficio.'
        ),
        'Error al registrar'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (createdResult) {
    return (
      <PageLayout>
        <div className="bp-page">
          <section className="bp-card">
            <div className="bp-card__body bp-stack bp-new-request__success-body">
              <CheckCircle2 size={46} color="#059669" />
              <h2 className="bp-new-request__success-title">
                Solicitud {createdResult.requestNumber} Registrada
              </h2>
              <p className="bp-new-request__success-desc">
                El expediente de{' '}
                <strong>
                  {BENEFIT_TYPE_CONFIG[createdResult.benefitType].label}
                </strong>{' '}
                para la acometida <strong>{createdResult.connectionId}</strong>{' '}
                fue ingresado con {createdResult.linkedDocumentsCount}{' '}
                documento(s) y se encuentra en estado{' '}
                <strong>{createdResult.status}</strong>.
              </p>
              <div className="bp-new-request__success-actions">
                <Button
                  variant="dashed"
                  size="xs"
                  onClick={() =>
                    navigate(
                      `/benefit-process/requests/${createdResult.requestId}`
                    )
                  }
                >
                  Gestionar esta solicitud
                </Button>
                <Button
                  variant="dashed"
                  size="xs"
                  onClick={() => navigate('/benefit-process/list')}
                >
                  Volver al listado
                </Button>
              </div>
            </div>
          </section>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <div className="op-page">
        <header className="op-header">
          <div className="op-header__left">
            <Button
              size="xs"
              variant="dashed"
              onClick={() => navigate('/benefit-process/list')}
              leftIcon={<ArrowLeft size={14} />}
            >
              Volver
            </Button>
            <div className="op-header__icon">
              <Award size={22} />
            </div>
            <div>
              <h1 className="op-header__title">
                Nueva Solicitud de Beneficio Social
              </h1>
              <p className="op-header__subtitle">
                Tercera Edad (Trámite 5 · $1.00) o Personas con Discapacidad
                (Trámite 6 · $1.00)
              </p>
            </div>
          </div>
        </header>

        <form className="bp-stack" onSubmit={(e) => void handleSubmit(e)}>
          {/* Paso 1: Modalidad */}
          <section className="bp-card">
            <div className="bp-card__header">
              <div className="bp-card__header-left">
                <Heart size={16} />
                <h2 className="bp-card__title">
                  1. Seleccionar Tipo de Beneficio
                </h2>
              </div>
            </div>
            <div className="bp-card__body">
              <div className="bp-type-grid">
                {(['TERCERA_EDAD', 'DISCAPACIDAD'] as const).map((type) => {
                  const cfg = BENEFIT_TYPE_CONFIG[type];
                  const selected = benefitType === type;
                  const typeModifier =
                    type === 'DISCAPACIDAD'
                      ? 'bp-type-option--discapacidad'
                      : 'bp-type-option--tercera-edad';
                  return (
                    <button
                      key={type}
                      type="button"
                      className={`bp-type-option ${typeModifier} ${selected ? 'is-selected' : ''}`}
                      onClick={() => {
                        setBenefitType(type);
                        setFilesByDocCode({});
                      }}
                    >
                      <div className="bp-new-request__type-head">
                        <span className="bp-type-option__title">
                          {type === 'TERCERA_EDAD' ? (
                            <Heart size={17} />
                          ) : (
                            <Accessibility size={17} />
                          )}
                          {cfg.label}
                        </span>
                        <span className="bp-pill bp-type-option__cost">
                          ${cfg.costUsd.toFixed(2)}
                        </span>
                      </div>
                      <span className="bp-doc-row__sub">
                        {cfg.lawReference}
                      </span>
                      <span className="bp-new-request__type-summary">
                        {cfg.summary}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Paso 2: Buscar Acometida */}
          <section className="bp-card">
            <div className="bp-card__header">
              <div className="bp-card__header-left">
                <Search size={16} />
                <h2 className="bp-card__title">
                  2. Consultar Acometida y Beneficiario
                </h2>
              </div>
            </div>
            <div className="bp-card__body bp-stack">
              <div className="bp-filters">
                <div className="bp-new-request__search-field">
                  <Input
                    label="Cédula/RUC del Cliente, Código de Acometida o Clave Catastral *"
                    value={connectionQuery}
                    onChange={(e) => setConnectionQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleSearchConnection();
                      }
                    }}
                    placeholder="Ej. 1001590650 o 14-293"
                  />
                </div>
                <Button
                  type="button"
                  size="xs"
                  variant="dashed"
                  onClick={() => void handleSearchConnection()}
                  disabled={searchingConnection}
                  leftIcon={<Search size={14} />}
                >
                  {searchingConnection ? 'Buscando...' : 'Consultar'}
                </Button>
              </div>

              {matchedConnections.length > 0 && (
                <div className="bp-stack">
                  <div className="bp-new-request__conn-hint">
                    <Droplets size={15} />
                    <span>
                      Acometidas encontradas ({matchedConnections.length}) —
                      Seleccione la acometida a beneficiar:
                    </span>
                  </div>
                  <div className="bp-conn-grid">
                    {matchedConnections.map((conn) => {
                      const isSelected =
                        connectionStatus?.connectionId === conn.connectionId;
                      return (
                        <button
                          key={conn.connectionId}
                          type="button"
                          disabled={loadingSelectedStatus}
                          className={`bp-conn-card ${isSelected ? 'is-selected' : ''}`}
                          onClick={() =>
                            void handleSelectConnectionOption(conn.connectionId)
                          }
                        >
                          <div className="bp-conn-card__head">
                            <span className="bp-conn-card__title">
                              {isSelected && (
                                <CheckCircle2 size={16} color="#059669" />
                              )}
                              Acometida {conn.connectionId}
                            </span>
                            {conn.status && (
                              <span className="bp-pill bp-pill--neutral">
                                {conn.status}
                              </span>
                            )}
                          </div>
                          <div className="bp-conn-card__meta">
                            <span>
                              <strong>Catastral:</strong> {conn.cadastralKey}
                            </span>
                            <span>
                              <strong>Medidor:</strong>{' '}
                              {conn.meterNumber ?? 'Sin medidor'}
                            </span>
                            <span>
                              <strong>Sector / Cta:</strong>{' '}
                              {conn.sector ?? '—'} / {conn.account ?? '—'}
                            </span>
                            <span>
                              <strong>Tarifa:</strong> {conn.rateName ?? '—'}
                            </span>
                          </div>
                          {conn.address && (
                            <div className="bp-conn-card__address">
                              <MapPin
                                size={13}
                                className="bp-conn-card__address-icon"
                              />
                              <span>{conn.address}</span>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {connectionStatus && (
                <>
                  <div className="bp-info-grid">
                    <div className="bp-info-item">
                      <span className="bp-info-item__label">Acometida</span>
                      <span className="bp-info-item__value">
                        {connectionStatus.connectionId} (Clave:{' '}
                        {connectionStatus.cadastralKey})
                      </span>
                    </div>
                    <div className="bp-info-item">
                      <span className="bp-info-item__label">Titular</span>
                      <span className="bp-info-item__value">
                        {connectionStatus.clientName} (
                        {connectionStatus.clientId})
                      </span>
                    </div>
                    <div className="bp-info-item">
                      <span className="bp-info-item__label">
                        Estado Servicio
                      </span>
                      <span className="bp-info-item__value">
                        {connectionStatus.currentStateName}
                      </span>
                    </div>
                    <div className="bp-info-item">
                      <span className="bp-info-item__label">Dirección</span>
                      <span className="bp-info-item__value">
                        {connectionStatus.address || '—'}
                      </span>
                    </div>
                  </div>

                  {connectionStatus.activeRequestNumber && (
                    <div className="bp-alert bp-alert--danger">
                      <div className="bp-alert__content">
                        <AlertTriangle size={18} />
                        <span>
                          Esta acometida ya tiene un trámite de beneficio en
                          curso:{' '}
                          <strong>
                            {connectionStatus.activeRequestNumber}
                          </strong>
                          .
                        </span>
                      </div>
                    </div>
                  )}

                  {connectionStatus.activeBenefit && (
                    <div className="bp-alert bp-alert--warning">
                      <div className="bp-alert__content">
                        <AlertTriangle size={18} />
                        <span>
                          Esta acometida ya posee un beneficio activo:{' '}
                          <strong>
                            {connectionStatus.activeBenefit.benefitTypeName}
                          </strong>{' '}
                          (desde{' '}
                          {formatBenefitOnlyDate(
                            connectionStatus.activeBenefit.startDate
                          )}
                          ). Por regla de exclusión mutua (VULNERABILIDAD), al
                          aprobar un nuevo subsidio el anterior se revocará
                          automáticamente.
                        </span>
                      </div>
                    </div>
                  )}

                  {connectionStatus.clientActiveBenefitOtherConnection && (
                    <div className="bp-alert bp-alert--warning">
                      <div className="bp-alert__content">
                        <AlertTriangle size={18} />
                        <span>
                          <strong>
                            Principio de Residencia Habitual (LOPAM Art. 73):
                          </strong>{' '}
                          El titular ya goza de un subsidio activo en otra
                          acometida (
                          <strong>
                            {
                              connectionStatus
                                .clientActiveBenefitOtherConnection.connectionId
                            }
                          </strong>
                          ). Al activar éste, el anterior se revocará
                          automáticamente. Solamente se permite un beneficio
                          activo por titular.
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="bp-form-grid">
                    <Input
                      label="Cédula del Beneficiario (titular o residente registrado)"
                      value={beneficiaryClientId}
                      onChange={(e) => setBeneficiaryClientId(e.target.value)}
                      placeholder={connectionStatus.clientId}
                    />
                    {benefitType === 'DISCAPACIDAD' && (
                      <>
                        <Input
                          label="N° Carnet CONADIS / MSP *"
                          value={conadisCard}
                          onChange={(e) => setConadisCard(e.target.value)}
                          placeholder="Ej. CONADIS-10-004512"
                          required
                        />
                        <Input
                          label="Porcentaje de Discapacidad (%) *"
                          type="number"
                          min={1}
                          max={100}
                          value={disabilityPercentage}
                          onChange={(e) =>
                            setDisabilityPercentage(e.target.value)
                          }
                          placeholder="Ej. 45"
                          required
                        />
                        <Input
                          label="Fecha de Vencimiento del Carnet (opcional)"
                          type="date"
                          value={expirationDate}
                          onChange={(e) => setExpirationDate(e.target.value)}
                        />
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          </section>

          {/* Paso 3: Requisitos Documentales */}
          <section className="bp-card">
            <div className="bp-card__header">
              <div className="bp-card__header-left">
                <FileText size={16} />
                <h2 className="bp-card__title">
                  3. Documentación Requerida ({activeRequirements.length})
                </h2>
              </div>
              <span className="bp-pill bp-pill--neutral">
                Costo formulario: $1.00 USD
              </span>
            </div>
            <div className="bp-card__body bp-stack">
              {activeRequirements.length > 0 && (
                <div
                  className={`bp-new-request__docs-progress ${
                    docProgress.isComplete
                      ? 'bp-new-request__docs-progress--complete'
                      : ''
                  }`}
                >
                  <div className="bp-new-request__docs-progress-head">
                    <span className="bp-new-request__docs-progress-label">
                      <CheckCircle2 size={15} />
                      {docProgress.mandatoryCount > 0 ? (
                        <span>
                          Documentos obligatorios cargados:{' '}
                          <strong>
                            {docProgress.uploadedMandatory} de{' '}
                            {docProgress.mandatoryCount}
                          </strong>
                        </span>
                      ) : (
                        <span>
                          Documentos cargados:{' '}
                          <strong>
                            {docProgress.uploadedTotal} de{' '}
                            {docProgress.totalRequirements}
                          </strong>
                        </span>
                      )}
                    </span>
                    <span className="bp-new-request__docs-progress-status">
                      {docProgress.isComplete ? (
                        <>
                          <CheckCircle2 size={12} /> Expediente completo
                        </>
                      ) : (
                        `${docProgress.uploadedTotal} / ${docProgress.totalRequirements} adjuntos`
                      )}
                    </span>
                  </div>
                  <progress
                    className="bp-new-request__docs-progress-bar"
                    value={docProgress.progressValue}
                    max={docProgress.progressMax}
                    aria-label="Progreso de carga de documentos obligatorios"
                  />
                </div>
              )}

              <div className="bp-new-request__docs-grid">
                {activeRequirements.map((req, index) => (
                  <BenefitDocumentUploadCard
                    key={req.requirementId}
                    requirement={req}
                    index={index}
                    benefitType={benefitType}
                    file={filesByDocCode[req.documentTypeCode]}
                    disabled={isSubmitting}
                    onSelectFile={(file) =>
                      handleFileChange(req.documentTypeCode, file)
                    }
                    onRemoveFile={() =>
                      handleFileChange(req.documentTypeCode, null)
                    }
                  />
                ))}
              </div>

              <div className="bp-field">
                <label className="bp-field__label">
                  Observaciones de ventanilla (opcional)
                </label>
                <textarea
                  className="bp-textarea"
                  rows={2}
                  value={observation}
                  onChange={(e) => setObservation(e.target.value)}
                  placeholder="Comentarios adicionales sobre la solicitud..."
                />
              </div>

              <div className="bp-new-request__submit-actions">
                <Button
                  type="button"
                  variant="dashed"
                  size="xs"
                  onClick={() => navigate('/benefit-process/list')}
                  disabled={isSubmitting}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  variant="dashed"
                  size="xs"
                  disabled={
                    isSubmitting ||
                    !connectionStatus ||
                    Boolean(connectionStatus.activeRequestNumber)
                  }
                  leftIcon={<Send size={14} />}
                >
                  {isSubmitting
                    ? 'Enviando solicitud...'
                    : 'Registrar Solicitud de Beneficio'}
                </Button>
              </div>
            </div>
          </section>
        </form>
      </div>
    </PageLayout>
  );
};
