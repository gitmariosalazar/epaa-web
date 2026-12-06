import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { Select } from '@/shared/presentation/components/Input/Select';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  FileText,
  Gauge,
  Search,
  ShieldCheck,
  UserCheck,
  Zap
} from 'lucide-react';
import type {
  CurrentOwnerResponseDto,
  OwnerClientLookupResultDto,
  OwnerHistoryEntryResponseDto,
  OwnerPersonType,
  OwnerRequirementResponseDto
} from '../../domain/dto/owner-process.dto';
import { useOwnerProcessContext } from '../context/OwnerProcessContext';
import { useOwnerConnectionLookup } from '../hooks/useOwnerConnectionLookup';
import { OWNER_PERSON_TYPE_LABELS } from '../config/ownerProcessConfig';
import { OwnerConnectionSelector } from '../components/OwnerConnectionSelector';
import { OwnerDocumentUploadCard } from '../components/OwnerDocumentUploadCard';
import { OwnerKardexTimeline } from '../components/OwnerKardexTimeline';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';
import '../styles/OwnerProcess.css';
import '../styles/DirectOwnerChangePage.css';

type DirectStep = 1 | 2;

/**
 * Cambio Directo de Propietario en Ventanilla / Administración (2 Pasos).
 * Invoca atómicamente `POST /owner-process/connections/:connectionId/change-owner`
 * -> `public.fn_cambiar_propietario_acometida` con expediente documental completo.
 */
