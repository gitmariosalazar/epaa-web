import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import {
  Accessibility,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  FileText,
  Heart,
  ShieldCheck,
  Zap
} from 'lucide-react';
import type {
  BenefitConnectionStatusResponseDto,
  BenefitRecordResponseDto,
  BenefitRequirementResponseDto,
  BenefitType
} from '../../domain/dto/benefit-process.dto';
import { useBenefitProcessContext } from '../context/BenefitProcessContext';
import { useBenefitConnectionLookup } from '../hooks/useBenefitConnectionLookup';
import { BENEFIT_TYPE_CONFIG } from '../config/benefitProcessConfig';
import { BenefitConnectionSelector } from '../components/BenefitConnectionSelector';
import { BenefitDocumentUploadCard } from '../components/BenefitDocumentUploadCard';
import { extractBenefitProcessErrorMessage } from '../../infrastructure/mappers/benefit-process-error.helper';
import '../styles/BenefitProcess.css';
import '../styles/DirectBenefitPage.css';
import { DatePicker } from '@/shared/presentation/components/DatePicker';

type DirectStep = 1 | 2;

export const DirectBenefitPage: React.FC = () => {
  const navigate = useNavigate();
  const { getRequirementsUseCase, executeDirectBenefitUseCase } =
    useBenefitProcessContext();

  const [step, setStep] = useState<DirectStep>(1);
  const [benefitType, setBenefitType] = useState<BenefitType>('TERCERA_EDAD');
  const [beneficiaryClientId, setBeneficiaryClientId] = useState('');
  const [resolutionNumber, setResolutionNumber] = useState('');
  const [conadisCard, setConadisCard] = useState('');
  const [disabilityPercentage, setDisabilityPercentage] = useState('');
  const [startDate, setStartDate] = useState('');
  const [expirationDate, setExpirationDate] = useState('');

  const [allRequirements, setAllRequirements] = useState<
    BenefitRequirementResponseDto[]
  >([]);
  const [loadingRequirements, setLoadingRequirements] = useState(true);
  const [filesByDocCode, setFilesByDocCode] = useState<Record<string, File>>(
    {}
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [appliedRecord, setAppliedRecord] =
    useState<BenefitRecordResponseDto | null>(null);

  const handleConnectionResolved = useCallback(
    (status: BenefitConnectionStatusResponseDto) => {
      setBeneficiaryClientId(status.clientId);
      setAppliedRecord(null);
    },
    []
  );

  const {
    connectionQuery,
    setConnectionQuery,
    matchedConnections,
    connectionStatus,
    isSearching,
    isLoadingSelectedStatus,
    searchConnections,
    selectConnectionOption,
    resetConnectionLookup
  } = useBenefitConnectionLookup({
    onConnectionResolved: handleConnectionResolved
  });

  useEffect(() => {
    let cancelled = false;
    getRequirementsUseCase
      .execute()
      .then((list) => {
        if (!cancelled) setAllRequirements(list);
      })
      .catch(() => {
        if (!cancelled) setAllRequirements([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingRequirements(false);
      });
    return () => {
      cancelled = true;
    };
  }, [getRequirementsUseCase]);

  const activeRequirements = useMemo(
    () => allRequirements.filter((r) => r.benefitType === benefitType),
    [allRequirements, benefitType]
  );

  const docProgress = useMemo(() => {
    const mandatory = activeRequirements.filter((r) => r.isMandatory);
    const missingMandatory = mandatory.filter(
      (r) => !filesByDocCode[r.documentTypeCode]
    );
    const totalCount =
      mandatory.length > 0 ? mandatory.length : activeRequirements.length;
    const uploadedMandatory = mandatory.length - missingMandatory.length;
    const uploadedTotal = activeRequirements.filter((r) =>
      Boolean(filesByDocCode[r.documentTypeCode])
    ).length;
    const isComplete =
      !loadingRequirements &&
      activeRequirements.length > 0 &&
      (mandatory.length > 0
        ? missingMandatory.length === 0
        : uploadedTotal === activeRequirements.length);

    return {
      mandatoryCount: mandatory.length,
      uploadedMandatory,
      uploadedTotal,
      totalRequirements: activeRequirements.length,
      missingMandatory,
      progressValue: mandatory.length > 0 ? uploadedMandatory : uploadedTotal,
      progressMax: Math.max(totalCount, 1),
      isComplete
    };
  }, [activeRequirements, filesByDocCode, loadingRequirements]);

  const handleFileChange = (docCode: string, file: File | null) => {
    setFilesByDocCode((prev) => {
      const next = { ...prev };
      if (file) next[docCode] = file;
      else delete next[docCode];
      return next;
    });
  };

  const canGoStep2 = useMemo(() => {
    if (!connectionStatus) return false;
    if (benefitType === 'DISCAPACIDAD') {
      const pct = Number(disabilityPercentage.trim());
      if (
        !conadisCard.trim() ||
        conadisCard.trim().length < 3 ||
        !disabilityPercentage.trim() ||
        !Number.isFinite(pct) ||
        pct < 1 ||
        pct > 100
      ) {
        return false;
      }
    }
    return true;
  }, [connectionStatus, benefitType, conadisCard, disabilityPercentage]);

  const handleContinueStep2 = () => {
    if (!connectionStatus) {
      MessageToastCustom(
        'warning',
        'Consulte y seleccione primero una acometida válida.',
        'Acometida requerida'
      );
      return;
    }
    if (benefitType === 'DISCAPACIDAD') {
      if (!conadisCard.trim() || conadisCard.trim().length < 3) {
        MessageToastCustom(
          'warning',
          'Ingrese el número de Carnet CONADIS / MSP.',
          'Dato requerido'
        );
        return;
      }
      const pct = Number(disabilityPercentage.trim());
      if (
        !disabilityPercentage.trim() ||
        !Number.isFinite(pct) ||
        pct < 1 ||
        pct > 100
      ) {
        MessageToastCustom(
          'warning',
          'El porcentaje de discapacidad debe estar entre 1% y 100%.',
          'Dato inválido'
        );
        return;
      }
    }
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!connectionStatus) {
      MessageToastCustom(
        'error',
        'Consulte y seleccione primero una acometida válida.',
        'Acometida requerida'
      );
      return;
    }

    if (!docProgress.isComplete) {
      MessageToastCustom(
        'error',
        `Faltan documentos obligatorios: ${docProgress.missingMandatory
          .map((m) => m.documentTypeName)
          .join(', ')}.`,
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
      const rec = await executeDirectBenefitUseCase.execute({
        connectionId: connectionStatus.connectionId,
        benefitType,
        beneficiaryClientId: beneficiaryClientId.trim() || undefined,
        resolutionNumber: resolutionNumber.trim() || undefined,
        conadisCard:
          benefitType === 'DISCAPACIDAD' ? conadisCard.trim() : undefined,
        disabilityPercentage:
          benefitType === 'DISCAPACIDAD' && disabilityPercentage.trim()
            ? Number(disabilityPercentage.trim())
            : undefined,
        startDate: startDate.trim() || undefined,
        expirationDate:
          benefitType === 'DISCAPACIDAD' && expirationDate.trim()
            ? expirationDate.trim()
            : undefined,
        files: orderedEntries.map((item) => item.file),
        documentTypeCodes: orderedEntries.map((item) => item.code)
      });

      setAppliedRecord(rec);
      MessageToastCustom(
        'success',
        `Beneficio ${rec.benefitTypeName} activado en public.acometida_beneficio para la acometida ${rec.connectionId}.`,
        'Beneficio Activado'
      );
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractBenefitProcessErrorMessage(
          err,
          'No se pudo aplicar el beneficio directo.'
        ),
        'Error al aplicar'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setAppliedRecord(null);
    resetConnectionLookup();
    setBeneficiaryClientId('');
    setResolutionNumber('');
    setConadisCard('');
    setDisabilityPercentage('');
    setStartDate('');
    setExpirationDate('');
    setFilesByDocCode({});
    setStep(1);
  };

  const typeCfg = BENEFIT_TYPE_CONFIG[benefitType];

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
              <Zap size={22} />
            </div>
            <div>
              <h1 className="op-header__title">
                Aplicación Directa de Beneficio Social
              </h1>
              <p className="op-header__subtitle">
                Inserción directa en public.acometida_beneficio vía{' '}
                <code>fn_aplicar_beneficio_acometida</code> con expediente
                documental completo
              </p>
            </div>
          </div>
        </header>

        {appliedRecord ? (
          <section className="bp-card">
            <div className="bp-card__body bp-stack">
              <div className="bp-alert bp-alert--success">
                <div className="bp-alert__content">
                  <CheckCircle2 size={20} />
                  <div>
                    <strong>Beneficio aplicado correctamente:</strong>{' '}
                    {appliedRecord.benefitTypeName} para acometida{' '}
                    <strong>{appliedRecord.connectionId}</strong> (Beneficiario:{' '}
                    {appliedRecord.clientName}).
                  </div>
                </div>
              </div>
              <div className="bp-direct__footer bp-direct__footer--end">
                <div className="bp-direct__footer-group">
                  <Button size="xs" variant="dashed" onClick={handleReset}>
                    Nueva aplicación directa
                  </Button>
                  <Button
                    size="xs"
                    variant="primary"
                    onClick={() => navigate('/benefit-process/records')}
                  >
                    Ver en Padrón Activo
                  </Button>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <>
            {/* Stepper de 2 pasos */}
            <div className="bp-direct__wizard-steps">
              <div
                className={`bp-direct__wizard-step ${
                  step === 1 ? 'is-active' : 'is-done'
                }`}
              >
                <span className="bp-direct__wizard-num">
                  {step > 1 ? <Check size={13} /> : '1'}
                </span>
                <span>1. Acometida, Modalidad y Datos</span>
              </div>
              <div
                className={`bp-direct__wizard-step ${
                  step === 2 ? 'is-active' : ''
                }`}
              >
                <span className="bp-direct__wizard-num">2</span>
                <span>2. Documentos Requeridos y Confirmación</span>
              </div>
            </div>

            <form className="bp-stack" onSubmit={(e) => void handleSubmit(e)}>
              {step === 1 && (
                <>
                  <section className="bp-card">
                    <BenefitConnectionSelector
                      title="1. Consultar y Seleccionar Acometida"
                      query={connectionQuery}
                      onQueryChange={setConnectionQuery}
                      onSearch={() => void searchConnections()}
                      isSearching={isSearching}
                      matchedConnections={matchedConnections}
                      connectionStatus={connectionStatus}
                      isLoadingSelectedStatus={isLoadingSelectedStatus}
                      onSelectConnection={(id) =>
                        void selectConnectionOption(id)
                      }
                      footer={
                        <div className="bp-type-grid">
                          {(['TERCERA_EDAD', 'DISCAPACIDAD'] as const).map(
                            (type) => {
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
                                  <span className="bp-type-option__title">
                                    {type === 'TERCERA_EDAD' ? (
                                      <Heart size={16} />
                                    ) : (
                                      <Accessibility size={16} />
                                    )}
                                    {cfg.label}
                                  </span>
                                  <span className="bp-doc-row__sub">
                                    {cfg.lawReference}
                                  </span>
                                </button>
                              );
                            }
                          )}
                        </div>
                      }
                    />
                  </section>

                  <section className="bp-card">
                    <div className="bp-card__header">
                      <div className="bp-card__header-left">
                        <Zap size={16} />
                        <h2 className="bp-card__title">Datos del Beneficio</h2>
                      </div>
                    </div>
                    <div className="bp-card__body bp-stack">
                      <div className="bp-form-grid">
                        <Input
                          label="Cédula Beneficiario"
                          value={beneficiaryClientId}
                          onChange={(e) =>
                            setBeneficiaryClientId(e.target.value)
                          }
                          placeholder="Por defecto el titular"
                          size="small"
                        />
                        <Input
                          label="N° Resolución / Trámite (opcional)"
                          value={resolutionNumber}
                          onChange={(e) => setResolutionNumber(e.target.value)}
                          placeholder="Ej. RES-EPAA-2026-0045"
                          size="small"
                        />
                        <DatePicker
                          label="Fecha inicio vigencia (opcional)"
                          value={startDate}
                          onChange={(e) => setStartDate(e)}
                          size="small"
                        />
                        {benefitType === 'DISCAPACIDAD' && (
                          <>
                            <Input
                              label="N° Carnet CONADIS / MSP *"
                              value={conadisCard}
                              onChange={(e) => setConadisCard(e.target.value)}
                              placeholder="Ej. CONADIS-10-004512"
                              size="small"
                              required
                            />
                            <Input
                              label="Porcentaje Discapacidad (%) *"
                              type="number"
                              min={1}
                              max={100}
                              value={disabilityPercentage}
                              onChange={(e) =>
                                setDisabilityPercentage(e.target.value)
                              }
                              placeholder="Ej. 50"
                              size="small"
                              required
                            />
                            <DatePicker
                              label="Fecha vencimiento carnet (opcional)"
                              value={expirationDate}
                              onChange={(e) => setExpirationDate(e)}
                              size="small"
                            />
                          </>
                        )}
                      </div>

                      <div className="bp-direct__footer bp-direct__footer--end">
                        <div className="bp-direct__footer-group">
                          <Button
                            type="button"
                            variant="dashed"
                            size="xs"
                            onClick={() => navigate('/benefit-process/list')}
                          >
                            Cancelar
                          </Button>
                          <Button
                            type="button"
                            variant="primary"
                            size="xs"
                            disabled={!canGoStep2}
                            onClick={handleContinueStep2}
                            rightIcon={<ArrowRight size={14} />}
                          >
                            Continuar a Documentos y Confirmación
                          </Button>
                        </div>
                      </div>
                    </div>
                  </section>
                </>
              )}

              {step === 2 && connectionStatus && (
                <>
                  <section className="bp-card">
                    <div className="bp-card__header">
                      <div className="bp-card__header-left">
                        <ShieldCheck size={16} />
                        <h2 className="bp-card__title">
                          Resumen de Aplicación Directa
                        </h2>
                      </div>
                      <span className="bp-pill bp-pill--neutral">
                        {typeCfg.shortLabel}
                      </span>
                    </div>
                    <div className="bp-card__body bp-stack">
                      <div className="bp-info-grid">
                        <div className="bp-info-item">
                          <span className="bp-info-item__label">Acometida</span>
                          <span className="bp-info-item__value">
                            {connectionStatus.connectionId} (Clave:{' '}
                            {connectionStatus.cadastralKey})
                          </span>
                        </div>
                        <div className="bp-info-item">
                          <span className="bp-info-item__label">
                            Titular / Beneficiario
                          </span>
                          <span className="bp-info-item__value">
                            {connectionStatus.clientName} (
                            {beneficiaryClientId.trim() ||
                              connectionStatus.clientId}
                            )
                          </span>
                        </div>
                        <div className="bp-info-item">
                          <span className="bp-info-item__label">Modalidad</span>
                          <span className="bp-info-item__value">
                            {typeCfg.label}
                          </span>
                        </div>
                        {resolutionNumber.trim() && (
                          <div className="bp-info-item">
                            <span className="bp-info-item__label">
                              N° Resolución / Trámite
                            </span>
                            <span className="bp-info-item__value">
                              {resolutionNumber.trim()}
                            </span>
                          </div>
                        )}
                        {benefitType === 'DISCAPACIDAD' && (
                          <>
                            <div className="bp-info-item">
                              <span className="bp-info-item__label">
                                Carnet CONADIS / MSP
                              </span>
                              <span className="bp-info-item__value">
                                {conadisCard.trim()}
                              </span>
                            </div>
                            <div className="bp-info-item">
                              <span className="bp-info-item__label">
                                Porcentaje Discapacidad
                              </span>
                              <span className="bp-info-item__value">
                                {disabilityPercentage.trim()}%
                              </span>
                            </div>
                          </>
                        )}
                      </div>

                      <div className="bp-alert bp-alert--warning">
                        <div className="bp-alert__content">
                          <AlertTriangle size={18} />
                          <span>
                            Por exclusión mutua (grupo{' '}
                            <code>VULNERABILIDAD</code>) y Principio de
                            Residencia Habitual (LOPAM Art. 73), cualquier
                            subsidio previo no acumulable en la acometida o en
                            otra acometida del mismo beneficiario será revocado
                            automáticamente.
                          </span>
                        </div>
                      </div>
                    </div>
                  </section>

                  <section className="bp-card">
                    <div className="bp-card__header">
                      <div className="bp-card__header-left">
                        <FileText size={16} />
                        <h2 className="bp-card__title">
                          2. Documentos Requeridos ({activeRequirements.length})
                        </h2>
                      </div>
                      <span className="bp-pill bp-pill--neutral">
                        Expediente obligatorio
                      </span>
                    </div>
                    <div className="bp-card__body bp-stack">
                      {loadingRequirements ? (
                        <div className="bp-empty-box">
                          Cargando requisitos documentales...
                        </div>
                      ) : activeRequirements.length === 0 ? (
                        <div className="bp-empty-box">
                          No se encontraron requisitos configurados para esta
                          modalidad.
                        </div>
                      ) : (
                        <>
                          <div
                            className={`bp-direct__docs-progress ${
                              docProgress.isComplete
                                ? 'bp-direct__docs-progress--complete'
                                : ''
                            }`}
                          >
                            <div className="bp-direct__docs-progress-head">
                              <span className="bp-direct__docs-progress-label">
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
                              <span className="bp-direct__docs-progress-status">
                                {docProgress.isComplete ? (
                                  <>
                                    <CheckCircle2 size={12} /> Expediente
                                    completo
                                  </>
                                ) : (
                                  `${docProgress.uploadedTotal} / ${docProgress.totalRequirements} adjuntos`
                                )}
                              </span>
                            </div>
                            <progress
                              className="bp-direct__docs-progress-bar"
                              value={docProgress.progressValue}
                              max={docProgress.progressMax}
                              aria-label="Progreso de carga de documentos obligatorios"
                            />
                          </div>

                          <div className="bp-direct__docs-list">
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
                        </>
                      )}

                      <div className="bp-direct__footer">
                        <Button
                          type="button"
                          variant="dashed"
                          size="xs"
                          onClick={() => setStep(1)}
                          disabled={isSubmitting}
                          leftIcon={<ArrowLeft size={14} />}
                        >
                          Paso anterior
                        </Button>
                        <Button
                          type="submit"
                          variant="primary"
                          size="xs"
                          isLoading={isSubmitting}
                          disabled={isSubmitting || !docProgress.isComplete}
                          leftIcon={<Zap size={14} />}
                        >
                          {isSubmitting
                            ? 'Aplicando beneficio...'
                            : 'Confirmar y Activar Beneficio'}
                        </Button>
                      </div>
                    </div>
                  </section>
                </>
              )}
            </form>
          </>
        )}
      </div>
    </PageLayout>
  );
};
