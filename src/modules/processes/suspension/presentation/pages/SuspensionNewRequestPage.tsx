import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { Select } from '@/shared/presentation/components/Input/Select';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import type { DocumentUploadCardLabels } from '@/shared/presentation/components/DocumentUploadCard';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Send,
  ShieldCheck,
  Upload,
  XCircle
} from 'lucide-react';
import type {
  SubmitSuspensionResponseDto,
  SuspensionConnectionStatusResponseDto,
  SuspensionPersonType,
  SuspensionRequirementResponseDto,
  SuspensionType
} from '../../domain/dto/suspension-process.dto';
import { useSuspensionProcessContext } from '../context/SuspensionProcessContext';
import { useSuspensionConnectionLookup } from '../hooks/useSuspensionConnectionLookup';
import {
  INITIAL_MANDATORY_SUSPENSION_DOC_CODES,
  SUSPENSION_TYPE_CONFIG
} from '../config/suspensionProcessConfig';
import { SuspensionConnectionSelector } from '../components/SuspensionConnectionSelector';
import { SuspensionDocumentUploadCard } from '../components/SuspensionDocumentUploadCard';
import { SuspensionTypeBadge } from '../components/SuspensionStatusBadge';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';
import '../styles/SuspensionProcess.css';

type WizardStep = 1 | 2 | 3 | 4;

const SUSPENSION_UPLOAD_CARD_LABELS: DocumentUploadCardLabels = {
  mandatoryBadge: 'Obligatorio al ingreso',
  optionalBadge: 'Opcional al ingreso / Pago $25.00'
};

