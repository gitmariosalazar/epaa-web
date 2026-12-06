import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  FileText,
  ShieldCheck,
  Zap
} from 'lucide-react';
import type {
  SuspensionConnectionStatusResponseDto,
  SuspensionHistoryEntryResponseDto,
  SuspensionRequirementResponseDto,
  SuspensionType
} from '../../domain/dto/suspension-process.dto';
import { useSuspensionProcessContext } from '../context/SuspensionProcessContext';
import { useSuspensionConnectionLookup } from '../hooks/useSuspensionConnectionLookup';
import { SUSPENSION_TYPE_CONFIG } from '../config/suspensionProcessConfig';
import { SuspensionConnectionSelector } from '../components/SuspensionConnectionSelector';
import { SuspensionDocumentUploadCard } from '../components/SuspensionDocumentUploadCard';
import { SuspensionTypeBadge } from '../components/SuspensionStatusBadge';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';
import '../styles/SuspensionProcess.css';
import '../styles/DirectSuspensionPage.css';

type DirectStep = 1 | 2;

export const DirectSuspensionPage: React.FC = () => {
  const navigate = useNavigate();
  const { getRequirementsUseCase, executeDirectSuspensionUseCase } =
    useSuspensionProcessContext();

  const [step, setStep] = useState<DirectStep>(1);
  const [suspensionType, setSuspensionType] =
    useState<SuspensionType>('TEMPORAL');
  const [reason, setReason] = useState('');
  const [procedureNumber, setProcedureNumber] = useState('');
  const [observations, setObservations] = useState('');

  const [requirements, setRequirements] = useState<
    SuspensionRequirementResponseDto[]
  >([]);
  const [loadingRequirements, setLoadingRequirements] = useState(true);
  const [filesByCode, setFilesByCode] = useState<Record<string, File>>({});

  const [isExecuting, setIsExecuting] = useState(false);
  const [result, setResult] =
    useState<SuspensionHistoryEntryResponseDto | null>(null);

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
    selectConnectionOption,
    resetConnectionLookup
  } = useSuspensionConnectionLookup({
    onConnectionResolved: handleConnectionResolved
  });

  useEffect(() => {
    let cancelled = false;
    getRequirementsUseCase
      .execute()
      .then((list) => {
        if (!cancelled) setRequirements(list);
      })
      .catch(() => {
        if (!cancelled) setRequirements([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingRequirements(false);
      });
    return () => {
      cancelled = true;
    };
  }, [getRequirementsUseCase]);

  const canGoStep2 = Boolean(
    connStatus &&
    !connStatus.activeRequestNumber &&
    reason.trim().length >= 5 &&
    (suspensionType === 'TEMPORAL'
      ? connStatus.canSuspendTemporarily
      : connStatus.canSuspendDefinitively)
  );

  const docProgress = useMemo(() => {
    const mandatory = requirements.filter((r) => r.isMandatory);
    const missingMandatory = mandatory.filter(
      (r) => !filesByCode[r.documentTypeCode]
    );
    const totalCount =
      mandatory.length > 0 ? mandatory.length : requirements.length;
    const uploadedMandatory = mandatory.length - missingMandatory.length;
    const uploadedTotal = requirements.filter((r) =>
      Boolean(filesByCode[r.documentTypeCode])
    ).length;
    const isComplete =
      !loadingRequirements &&
      requirements.length > 0 &&
      (mandatory.length > 0
        ? missingMandatory.length === 0
        : uploadedTotal === requirements.length);

    return {
      mandatoryCount: mandatory.length,
      uploadedMandatory,
      uploadedTotal,
      totalRequirements: requirements.length,
      missingMandatory,
      progressValue: mandatory.length > 0 ? uploadedMandatory : uploadedTotal,
      progressMax: Math.max(totalCount, 1),
      isComplete
    };
  }, [requirements, filesByCode, loadingRequirements]);

  const handleFileChange = (docCode: string, file: File | null) => {
    setFilesByCode((prev) => {
      const next = { ...prev };
      if (file) next[docCode] = file;
      else delete next[docCode];
      return next;
    });
  };

  const handleExecute = async () => {
    if (!connStatus || !canGoStep2) return;

    if (!docProgress.isComplete) {
      MessageToastCustom(
        'warning',
        `Faltan documentos obligatorios: ${docProgress.missingMandatory
          .map((r) => r.documentTypeName)
          .join(', ')}.`,
        'Expediente incompleto'
      );
      return;
    }

    const orderedEntries = requirements
      .filter((req) => Boolean(filesByCode[req.documentTypeCode]))
      .map((req) => ({
        code: req.documentTypeCode,
        file: filesByCode[req.documentTypeCode]
      }));

    setIsExecuting(true);
    try {
      const entry = await executeDirectSuspensionUseCase.execute({
        connectionId: connStatus.connectionId,
        suspensionType,
        reason: reason.trim(),
        procedureNumber: procedureNumber.trim() || undefined,
        observations: observations.trim() || undefined,
        files: orderedEntries.map((item) => item.file),
        documentTypeCodes: orderedEntries.map((item) => item.code)
      });
      setResult(entry);
      MessageToastCustom(
        'success',
        `Suspensión ${suspensionType} aplicada en acometida ${entry.connectionId} (${entry.newStateName}).`,
        'Suspensión ejecutada'
      );
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractSuspensionProcessErrorMessage(
          err,
          'No se pudo ejecutar la suspensión directa.'
        ),
        'Error al suspender'
      );
    } finally {
      setIsExecuting(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    resetConnectionLookup();
    setSuspensionType('TEMPORAL');
    setReason('');
    setProcedureNumber('');
    setObservations('');
    setFilesByCode({});
    setStep(1);
  };

  const typeCfg = SUSPENSION_TYPE_CONFIG[suspensionType];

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
              <Zap size={22} />
            </div>
            <div>
              <h1 className="sp-header__title">
                Suspensión Directa de Acometida (Ventanilla / Administración)
              </h1>
              <p className="sp-header__subtitle">
                Invoca atómicamente{' '}
                <code>public.fn_suspender_servicio_acometida</code> con
                expediente documental completo en Catastro, Kardex y Legacy
              </p>
            </div>
          </div>
        </header>

        {result ? (
          <section className="sp-card">
            <div className="sp-card__body sp-stack">
              <div className="sp-alert sp-alert--success">
                <div className="sp-alert__content">
                  <CheckCircle2 size={20} />
                  <div>
                    <strong>Suspensión aplicada con éxito:</strong> Acometida{' '}
                    <strong>{result.connectionId}</strong> pasó a estado{' '}
                    <strong>{result.newStateName}</strong> (Historial #
                    {result.historyId}).
                  </div>
                </div>
              </div>
              <div className="sp-header__actions">
                <Button
                  size="xs"
                  variant="dashed"
                  onClick={() => navigate('/suspension-process/kardex')}
                >
                  Ver Kardex de Suspensiones
                </Button>
                <Button size="xs" variant="dashed" onClick={handleReset}>
                  Nueva suspensión directa
                </Button>
              </div>
            </div>
          </section>
        ) : (
          <>
            {/* Stepper de 2 pasos */}
            <div className="sp-direct__wizard-steps">
              <div
                className={`sp-direct__wizard-step ${step === 1 ? 'is-active' : 'is-done'
                  }`}
              >
                <span className="sp-direct__wizard-num">
                  {step > 1 ? <Check size={13} /> : '1'}
                </span>
                <span>1. Acometida, Modalidad y Motivo</span>
              </div>
              <div
                className={`sp-direct__wizard-step ${step === 2 ? 'is-active' : ''
                  }`}
              >
                <span className="sp-direct__wizard-num">2</span>
                <span>2. Documentos Requeridos y Confirmación</span>
              </div>
            </div>

            {step === 1 && (
              <>
                <section className="sp-card">
                  <SuspensionConnectionSelector
                    title="1. Consultar y Seleccionar Acometida"
                    query={connectionQuery}
                    onQueryChange={setConnectionQuery}
                    onSearch={() => void searchConnections()}
                    isSearching={searching}
                    matchedConnections={matchedConnections}
                    selectedConnectionStatus={connStatus}
                    isLoadingSelectedStatus={isLoadingSelectedStatus}
                    onSelectConnection={(id) => void selectConnectionOption(id)}
                  />
                </section>

                {connStatus && (
                  <section className="sp-card">
                    <div className="sp-card__header">
                      <div className="sp-card__header-left">
                        <Zap size={16} />
                        <h2 className="sp-card__title">
                          Modalidad y Fundamento de la Suspensión
                        </h2>
                      </div>
                    </div>
                    <div className="sp-card__body sp-stack">
                      <div className="sp-modality-grid">
                        {(['TEMPORAL', 'DEFINITIVA'] as const).map(
                          (typeKey) => {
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
                                className={`sp-modality-card ${typeKey === 'TEMPORAL'
                                    ? 'is-temporal'
                                    : 'is-definitiva'
                                  } ${selected ? 'is-selected' : ''}`}
                                onClick={() => setSuspensionType(typeKey)}
                              >
                                <div className="sp-modality-card__title">
                                  <span>{cfg.label}</span>
                                  <SuspensionTypeBadge type={typeKey} />
                                </div>
                                <span className="sp-modality-card__desc">
                                  {cfg.summary}
                                </span>
                              </button>
                            );
                          }
                        )}
                      </div>

                      <div className="sp-form-grid">
                        <Input
                          label="N° Trámite / Resolución (opcional)"
                          size="small"
                          leftIcon={<FileText size={14} />}
                          value={procedureNumber}
                          onChange={(e) => setProcedureNumber(e.target.value)}
                          placeholder="Ej. RES-GER-2026-0045"
                        />
                      </div>

                      <div>
                        <label className="sp-field-label">
                          Motivo de la suspensión (obligatorio, mín. 5
                          caracteres) *
                        </label>
                        <textarea
                          className="sp-textarea"
                          rows={3}
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="Detalle el fundamento administrativo o solicitud del titular..."
                        />
                      </div>

                      <div>
                        <label className="sp-field-label">
                          Observaciones técnicas (opcional)
                        </label>
                        <textarea
                          className="sp-textarea"
                          rows={2}
                          value={observations}
                          onChange={(e) => setObservations(e.target.value)}
                          placeholder="Lectura de corte, número de sello, retiro de medidor..."
                        />
                      </div>

                      <div className="sp-modal-footer sp-modal-footer--end">
                        <Button
                          size="xs"
                          variant="dashed"
                          disabled={!canGoStep2}
                          onClick={() => setStep(2)}
                          rightIcon={<ArrowRight size={14} />}
                        >
                          Continuar a Documentos y Confirmación
                        </Button>
                      </div>
                    </div>
                  </section>
                )}
              </>
            )}

            {step === 2 && connStatus && (
              <>
                <section className="sp-card">
                  <div className="sp-card__header">
                    <div className="sp-card__header-left">
                      <ShieldCheck size={16} />
                      <h2 className="sp-card__title">
                        Resumen de Suspensión Directa
                      </h2>
                    </div>
                    <SuspensionTypeBadge type={suspensionType} />
                  </div>
                  <div className="sp-card__body sp-stack">
                    <div className="sp-info-grid">
                      <div className="sp-info-item">
                        <span className="sp-info-item__label">Acometida</span>
                        <span className="sp-info-item__value">
                          {connStatus.connectionId} (Clave:{' '}
                          {connStatus.cadastralKey})
                        </span>
                      </div>
                      <div className="sp-info-item">
                        <span className="sp-info-item__label">Titular</span>
                        <span className="sp-info-item__value">
                          {connStatus.clientName} ({connStatus.clientId})
                        </span>
                      </div>
                      <div className="sp-info-item">
                        <span className="sp-info-item__label">
                          Transición de estado
                        </span>
                        <span className="sp-info-item__value">
                          {connStatus.currentStateName} →{' '}
                          {typeCfg.targetStateName}
                        </span>
                      </div>
                      {procedureNumber.trim() && (
                        <div className="sp-info-item">
                          <span className="sp-info-item__label">
                            N° Resolución / Trámite
                          </span>
                          <span className="sp-info-item__value">
                            {procedureNumber.trim()}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="sp-resubmit-card">
                      <span className="sp-info-item__label">
                        Motivo declarado
                      </span>
                      <span className="sp-direct__reason-text">
                        {reason.trim()}
                      </span>
                    </div>

                    <div className="sp-alert sp-alert--danger">
                      <div className="sp-alert__content">
                        <AlertTriangle size={16} />
                        <span>
                          Esta operación aplica inmediatamente el cambio de
                          estado en <code>public.acometida</code>, registra el
                          Kardex en{' '}
                          <code>acometidas.acometida_estado_historial</code> y
                          sincroniza el corte en el sistema Legacy.
                        </span>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="sp-card">
                  <div className="sp-card__header">
                    <div className="sp-card__header-left">
                      <FileText size={16} />
                      <h2 className="sp-card__title">
                        2. Documentos Requeridos ({requirements.length})
                      </h2>
                    </div>
                    <span className="sp-pill sp-pill--neutral">
                      Expediente obligatorio
                    </span>
                  </div>
                  <div className="sp-card__body sp-stack">
                    {loadingRequirements ? (
                      <div className="sp-empty-box">
                        Cargando requisitos documentales...
                      </div>
                    ) : requirements.length === 0 ? (
                      <div className="sp-empty-box">
                        No se encontraron requisitos configurados.
                      </div>
                    ) : (
                      <>
                        <div
                          className={`sp-direct__docs-progress ${docProgress.isComplete
                              ? 'sp-direct__docs-progress--complete'
                              : ''
                            }`}
                        >
                          <div className="sp-direct__docs-progress-head">
                            <span className="sp-direct__docs-progress-label">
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
                            <span className="sp-direct__docs-progress-status">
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
                            className="sp-direct__docs-progress-bar"
                            value={docProgress.progressValue}
                            max={docProgress.progressMax}
                            aria-label="Progreso de carga de documentos obligatorios"
                          />
                        </div>

                        <div className="sp-direct__docs-list">
                          {requirements.map((req, index) => (
                            <SuspensionDocumentUploadCard
                              key={req.requirementId}
                              requirement={req}
                              index={index}
                              file={filesByCode[req.documentTypeCode]}
                              disabled={isExecuting}
                              onSelectFile={(file) =>
                                handleFileChange(req.documentTypeCode, file)
                              }
                              onRemoveFile={() =>
                                handleFileChange(req.documentTypeCode, null)
                              }
                            />
                          ))}
                        </div>
                      </>
                    )}

                    <div className="sp-modal-footer">
                      <Button
                        size="xs"
                        variant="dashed"
                        disabled={isExecuting}
                        onClick={() => setStep(1)}
                        leftIcon={<ArrowLeft size={14} />}
                      >
                        Paso anterior
                      </Button>
                      <Button
                        size="xs"
                        variant="dashed"
                        isLoading={isExecuting}
                        disabled={isExecuting || !docProgress.isComplete}
                        onClick={() => void handleExecute()}
                        leftIcon={<Zap size={14} />}
                      >
                        Confirmar y Ejecutar Suspensión {suspensionType}
                      </Button>
                    </div>
                  </div>
                </section>
              </>
            )}
          </>
        )}
      </div>
    </PageLayout>
  );
};
