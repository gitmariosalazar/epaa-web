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
  CheckCircle2,
  FileText,
  Gauge,
  MapPin,
  Search,
  Send,
  ShieldCheck,
  Upload,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  OwnerChangeChannel,
  OwnerClientLookupResultDto,
  OwnerPersonType,
  OwnerRequirementResponseDto,
  SubmitOwnerChangeResponseDto,
} from '../../domain/dto/owner-process.dto';
import { useOwnerProcessContext } from '../context/OwnerProcessContext';
import { useOwnerConnectionLookup } from '../hooks/useOwnerConnectionLookup';
import {
  OWNER_CHANNEL_LABELS,
  OWNER_PERSON_TYPE_LABELS,
} from '../config/ownerProcessConfig';
import { OwnerConnectionSelector } from '../components/OwnerConnectionSelector';
import { OwnerDocumentUploadCard } from '../components/OwnerDocumentUploadCard';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';
import '../styles/OwnerProcess.css';

type WizardStep = 1 | 2 | 3 | 4;

export const OwnerProcessNewPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    lookupOwnerClientUseCase,
    getRequirementsUseCase,
    submitRequestUseCase,
  } = useOwnerProcessContext();

  const [step, setStep] = useState<WizardStep>(1);

  // Step 1: Búsqueda y selección de acometida & titular vigente (SRP/DIP vía hook dedicado)
  const {
    connectionQuery,
    setConnectionQuery,
    matchedConnections,
    currentOwner,
    isSearching: searchingConnection,
    isLoadingSelectedOwner,
    searchConnections,
    selectConnectionOption,
  } = useOwnerConnectionLookup();

  // Step 2: Nuevo titular & datos del trámite
  const [personType, setPersonType] = useState<OwnerPersonType>('NATURAL');
  const [newClientId, setNewClientId] = useState('');
  const [lookedUpClient, setLookedUpClient] =
    useState<OwnerClientLookupResultDto | null>(null);
  const [searchingClient, setSearchingClient] = useState(false);
  const [address, setAddress] = useState('');
  const [channelCode, setChannelCode] = useState<OwnerChangeChannel>(
    'VENTANILLA_PRESENCIAL',
  );
  const [supportDocument, setSupportDocument] = useState('');
  const [cutoffReading, setCutoffReading] = useState('');
  const [observation, setObservation] = useState('');

  // Step 3: Requisitos dinámicos & archivos
  const [requirements, setRequirements] = useState<
    OwnerRequirementResponseDto[]
  >([]);
  const [loadingRequirements, setLoadingRequirements] = useState(true);
  const [filesByCode, setFilesByCode] = useState<Record<string, File>>({});

  // Step 4: Submit
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdResult, setCreatedResult] =
    useState<SubmitOwnerChangeResponseDto | null>(null);

  useEffect(() => {
    let cancelled = false;
    getRequirementsUseCase
      .execute(personType)
      .then((list) => {
        if (!cancelled) setRequirements(list);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          MessageToastCustom(
            'error',
            extractOwnerProcessErrorMessage(
              err,
              'No se pudieron cargar los requisitos oficiales.',
            ),
            'Error cargando requisitos',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingRequirements(false);
      });
    return () => {
      cancelled = true;
    };
  }, [personType, getRequirementsUseCase]);

  const handleSearchClient = async () => {
    const id = newClientId.trim();
    if (!id) {
      MessageToastCustom(
        'warning',
        'Ingrese la cédula o RUC del nuevo titular.',
        'Dato requerido',
      );
      return;
    }
    setSearchingClient(true);
    try {
      const client = await lookupOwnerClientUseCase.execute(id, personType);
      setLookedUpClient(client);
      if (client) {
        if (!address.trim() && client.address) {
          setAddress(client.address);
        }
        MessageToastCustom(
          'success',
          `Cliente verificado: ${client.fullName}.`,
          'Titular encontrado',
        );
      } else {
        MessageToastCustom(
          'warning',
          'No se encontró el cliente en el padrón con esa identificación. Verifique que esté registrado antes de enviar.',
          'Cliente no encontrado',
        );
      }
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractOwnerProcessErrorMessage(err, 'Error consultando cliente.'),
        'Error de consulta',
      );
    } finally {
      setSearchingClient(false);
    }
  };

  const isSameOwner = Boolean(
    currentOwner &&
    newClientId.trim() &&
    currentOwner.currentClientId.trim() === newClientId.trim(),
  );

  const uploadedEntries = useMemo(() => {
    const allowedCodes = new Set(requirements.map((r) => r.documentTypeCode));
    return Object.entries(filesByCode)
      .filter(([code]) => allowedCodes.size === 0 || allowedCodes.has(code))
      .map(([code, file]) => ({
        documentTypeCode: code,
        file,
      }));
  }, [filesByCode, requirements]);

  const missingMandatoryRequirements = useMemo(
    () =>
      requirements.filter(
        (req) => req.isMandatory && !filesByCode[req.documentTypeCode],
      ),
    [requirements, filesByCode],
  );

  const allMandatoryUploaded =
    requirements.length > 0 && missingMandatoryRequirements.length === 0;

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

  const canGoStep2 = Boolean(currentOwner);
  const canGoStep3 = Boolean(
    currentOwner && newClientId.trim() && !isSameOwner,
  );

  const handleSubmit = async () => {
    if (!currentOwner) return;
    if (isSameOwner) {
      MessageToastCustom(
        'error',
        'El nuevo titular no puede ser el mismo propietario actual de la acometida.',
        'Titular duplicado',
      );
      return;
    }
    if (!allMandatoryUploaded) {
      MessageToastCustom(
        'warning',
        `Debe subir todos los documentos obligatorios antes de enviar: ${missingMandatoryRequirements.map((r) => r.documentTypeName).join(', ')}.`,
        'Documentos incompletos',
      );
      setStep(3);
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
        'Lectura inválida',
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await submitRequestUseCase.execute({
        connectionId: currentOwner.connectionId,
        newClientId: newClientId.trim(),
        personType,
        address: address.trim() || undefined,
        cadastralKey: currentOwner.cadastralKey || undefined,
        channelCode,
        supportDocument: supportDocument.trim() || undefined,
        cutoffReading: parsedReading,
        observation: observation.trim() || undefined,
        files: uploadedEntries.map((item) => item.file),
        documentTypeCodes: uploadedEntries.map((item) => item.documentTypeCode),
      });

      setCreatedResult(res);
      MessageToastCustom(
        'success',
        `Solicitud ${res.requestNumber} creada y enviada a revisión documental (DOCS_SUBMITTED).`,
        'Trámite registrado',
      );
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractOwnerProcessErrorMessage(
          err,
          'No se pudo enviar la solicitud de cambio de propietario.',
        ),
        'Error al enviar solicitud',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (createdResult) {
    return (
      <PageLayout>
        <div className="op-page">
          <section className="op-card">
            <div className="op-card__body op-stack">
              <div className="op-alert op-alert--success">
                <CheckCircle2 size={20} />
                <div>
                  <strong>
                    ¡Solicitud {createdResult.requestNumber} registrada con
                    éxito!
                  </strong>{' '}
                  El expediente fue enviado a revisión documental (
                  <code>{createdResult.status}</code>) con{' '}
                  <strong>{createdResult.linkedDocumentsCount}</strong>{' '}
                  documento(s) vinculados.
                </div>
              </div>

              <div className="op-info-grid">
                <div className="op-info-item">
                  <span className="op-info-item__label">Número de trámite</span>
                  <span className="op-info-item__value">
                    {createdResult.requestNumber}
                  </span>
                </div>
                <div className="op-info-item">
                  <span className="op-info-item__label">Acometida</span>
                  <span className="op-info-item__value">
                    {createdResult.connectionId}
                  </span>
                </div>
                <div className="op-info-item">
                  <span className="op-info-item__label">Titular anterior</span>
                  <span className="op-info-item__value">
                    {createdResult.previousClientId}
                  </span>
                </div>
                <div className="op-info-item">
                  <span className="op-info-item__label">Nuevo titular</span>
                  <span className="op-info-item__value">
                    {createdResult.newClientId}
                  </span>
                </div>
              </div>

              <div className="op-modal-footer__actions">
                <Button
                  size="xs"
                  variant="primary"
                  onClick={() =>
                    navigate(`/owner-process/requests/${createdResult.requestId}`)
                  }
                >
                  Abrir expediente y validar documentos
                </Button>
                <Button
                  size="xs"
                  variant="dashed"
                  onClick={() => navigate('/owner-process/list')}
                >
                  Ir al listado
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
              onClick={() => navigate('/owner-process/list')}
              leftIcon={<ArrowLeft size={14} />}
            >
              Volver
            </Button>
            <div className="op-header__icon">
              <Users size={22} />
            </div>
            <div>
              <h1 className="op-header__title">
                Nueva Solicitud de Cambio de Propietario
              </h1>
              <p className="op-header__subtitle">
                Registro guiado de Trámite 3 (CAMBIO_TITULAR) con carga de
                expediente digital en MinIO
              </p>
            </div>
          </div>
        </header>

        {/* Wizard progress */}
        <div className="op-wizard-steps">
          {[
            { num: 1 as WizardStep, label: '1. Acometida y Titular Actual' },
            { num: 2 as WizardStep, label: '2. Nuevo Titular y Datos' },
            { num: 3 as WizardStep, label: '3. Expediente Documental' },
            { num: 4 as WizardStep, label: '4. Confirmación y Envío' },
          ].map((s) => (
            <div
              key={s.num}
              className={`op-wizard-step ${step === s.num ? 'is-active' : step > s.num ? 'is-done' : ''
                }`}
            >
              <span>{s.label}</span>
            </div>
          ))}
        </div>

        {/* STEP 1 */}
        {step === 1 && (
          <section className="op-card">
            <OwnerConnectionSelector
              title="Paso 1: Seleccionar Acometida a Transferir"
              query={connectionQuery}
              onQueryChange={setConnectionQuery}
              onSearch={() => void searchConnections()}
              isSearching={searchingConnection}
              matchedConnections={matchedConnections}
              currentOwner={currentOwner}
              isLoadingSelectedOwner={isLoadingSelectedOwner}
              onSelectConnection={(connectionId) =>
                void selectConnectionOption(connectionId)
              }
              footer={
                <div className="op-modal-footer op-modal-footer--end">
                  <Button
                    size="xs"
                    variant="primary"
                    disabled={!canGoStep2}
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
        {step === 2 && (
          <section className="op-card">
            <div className="op-card__header">
              <div className="op-card__header-left">
                <UserCheck size={16} />
                <h2 className="op-card__title">
                  Paso 2: Nuevo Titular y Datos del Trámite
                </h2>
              </div>
            </div>
            <div className="op-card__body op-stack">
              <div className="op-form-grid">
                <Select
                  label="Tipo de Persona del Nuevo Titular *"
                  size="small"
                  value={personType}
                  onChange={(e) => {
                    setPersonType(e.target.value as OwnerPersonType);
                    setLoadingRequirements(true);
                    setLookedUpClient(null);
                  }}
                >
                  <option value="NATURAL">
                    Persona Natural (Formulario $3.00)
                  </option>
                  <option value="JURIDICA">
                    Persona Jurídica (Formulario $5.00)
                  </option>
                </Select>

                <Select
                  label="Canal de Atención"
                  size="small"
                  value={channelCode}
                  onChange={(e) =>
                    setChannelCode(e.target.value as OwnerChangeChannel)
                  }
                >
                  {(
                    Object.keys(OWNER_CHANNEL_LABELS) as OwnerChangeChannel[]
                  ).map((key) => (
                    <option key={key} value={key}>
                      {OWNER_CHANNEL_LABELS[key]}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="op-search-row">
                <Input
                  label="Cédula o RUC del Nuevo Titular *"
                  size="small"
                  leftIcon={<UserCheck size={14} />}
                  value={newClientId}
                  onChange={(e) => {
                    setNewClientId(e.target.value);
                    setLookedUpClient(null);
                  }}
                  placeholder="Ej. 1102548963 o 1091745689001"
                  width={'25%'}
                />
                <Button
                  size="xs"
                  variant="dashed"
                  isLoading={searchingClient}
                  onClick={() => void handleSearchClient()}
                  leftIcon={<Search size={14} />}
                >
                  Verificar en padrón
                </Button>
              </div>

              {isSameOwner && (
                <div className="op-alert op-alert--danger">
                  <AlertTriangle size={16} />
                  <span>
                    El cliente <strong>{newClientId}</strong> ya es el
                    propietario vigente de la acometida{' '}
                    <strong>{currentOwner?.connectionId}</strong>.
                  </span>
                </div>
              )}

              {lookedUpClient && !isSameOwner && (
                <div className="op-alert op-alert--success">
                  <ShieldCheck size={16} />
                  <span>
                    <strong>Nuevo titular verificado:</strong>{' '}
                    {lookedUpClient.fullName} ({lookedUpClient.clientId})
                  </span>
                </div>
              )}

              <div className="op-form-grid">
                <Input
                  label="Dirección del predio (opcional)"
                  size="small"
                  leftIcon={<MapPin size={14} />}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Se toma de la acometida si se omite"
                />
                <Input
                  label="Referencia legal / Escritura (opcional)"
                  size="small"
                  leftIcon={<FileText size={14} />}
                  value={supportDocument}
                  onChange={(e) => setSupportDocument(e.target.value)}
                  placeholder="Ej. Escritura Notaría 2da / Partida 4589"
                />
                <Input
                  label="Lectura de corte del medidor (opcional)"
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
                <label className="op-field-label">Observaciones</label>
                <textarea
                  className="op-textarea"
                  rows={2}
                  value={observation}
                  onChange={(e) => setObservation(e.target.value)}
                  placeholder="Motivo del cambio (compraventa, herencia, donación, adjudicación)..."
                />
              </div>

              <div className="op-modal-footer">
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
                  variant="primary"
                  disabled={!canGoStep3}
                  onClick={() => setStep(3)}
                  rightIcon={<ArrowRight size={14} />}
                >
                  Continuar al Paso 3
                </Button>
              </div>
            </div>
          </section>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <section className="op-card">
            <div className="op-card__header">
              <div className="op-card__header-left">
                <Upload size={16} />
                <h2 className="op-card__title">
                  Paso 3: Requisitos Documentales (
                  {OWNER_PERSON_TYPE_LABELS[personType]})
                </h2>
              </div>
              <span
                className={`op-pill ${allMandatoryUploaded ? 'op-pill--success' : 'op-pill--warn'
                  }`}
              >
                Adjuntados: {uploadedEntries.length} / {requirements.length}
              </span>
            </div>
            <div className="op-card__body op-stack">
              {!loadingRequirements && missingMandatoryRequirements.length > 0 && (
                <div className="op-alert op-alert--warning">
                  <AlertTriangle size={16} />
                  <span>
                    Debe adjuntar <strong>todos los documentos obligatorios</strong>{' '}
                    para enviar el expediente a validación. Faltan{' '}
                    <strong>{missingMandatoryRequirements.length}</strong>:{' '}
                    {missingMandatoryRequirements
                      .map((r) => r.documentTypeName)
                      .join(', ')}
                    .
                  </span>
                </div>
              )}

              {!loadingRequirements && allMandatoryUploaded && (
                <div className="op-alert op-alert--success">
                  <CheckCircle2 size={16} />
                  <span>
                    ¡Expediente completo! Todos los documentos obligatorios han
                    sido cargados y están listos para revisión.
                  </span>
                </div>
              )}

              {loadingRequirements ? (
                <div className="op-empty-box">Cargando requisitos...</div>
              ) : (
                <div className="op-doc-list">
                  {requirements.map((req, index) => (
                    <OwnerDocumentUploadCard
                      key={req.requirementId}
                      requirement={req}
                      index={index}
                      stepNumber={req.order > 0 ? req.order : index + 1}
                      file={filesByCode[req.documentTypeCode]}
                      disabled={isSubmitting}
                      onSelectFile={(file) =>
                        handleAttachFile(req.documentTypeCode, file)
                      }
                      onRemoveFile={() => handleRemoveFile(req.documentTypeCode)}
                    />
                  ))}
                </div>
              )}

              <div className="op-modal-footer">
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
                  variant="primary"
                  disabled={!allMandatoryUploaded}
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
        {step === 4 && currentOwner && (
          <section className="op-card">
            <div className="op-card__header">
              <div className="op-card__header-left">
                <CheckCircle2 size={16} />
                <h2 className="op-card__title">
                  Paso 4: Resumen y Envío de Solicitud
                </h2>
              </div>
            </div>
            <div className="op-card__body op-stack">
              <div className="op-owners-compare">
                <div className="op-owner-box">
                  <span className="op-owner-box__tag">Titular actual</span>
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
                    ID: {newClientId.trim()} ({OWNER_PERSON_TYPE_LABELS[personType]})
                  </span>
                </div>
              </div>

              <div className="op-info-grid">
                <div className="op-info-item">
                  <span className="op-info-item__label">Acometida</span>
                  <span className="op-info-item__value">
                    {currentOwner.connectionId}
                  </span>
                </div>
                <div className="op-info-item">
                  <span className="op-info-item__label">Canal</span>
                  <span className="op-info-item__value">
                    {OWNER_CHANNEL_LABELS[channelCode]}
                  </span>
                </div>
                <div className="op-info-item">
                  <span className="op-info-item__label">Lectura corte</span>
                  <span className="op-info-item__value">
                    {cutoffReading.trim() ? `${cutoffReading} m³` : '—'}
                  </span>
                </div>
                <div className="op-info-item">
                  <span className="op-info-item__label">Documentos</span>
                  <span className="op-info-item__value">
                    {uploadedEntries.length} archivo(s) listos para MinIO
                  </span>
                </div>
              </div>

              <div className="op-modal-footer">
                <Button
                  size="xs"
                  variant="dashed"
                  onClick={() => setStep(3)}
                  leftIcon={<ArrowLeft size={14} />}
                >
                  Volver a documentos
                </Button>
                <Button
                  size="xs"
                  variant="primary"
                  isLoading={isSubmitting}
                  onClick={() => void handleSubmit()}
                  leftIcon={<Send size={14} />}
                >
                  Enviar solicitud a revisión
                </Button>
              </div>
            </div>
          </section>
        )}
      </div>
    </PageLayout>
  );
};