export const SuspensionNewRequestPage: React.FC = () => {
  const navigate = useNavigate();
  const { getRequirementsUseCase, submitRequestUseCase } =
    useSuspensionProcessContext();

  const [step, setStep] = useState<WizardStep>(1);

  // Step 2: Modalidad Temporal / Definitiva y motivo
  const [suspensionType, setSuspensionType] =
    useState<SuspensionType>('TEMPORAL');
  const [personType, setPersonType] = useState<SuspensionPersonType>('NATURAL');
  const [reason, setReason] = useState('');
  const [address, setAddress] = useState('');
  const [observation, setObservation] = useState('');

  // Step 1: Búsqueda y selección de acometida (SRP/DIP vía hook dedicado)
  const handleConnectionResolved = useCallback(
    (found: SuspensionConnectionStatusResponseDto) => {
      if (!found.canSuspendTemporarily && found.canSuspendDefinitively) {
        setSuspensionType('DEFINITIVA');
      } else {
        setSuspensionType('TEMPORAL');
      }
    },
    []
  );

  const {
    connectionQuery,
    setConnectionQuery,
    matchedConnections,
    connectionStatus: connStatus,
    isSearching: searching,
    isLoadingSelectedStatus,
    searchConnections,
    selectConnectionOption
  } = useSuspensionConnectionLookup({
    onConnectionResolved: handleConnectionResolved
  });

  // Step 3: Requisitos (excluye EVIDENCIA_SUSPENSION de campo al momento de ingresar)
  const [requirements, setRequirements] = useState<
    SuspensionRequirementResponseDto[]
  >([]);
  const [loadingReqs, setLoadingReqs] = useState(true);
  const [filesByCode, setFilesByCode] = useState<Record<string, File>>({});

  // Step 4: Envío
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdResult, setCreatedResult] =
    useState<SubmitSuspensionResponseDto | null>(null);

  useEffect(() => {
    let cancelled = false;
    getRequirementsUseCase
      .execute()
      .then((list) => {
        if (!cancelled) {
          // Excluimos evidencia de campo (ID 9) y comprobante de tasa $25.00 (ID 25),
          // que se cargan únicamente en sus respectivas etapas (PAGO_PENDIENTE y campo).
          setRequirements(
            list.filter(
              (r) =>
                r.documentTypeCode !== 'EVIDENCIA_SUSPENSION' &&
                r.documentTypeCode !== 'COMPROBANTE_TASA_SUSPENSION'
            )
          );
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          MessageToastCustom(
            'error',
            extractSuspensionProcessErrorMessage(
              err,
              'No se pudieron cargar los requisitos de suspensión.'
            ),
            'Error cargando requisitos'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingReqs(false);
      });
    return () => {
      cancelled = true;
    };
  }, [getRequirementsUseCase]);

  const canChooseSelectedType = Boolean(
    connStatus &&
    !connStatus.activeRequestNumber &&
    (suspensionType === 'TEMPORAL'
      ? connStatus.canSuspendTemporarily
      : connStatus.canSuspendDefinitively)
  );

  const uploadedEntries = useMemo(
    () =>
      Object.entries(filesByCode).map(([code, file]) => ({
        documentTypeCode: code,
        file
      })),
    [filesByCode]
  );

  const missingInitialMandatory = useMemo(
    () =>
      requirements.filter(
        (req) =>
          INITIAL_MANDATORY_SUSPENSION_DOC_CODES.includes(
            req.documentTypeCode
          ) && !filesByCode[req.documentTypeCode]
      ),
    [requirements, filesByCode]
  );

  const allInitialMandatoryUploaded =
    requirements.length > 0 && missingInitialMandatory.length === 0;

  const handleAttachFile = useCallback(
    (documentTypeCode: string, file: File) => {
      setFilesByCode((prev) => ({
        ...prev,
        [documentTypeCode]: file
      }));
    },
    []
  );

  const handleRemoveFile = useCallback((documentTypeCode: string) => {
    setFilesByCode((prev) => {
      const next = { ...prev };
      delete next[documentTypeCode];
      return next;
    });
  }, []);

  const handleSubmit = async () => {
    if (!connStatus || !canChooseSelectedType || !allInitialMandatoryUploaded) {
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await submitRequestUseCase.execute({
        connectionId: connStatus.connectionId,
        suspensionType,
        reason: reason.trim(),
        personType,
        address: address.trim() || undefined,
        cadastralKey: connStatus.cadastralKey || undefined,
        channelCode: 'VENTANILLA_PRESENCIAL',
        observation: observation.trim() || undefined,
        files: uploadedEntries.map((e) => e.file),
        documentTypeCodes: uploadedEntries.map((e) => e.documentTypeCode)
      });
      setCreatedResult(res);
      MessageToastCustom(
        'success',
        `¡Solicitud ${res.requestNumber} registrada y enviada a revisión documental!`,
        'Solicitud creada'
      );
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractSuspensionProcessErrorMessage(
          err,
          'No se pudo registrar la solicitud de suspensión.'
        ),
        'Error al enviar'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (createdResult) {
    return (
      <PageLayout>
        <div className="sp-page">
          <section className="sp-card">
            <div className="sp-card__body sp-stack">
              <div className="sp-alert sp-alert--success">
                <div className="sp-alert__content">
                  <CheckCircle2 size={20} />
                  <div>
                    <strong>
                      ¡Solicitud {createdResult.requestNumber} registrada con
                      éxito!
                    </strong>{' '}
                    Expediente enviado a revisión con{' '}
                    <strong>{createdResult.linkedDocumentsCount}</strong>{' '}
                    documento(s).
                  </div>
                </div>
              </div>
              <div className="sp-info-grid">
                <div className="sp-info-item">
                  <span className="sp-info-item__label">N° Solicitud</span>
                  <span className="sp-info-item__value">
                    {createdResult.requestNumber}
                  </span>
                </div>
                <div className="sp-info-item">
                  <span className="sp-info-item__label">Acometida</span>
                  <span className="sp-info-item__value">
                    {createdResult.connectionId}
                  </span>
                </div>
                <div className="sp-info-item">
                  <span className="sp-info-item__label">Modalidad</span>
                  <span className="sp-info-item__value">
                    <SuspensionTypeBadge type={createdResult.suspensionType} />
                  </span>
                </div>
              </div>
              <div className="sp-header__actions">
                <Button
                  size="xs"
                  variant="dashed"
                  onClick={() =>
                    navigate(
                      `/suspension-process/requests/${createdResult.requestId}`
                    )
                  }
                >
                  Gestionar solicitud
                </Button>
                <Button
                  size="xs"
                  variant="dashed"
                  onClick={() => navigate('/suspension-process/list')}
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
      <div className="sp-page">
        <header className="sp-header">
          <div className="sp-header__left">
            <Button
              size="xs"
              variant="dashed"
              onClick={() => navigate('/suspension-process/list')}
              leftIcon={<ArrowLeft size={14} />}
            >
              Volver
            </Button>
            <div className="sp-header__icon">
              <XCircle size={22} />
            </div>
            <div>
              <h1 className="sp-header__title">
                Nueva Solicitud de Suspensión (Ventanilla)
              </h1>
              <p className="sp-header__subtitle">
                Registre una solicitud formal de Suspensión Temporal o
                Definitiva (Trámite 7)
              </p>
            </div>
          </div>
        </header>

        <div className="sp-wizard-steps">
          {[
            { num: 1 as WizardStep, label: '1. Buscar Acometida' },
            { num: 2 as WizardStep, label: '2. Modalidad y Motivo' },
            { num: 3 as WizardStep, label: '3. Subir Requisitos' },
            { num: 4 as WizardStep, label: '4. Confirmar y Enviar' }
          ].map((s) => (
            <div
              key={s.num}
              className={`sp-wizard-step ${step === s.num ? 'is-active' : step > s.num ? 'is-done' : ''
                }`}
            >
              {s.label}
            </div>
          ))}
        </div>

        {/* STEP 1 */}
        {step === 1 && (
          <section className="sp-card">
            <SuspensionConnectionSelector
              title="Paso 1: Identificar la Acometida"
              query={connectionQuery}
              onQueryChange={setConnectionQuery}
              onSearch={() => void searchConnections()}
              isSearching={searching}
              matchedConnections={matchedConnections}
              selectedConnectionStatus={connStatus}
              isLoadingSelectedStatus={isLoadingSelectedStatus}
              onSelectConnection={(connectionId) =>
                void selectConnectionOption(connectionId)
              }
              footer={
                <div className="sp-modal-footer sp-modal-footer--end">
                  <Button
                    size="xs"
                    variant="dashed"
                    disabled={
                      !connStatus ||
                      Boolean(connStatus.activeRequestNumber) ||
                      (!connStatus.canSuspendTemporarily &&
                        !connStatus.canSuspendDefinitively)
                    }
                    onClick={() => setStep(2)}
                    rightIcon={<ArrowRight size={14} />}
                  >
                    Continuar al Paso 2
                  </Button>
                </div>
              }
            />
          </section>
        )}

        {/* STEP 2 */}
        {step === 2 && connStatus && (
          <section className="sp-card">
            <div className="sp-card__header">
              <div className="sp-card__header-left">
                <XCircle size={16} />
                <h2 className="sp-card__title">
                  Paso 2: Seleccionar Modalidad (Temporal o Definitiva) y Motivo
                </h2>
              </div>
            </div>
            <div className="sp-card__body sp-stack">
              <div className="sp-modality-grid">
                {(['TEMPORAL', 'DEFINITIVA'] as const).map((typeKey) => {
                  const cfg = SUSPENSION_TYPE_CONFIG[typeKey];
                  const allowed =
                    typeKey === 'TEMPORAL'
                      ? connStatus.canSuspendTemporarily
                      : connStatus.canSuspendDefinitively;
                  const selected = suspensionType === typeKey;
                  return (
                    <button
                      key={typeKey}
                      type="button"
                      disabled={!allowed}
                      className={`sp-modality-card ${typeKey === 'TEMPORAL' ? 'is-temporal' : 'is-definitiva'
                        } ${selected ? 'is-selected' : ''}`}
                      onClick={() => setSuspensionType(typeKey)}
                    >
                      <div className="sp-modality-card__title">
                        <span>{cfg.label}</span>
                        {selected && (
                          <CheckCircle2 size={16} color={cfg.color} />
                        )}
                      </div>
                      <span className="sp-modality-card__desc">
                        {cfg.summary}
                      </span>
                      <ul className="sp-modality-card__bullets">
                        <li>
                          Estado destino:{' '}
                          <strong>
                            {cfg.targetStateId}: {cfg.targetStateName}
                          </strong>
                        </li>
                        <li>{cfg.billingRule}</li>
                        <li>{cfg.readingRule}</li>
                      </ul>
                    </button>
                  );
                })}
              </div>

              <div className="sp-form-grid">
                <Select
                  label="Tipo de Persona *"
                  size="small"
                  value={personType}
                  onChange={(e) =>
                    setPersonType(e.target.value as SuspensionPersonType)
                  }
                >
                  <option value="NATURAL">Persona Natural</option>
                  <option value="JURIDICA">Persona Jurídica</option>
                </Select>
                <Input
                  label="Dirección del predio (opcional)"
                  size="small"
                  leftIcon={<MapPin size={14} />}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={connStatus.address || 'Dirección del predio'}
                />
              </div>

              <div>
                <label className="sp-field-label">
                  Motivo de la suspensión (obligatorio, mín. 5 caracteres) *
                </label>
                <textarea
                  className="sp-textarea"
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={
                    suspensionType === 'TEMPORAL'
                      ? 'Ej. Viaje prolongado al exterior / inmueble desocupado temporalmente...'
                      : 'Ej. Demolición de edificación / unificación de predios / retiro definitivo...'
                  }
                />
              </div>

              <div>
                <label className="sp-field-label">
                  Observaciones de ventanilla (opcional)
                </label>
                <textarea
                  className="sp-textarea"
                  rows={2}
                  value={observation}
                  onChange={(e) => setObservation(e.target.value)}
                  placeholder="Notas adicionales para revisión documental o cuadrilla..."
                />
              </div>

              <div className="sp-modal-footer">
                <Button
                  size="xs"
                  variant="dashed"
                  onClick={() => setStep(1)}
                  leftIcon={<ArrowLeft size={14} />}
                >
                  Paso anterior
                </Button>
                <Button
                  size="xs"
                  variant="dashed"
                  disabled={!canChooseSelectedType || reason.trim().length < 5}
                  onClick={() => setStep(3)}
                  rightIcon={<ArrowRight size={14} />}
                >
                  Continuar a requisitos
                </Button>
              </div>
            </div>
          </section>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <section className="sp-card">
            <div className="sp-card__header">
              <div className="sp-card__header-left">
                <Upload size={16} />
                <h2 className="sp-card__title">
                  Paso 3: Adjuntar Documentos del Trámite
                </h2>
              </div>
              <span
                className={`sp-pill ${allInitialMandatoryUploaded
                    ? 'sp-pill--success'
                    : 'sp-pill--warn'
                  }`}
              >
                Adjuntados: {uploadedEntries.length} / {requirements.length}
              </span>
            </div>
            <div className="sp-card__body sp-stack">
              <div className="sp-alert sp-alert--info">
                <div className="sp-alert__content">
                  <ShieldCheck size={16} />
                  <span>
                    Adjunte los{' '}
                    <strong>3 documentos obligatorios iniciales</strong>. El
                    comprobante de pago de la tasa administrativa (
                    <strong>$25.00</strong>) se carga únicamente después de
                    autorizar la solicitud y emitir la orden de pago (
                    <code>PAGO_PENDIENTE</code>).
                  </span>
                </div>
              </div>

              {!loadingReqs && missingInitialMandatory.length > 0 && (
                <div className="sp-alert sp-alert--warning">
                  <div className="sp-alert__content">
                    <AlertTriangle size={16} />
                    <span>
                      Requisitos obligatorios pendientes para ingresar:{' '}
                      <strong>
                        {missingInitialMandatory
                          .map((r) => r.documentTypeName)
                          .join(', ')}
                      </strong>
                      .
                    </span>
                  </div>
                </div>
              )}

              {loadingReqs ? (
                <div className="sp-empty-box">Cargando requisitos...</div>
              ) : (
                <div className="sp-doc-list">
                  {requirements.map((req, index) => (
                    <SuspensionDocumentUploadCard
                      key={req.requirementId}
                      requirement={req}
                      index={index}
                      stepNumber={req.order > 0 ? req.order : index + 1}
                      isMandatoryOverride={INITIAL_MANDATORY_SUSPENSION_DOC_CODES.includes(
                        req.documentTypeCode
                      )}
                      accent={suspensionType === 'TEMPORAL' ? 'amber' : 'red'}
                      file={filesByCode[req.documentTypeCode]}
                      disabled={isSubmitting}
                      labels={SUSPENSION_UPLOAD_CARD_LABELS}
                      onSelectFile={(file) =>
                        handleAttachFile(req.documentTypeCode, file)
                      }
                      onRemoveFile={() => handleRemoveFile(req.documentTypeCode)}
                    />
                  ))}
                </div>
              )}

              <div className="sp-modal-footer">
                <Button
                  size="xs"
                  variant="dashed"
                  onClick={() => setStep(2)}
                  leftIcon={<ArrowLeft size={14} />}
                >
                  Paso anterior
                </Button>
                <Button
                  size="xs"
                  variant="dashed"
                  disabled={!allInitialMandatoryUploaded}
                  onClick={() => setStep(4)}
                  rightIcon={<ArrowRight size={14} />}
                >
                  Revisar resumen
                </Button>
              </div>
            </div>
          </section>
        )}

        {/* STEP 4 */}
        {step === 4 && connStatus && (
          <section className="sp-card">
            <div className="sp-card__header">
              <div className="sp-card__header-left">
                <ShieldCheck size={16} />
                <h2 className="sp-card__title">
                  Paso 4: Confirmar y Enviar Solicitud
                </h2>
              </div>
            </div>
            <div className="sp-card__body sp-stack">
              <div className="sp-info-grid">
                <div className="sp-info-item">
                  <span className="sp-info-item__label">Acometida</span>
                  <span className="sp-info-item__value">
                    {connStatus.connectionId}
                  </span>
                </div>
                <div className="sp-info-item">
                  <span className="sp-info-item__label">Titular</span>
                  <span className="sp-info-item__value">
                    {connStatus.clientName} ({connStatus.clientId})
                  </span>
                </div>
                <div className="sp-info-item">
                  <span className="sp-info-item__label">Modalidad</span>
                  <span className="sp-info-item__value">
                    <SuspensionTypeBadge type={suspensionType} />
                  </span>
                </div>
                <div className="sp-info-item">
                  <span className="sp-info-item__label">Archivos adjuntos</span>
                  <span className="sp-info-item__value">
                    {uploadedEntries.length} documento(s)
                  </span>
                </div>
              </div>

              <div className="sp-resubmit-card">
                <span className="sp-info-item__label">Motivo declarado</span>
                <span style={{ fontSize: '0.86rem' }}>{reason.trim()}</span>
              </div>

              <div className="sp-modal-footer">
                <Button
                  size="xs"
                  variant="dashed"
                  onClick={() => setStep(3)}
                  leftIcon={<ArrowLeft size={14} />}
                >
                  Volver a requisitos
                </Button>
                <Button
                  size="xs"
                  variant="dashed"
                  isLoading={isSubmitting}
                  onClick={() => void handleSubmit()}
                  leftIcon={<Send size={14} />}
                >
                  Registrar y enviar solicitud
                </Button>
              </div>
            </div>
          </section>
        )}
      </div>
    </PageLayout>
  );
};