export const DirectOwnerChangePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    lookupOwnerClientUseCase,
    getRequirementsUseCase,
    executeDirectChangeUseCase,
    getHistoryByConnectionUseCase
  } = useOwnerProcessContext();

  const [step, setStep] = useState<DirectStep>(1);

  const [personType, setPersonType] = useState<OwnerPersonType>('NATURAL');
  const [newClientId, setNewClientId] = useState('');
  const [lookedUpClient, setLookedUpClient] =
    useState<OwnerClientLookupResultDto | null>(null);
  const [searchingClient, setSearchingClient] = useState(false);

  const [procedureNumber, setProcedureNumber] = useState('');
  const [supportDocument, setSupportDocument] = useState('');
  const [cutoffReading, setCutoffReading] = useState('');
  const [observation, setObservation] = useState('');

  const [requirements, setRequirements] = useState<
    OwnerRequirementResponseDto[]
  >([]);
  const [loadingRequirements, setLoadingRequirements] = useState(true);
  const [filesByCode, setFilesByCode] = useState<Record<string, File>>({});

  const [isExecuting, setIsExecuting] = useState(false);
  const [updatedHistory, setUpdatedHistory] = useState<
    OwnerHistoryEntryResponseDto[]
  >([]);
  const [lastResult, setLastResult] =
    useState<OwnerHistoryEntryResponseDto | null>(null);

  const handleOwnerResolved = useCallback(
    (owner: CurrentOwnerResponseDto) => {
      setLastResult(null);
      getHistoryByConnectionUseCase
        .execute(owner.connectionId)
        .then(setUpdatedHistory)
        .catch(() => setUpdatedHistory([]));
    },
    [getHistoryByConnectionUseCase]
  );

  const {
    connectionQuery,
    setConnectionQuery,
    matchedConnections,
    currentOwner,
    isSearching: searchingConnection,
    isLoadingSelectedOwner,
    searchConnections,
    selectConnectionOption,
    refreshSelectedOwner
  } = useOwnerConnectionLookup({
    onOwnerResolved: handleOwnerResolved
  });

  useEffect(() => {
    let cancelled = false;
    getRequirementsUseCase
      .execute(personType)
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
  }, [personType, getRequirementsUseCase]);

  const handlePersonTypeChange = (nextType: OwnerPersonType) => {
    setPersonType(nextType);
    setLookedUpClient(null);
    setFilesByCode({});
    setLoadingRequirements(true);
  };

  const handleSearchClient = async () => {
    if (!newClientId.trim()) return;
    setSearchingClient(true);
    try {
      const client = await lookupOwnerClientUseCase.execute(
        newClientId,
        personType
      );
      setLookedUpClient(client);
      if (!client) {
        MessageToastCustom(
          'warning',
          'No se encontró el cliente en el padrón con esa identificación.',
          'Cliente no encontrado'
        );
      }
    } finally {
      setSearchingClient(false);
    }
  };

  const isSameOwner = Boolean(
    currentOwner &&
    newClientId.trim() &&
    currentOwner.currentClientId.trim() === newClientId.trim()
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

  const canGoStep2 = Boolean(
    currentOwner && newClientId.trim() && !isSameOwner
  );

  const handleContinueStep2 = () => {
    if (!currentOwner || !newClientId.trim() || isSameOwner) return;
    const parsedReading =
      cutoffReading.trim() !== '' ? Number(cutoffReading) : null;
    if (
      parsedReading !== null &&
      (!Number.isFinite(parsedReading) || parsedReading < 0)
    ) {
      MessageToastCustom(
        'warning',
        'La lectura de corte debe ser mayor o igual a 0.',
        'Lectura inválida'
      );
      return;
    }
    setStep(2);
  };

  const handleExecute = async () => {
    if (!currentOwner || !newClientId.trim() || isSameOwner) return;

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

    const parsedReading =
      cutoffReading.trim() !== '' ? Number(cutoffReading) : null;
    if (
      parsedReading !== null &&
      (!Number.isFinite(parsedReading) || parsedReading < 0)
    ) {
      MessageToastCustom(
        'warning',
        'La lectura de corte debe ser mayor o igual a 0.',
        'Lectura inválida'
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
      const record = await executeDirectChangeUseCase.execute({
        connectionId: currentOwner.connectionId,
        newClientId: newClientId.trim(),
        procedureNumber: procedureNumber.trim() || undefined,
        supportDocument: supportDocument.trim() || undefined,
        cutoffReading: parsedReading,
        observation: observation.trim() || undefined,
        files: orderedEntries.map((item) => item.file),
        documentTypeCodes: orderedEntries.map((item) => item.code)
      });

      setLastResult(record);
      MessageToastCustom(
        'success',
        `Cambio de propietario ejecutado en acometida ${record.connectionId}. Nuevo titular: ${record.currentClientName}.`,
        'Traspaso completado'
      );

      const [, refreshedHistory] = await Promise.all([
        refreshSelectedOwner(currentOwner.connectionId),
        getHistoryByConnectionUseCase.execute(currentOwner.connectionId)
      ]);
      setUpdatedHistory(refreshedHistory);
      setNewClientId('');
      setLookedUpClient(null);
      setProcedureNumber('');
      setSupportDocument('');
      setCutoffReading('');
      setObservation('');
      setFilesByCode({});
      setStep(1);
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractOwnerProcessErrorMessage(
          err,
          'No se pudo ejecutar el cambio directo de propietario.'
        ),
        'Error en traspaso'
      );
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <PageLayout>
      <div className="op-page">
        <header className="op-header">
          <div className="op-header__left">
            <Button
              size="xs"
              variant="dashed"
              onClick={() => navigate('/owner-process/list')}
              leftIcon={<ArrowLeft size={14} />}
            >
              Volver
            </Button>
            <div className="op-header__icon">
              <Zap size={22} />
            </div>
            <div>
              <h1 className="op-header__title">
                Cambio Directo de Propietario (Ventanilla)
              </h1>
              <p className="op-header__subtitle">
                Transferencia atómica inmediata vía{' '}
                <code>public.fn_cambiar_propietario_acometida</code> con
                expediente documental completo en MinIO
              </p>
            </div>
          </div>
        </header>

        {lastResult && (
          <div className="op-alert op-alert--success">
            <ShieldCheck size={18} />
            <span>
              <strong>Traspaso aplicado:</strong>{' '}
              {lastResult.previousClientName} →{' '}
              <strong>{lastResult.currentClientName}</strong> en acometida{' '}
              <strong>{lastResult.connectionId}</strong>.
            </span>
          </div>
        )}

        {/* Stepper de 2 pasos */}
        <div className="op-direct__wizard-steps">
          <div
            className={`op-direct__wizard-step ${step === 1 ? 'is-active' : 'is-done'
              }`}
          >
            <span className="op-direct__wizard-num">
              {step > 1 ? <Check size={13} /> : '1'}
            </span>
            <span>1. Acometida, Nuevo Titular y Datos</span>
          </div>
          <div
            className={`op-direct__wizard-step ${step === 2 ? 'is-active' : ''
              }`}
          >
            <span className="op-direct__wizard-num">2</span>
            <span>2. Documentos Requeridos y Confirmación</span>
          </div>
        </div>

        <div className="op-detail-layout">
          <div className="op-stack">
            {step === 1 && (
              <>
                {/* 1. Buscar y seleccionar acometida */}
                <section className="op-card">
                  <OwnerConnectionSelector
                    title="1. Acometida Objetivo"
                    query={connectionQuery}
                    onQueryChange={setConnectionQuery}
                    onSearch={() => void searchConnections()}
                    isSearching={searchingConnection}
                    matchedConnections={matchedConnections}
                    currentOwner={currentOwner}
                    isLoadingSelectedOwner={isLoadingSelectedOwner}
                    onSelectConnection={(id) =>
                      void selectConnectionOption(id)
                    }
                  />
                </section>

                {/* 2. Nuevo titular y datos */}
                <section className="op-card">
                  <div className="op-card__header">
                    <div className="op-card__header-left">
                      <UserCheck size={16} />
                      <h2 className="op-card__title">
                        Nuevo Titular y Respaldo Legal
                      </h2>
                    </div>
                  </div>
                  <div className="op-card__body op-stack">
                    <div className="op-search-row">
                      <Select
                        label="Tipo Persona"
                        size="small"
                        width="180px"
                        value={personType}
                        onChange={(e) =>
                          handlePersonTypeChange(
                            e.target.value as OwnerPersonType
                          )
                        }
                      >
                        <option value="NATURAL">Natural</option>
                        <option value="JURIDICA">Jurídica</option>
                      </Select>
                      <Input
                        label="Cédula o RUC del Nuevo Titular *"
                        size="small"
                        leftIcon={<UserCheck size={14} />}
                        value={newClientId}
                        onChange={(e) => {
                          setNewClientId(e.target.value);
                          setLookedUpClient(null);
                        }}
                        placeholder="Ej. 1102548963"
                        width="25%"
                      />
                      <Button
                        size="xs"
                        variant="dashed"
                        isLoading={searchingClient}
                        onClick={() => void handleSearchClient()}
                        leftIcon={<Search size={14} />}
                      >
                        Verificar
                      </Button>
                    </div>

                    {isSameOwner && (
                      <div className="op-alert op-alert--danger">
                        <AlertTriangle size={15} />
                        <span>
                          El cliente ingresado ya es el titular actual de la
                          acometida.
                        </span>
                      </div>
                    )}

                    {lookedUpClient && !isSameOwner && (
                      <div className="op-alert op-alert--success">
                        <ShieldCheck size={15} />
                        <span>
                          Receptor verificado:{' '}
                          <strong>{lookedUpClient.fullName}</strong> (
                          {lookedUpClient.clientId})
                        </span>
                      </div>
                    )}

                    <div className="op-form-grid">
                      <Input
                        label="N° de trámite / oficio (opcional)"
                        size="small"
                        leftIcon={<FileText size={14} />}
                        value={procedureNumber}
                        onChange={(e) => setProcedureNumber(e.target.value)}
                        placeholder="Ej. TRM-2026-0098"
                      />
                      <Input
                        label="Documento de respaldo / escritura"
                        size="small"
                        leftIcon={<FileText size={14} />}
                        value={supportDocument}
                        onChange={(e) => setSupportDocument(e.target.value)}
                        placeholder="Ej. Escritura Notaría 2da / Partida 4589"
                      />
                      <Input
                        label="Lectura de corte (m³)"
                        type="number"
                        min="0"
                        step="0.01"
                        size="small"
                        leftIcon={<Gauge size={14} />}
                        value={cutoffReading}
                        onChange={(e) => setCutoffReading(e.target.value)}
                        placeholder="Ej. 145.20"
                      />
                    </div>

                    <div>
                      <label className="op-field-label">Observación</label>
                      <textarea
                        className="op-textarea"
                        rows={2}
                        value={observation}
                        onChange={(e) => setObservation(e.target.value)}
                        placeholder="Ej. Traspaso por compraventa directa verificada en ventanilla..."
                      />
                    </div>

                    <div className="op-modal-footer op-modal-footer--end">
                      <Button
                        size="xs"
                        variant="dashed"
                        disabled={!canGoStep2}
                        onClick={handleContinueStep2}
                        rightIcon={<ArrowRight size={14} />}
                      >
                        Continuar a Documentos y Confirmación
                      </Button>
                    </div>
                  </div>
                </section>
              </>
            )}

            {step === 2 && currentOwner && (
              <>
                <section className="op-card">
                  <div className="op-card__header">
                    <div className="op-card__header-left">
                      <ShieldCheck size={16} />
                      <h2 className="op-card__title">
                        Resumen del Traspaso Directo
                      </h2>
                    </div>
                    <span className="op-pill op-pill--neutral">
                      {OWNER_PERSON_TYPE_LABELS[personType]}
                    </span>
                  </div>
                  <div className="op-card__body op-stack">
                    <div className="op-owners-compare">
                      <div className="op-owner-box">
                        <span className="op-owner-box__tag">
                          Titular actual
                        </span>
                        <span className="op-owner-box__name">
                          {currentOwner.currentClientName}
                        </span>
                        <span className="op-owner-box__id">
                          ID: {currentOwner.currentClientId}
                        </span>
                      </div>
                      <ArrowRight size={20} />
                      <div className="op-owner-box op-owner-box--new">
                        <span className="op-owner-box__tag">Nuevo titular</span>
                        <span className="op-owner-box__name">
                          {lookedUpClient?.fullName || newClientId.trim()}
                        </span>
                        <span className="op-owner-box__id">
                          ID: {newClientId.trim()} (
                          {OWNER_PERSON_TYPE_LABELS[personType]})
                        </span>
                      </div>
                    </div>

                    <div className="op-info-grid">
                      <div className="op-info-item">
                        <span className="op-info-item__label">Acometida</span>
                        <span className="op-info-item__value">
                          {currentOwner.connectionId} (Clave:{' '}
                          {currentOwner.cadastralKey})
                        </span>
                      </div>
                      <div className="op-info-item">
                        <span className="op-info-item__label">
                          Lectura corte
                        </span>
                        <span className="op-info-item__value">
                          {cutoffReading.trim() ? `${cutoffReading} m³` : '—'}
                        </span>
                      </div>
                      {supportDocument.trim() && (
                        <div className="op-info-item">
                          <span className="op-info-item__label">
                            Respaldo legal
                          </span>
                          <span className="op-info-item__value">
                            {supportDocument.trim()}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </section>

                <section className="op-card">
                  <div className="op-card__header">
                    <div className="op-card__header-left">
                      <FileText size={16} />
                      <h2 className="op-card__title">
                        2. Documentos Requeridos ({requirements.length})
                      </h2>
                    </div>
                    <span className="op-pill op-pill--neutral">
                      Expediente obligatorio
                    </span>
                  </div>
                  <div className="op-card__body op-stack">
                    {loadingRequirements ? (
                      <div className="op-empty-box">
                        Cargando requisitos documentales...
                      </div>
                    ) : requirements.length === 0 ? (
                      <div className="op-empty-box">
                        No se encontraron requisitos configurados.
                      </div>
                    ) : (
                      <>
                        <div
                          className={`op-direct__docs-progress ${docProgress.isComplete
                            ? 'op-direct__docs-progress--complete'
                            : ''
                            }`}
                        >
                          <div className="op-direct__docs-progress-head">
                            <span className="op-direct__docs-progress-label">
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
                            <span className="op-direct__docs-progress-status">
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
                            className="op-direct__docs-progress-bar"
                            value={docProgress.progressValue}
                            max={docProgress.progressMax}
                            aria-label="Progreso de carga de documentos obligatorios"
                          />
                        </div>

                        <div className="op-direct__docs-list">
                          {requirements.map((req, index) => (
                            <OwnerDocumentUploadCard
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

                    <div className="op-modal-footer">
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
                        variant="primary"
                        disabled={isExecuting || !docProgress.isComplete}
                        isLoading={isExecuting}
                        onClick={() => void handleExecute()}
                        leftIcon={<Zap size={14} />}
                      >
                        Confirmar y Ejecutar Cambio
                      </Button>
                    </div>
                  </div>
                </section>
              </>
            )}
          </div>

          {/* Kardex lateral */}
          <aside className="op-card">
            <div className="op-card__header">
              <div className="op-card__header-left">
                <ShieldCheck size={16} />
                <h2 className="op-card__title">Kardex de la Acometida</h2>
              </div>
            </div>
            <div className="op-card__body">
              <OwnerKardexTimeline
                entries={updatedHistory}
                emptyMessage="Consulte una acometida para visualizar su historial de titularidad."
              />
            </div>
          </aside>
        </div>
      </div>
    </PageLayout>
  );
};
