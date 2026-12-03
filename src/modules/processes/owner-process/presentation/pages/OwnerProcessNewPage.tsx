import React, { useEffect, useMemo, useState } from 'react';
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
  Hash,
  MapPin,
  Search,
  Send,
  ShieldCheck,
  Upload,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  CurrentOwnerResponseDto,
  OwnerChangeChannel,
  OwnerClientLookupResultDto,
  OwnerPersonType,
  OwnerRequirementResponseDto,
  SubmitOwnerChangeResponseDto,
} from '../../domain/dto/owner-process.dto';
import { useOwnerProcessContext } from '../context/OwnerProcessContext';
import {
  OWNER_CHANNEL_LABELS,
  OWNER_PERSON_TYPE_LABELS,
} from '../config/ownerProcessConfig';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';
import '../styles/OwnerProcess.css';

type WizardStep = 1 | 2 | 3 | 4;

export const OwnerProcessNewPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    getCurrentOwnerUseCase,
    lookupOwnerClientUseCase,
    getRequirementsUseCase,
    submitRequestUseCase,
  } = useOwnerProcessContext();

  const [step, setStep] = useState<WizardStep>(1);

  // Step 1: Acometida & titular vigente
  const [connectionQuery, setConnectionQuery] = useState('');
  const [currentOwner, setCurrentOwner] =
    useState<CurrentOwnerResponseDto | null>(null);
  const [searchingConnection, setSearchingConnection] = useState(false);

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
  const [loadingRequirements, setLoadingRequirements] = useState(false);
  const [filesByCode, setFilesByCode] = useState<Record<string, File>>({});

  // Step 4: Submit
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdResult, setCreatedResult] =
    useState<SubmitOwnerChangeResponseDto | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadingRequirements(true);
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

  const handleSearchConnection = async () => {
    const q = connectionQuery.trim();
    if (!q) {
      MessageToastCustom(
        'warning',
        'Ingrese un código de acometida o clave catastral (ej. 14-293).',
        'Dato requerido',
      );
      return;
    }
    setSearchingConnection(true);
    try {
      const owner = await getCurrentOwnerUseCase.execute(q);
      setCurrentOwner(owner);
      MessageToastCustom(
        'success',
        `Acometida ${owner.connectionId} encontrada. Titular actual: ${owner.currentClientName}.`,
        'Acometida localizada',
      );
    } catch (err: unknown) {
      setCurrentOwner(null);
      MessageToastCustom(
        'error',
        extractOwnerProcessErrorMessage(
          err,
          'No se encontró la acometida especificada.',
        ),
        'Acometida no encontrada',
      );
    } finally {
      setSearchingConnection(false);
    }
  };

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

  const handleSelectFile = (
    req: OwnerRequirementResponseDto,
    file: File | null,
  ) => {
    if (file && req.maxSizeMb > 0 && file.size > req.maxSizeMb * 1024 * 1024) {
      MessageToastCustom(
        'warning',
        `El archivo "${file.name}" supera el límite de ${req.maxSizeMb} MB.`,
        'Tamaño excedido',
      );
      return;
    }
    setFilesByCode((prev) => {
      const next = { ...prev };
      if (file) {
        next[req.documentTypeCode] = file;
      } else {
        delete next[req.documentTypeCode];
      }
      return next;
    });
  };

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
                  size="sm"
                  variant="primary"
                  onClick={() =>
                    navigate(`/owner-process/requests/${createdResult.requestId}`)
                  }
                >
                  Abrir expediente y validar documentos
                </Button>
                <Button
                  size="sm"
                  variant="outline"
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
              size="sm"
              variant="outline"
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
              className={`op-wizard-step ${
                step === s.num ? 'is-active' : step > s.num ? 'is-done' : ''
              }`}
            >
              <span>{s.label}</span>
            </div>
          ))}
        </div>

        {/* STEP 1 */}
        {step === 1 && (
          <section className="op-card">
            <div className="op-card__header">
              <div className="op-card__header-left">
                <Search size={16} />
                <h2 className="op-card__title">
                  Paso 1: Seleccionar Acometida a Transferir
                </h2>
              </div>
            </div>
            <div className="op-card__body op-stack">
              <div className="op-search-row">
                <Input
                  label="Código de Acometida o Clave Catastral *"
                  size="small"
                  leftIcon={<Hash size={14} />}
                  value={connectionQuery}
                  onChange={(e) => setConnectionQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleSearchConnection();
                    }
                  }}
                  placeholder="Ej. 14-293"
                />
                <Button
                  size="sm"
                  variant="primary"
                  isLoading={searchingConnection}
                  onClick={() => void handleSearchConnection()}
                  leftIcon={<Search size={14} />}
                >
                  Buscar acometida
                </Button>
              </div>

              {currentOwner && (
                <div className="op-owner-box">
                  <span className="op-owner-box__tag">
                    Titular vigente verificado en catastro
                  </span>
                  <span className="op-owner-box__name">
                    {currentOwner.currentClientName}
                  </span>
                  <div className="op-info-grid" style={{ marginTop: '0.5rem' }}>
                    <div className="op-info-item">
                      <span className="op-info-item__label">Acometida</span>
                      <span className="op-info-item__value">
                        {currentOwner.connectionId}
                      </span>
                    </div>
                    <div className="op-info-item">
                      <span className="op-info-item__label">
                        Cédula/RUC Actual
                      </span>
                      <span className="op-info-item__value">
                        {currentOwner.currentClientId}
                      </span>
                    </div>
                    <div className="op-info-item">
                      <span className="op-info-item__label">
                        Clave Catastral
                      </span>
                      <span className="op-info-item__value">
                        {currentOwner.cadastralKey}
                      </span>
                    </div>
                    <div className="op-info-item">
                      <span className="op-info-item__label">Medidor</span>
                      <span className="op-info-item__value">
                        {currentOwner.meterNumber ?? 'Sin medidor'}
                      </span>
                    </div>
                    <div className="op-info-item">
                      <span className="op-info-item__label">Sector / Cuenta</span>
                      <span className="op-info-item__value">
                        {currentOwner.sector} / {currentOwner.account}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="op-modal-footer op-modal-footer--end">
                <Button
                  size="sm"
                  variant="primary"
                  disabled={!canGoStep2}
                  onClick={() => setStep(2)}
                  rightIcon={<ArrowRight size={14} />}
                >
                  Continuar al Paso 2
                </Button>
              </div>
            </div>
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
                />
                <Button
                  size="sm"
                  variant="outline"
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
                  size="sm"
                  variant="outline"
                  onClick={() => setStep(1)}
                  leftIcon={<ArrowLeft size={14} />}
                >
                  Paso anterior
                </Button>
                <Button
                  size="sm"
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
                className={`op-pill ${
                  allMandatoryUploaded ? 'op-pill--success' : 'op-pill--warn'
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
                requirements.map((req) => {
                  const chosen = filesByCode[req.documentTypeCode];
                  return (
                    <div key={req.requirementId} className="op-resubmit-card">
                      <div className="op-doc-row__title">
                        <span>
                          {req.order}. {req.documentTypeName}
                        </span>
                        {chosen ? (
                          <span className="op-pill op-pill--success">
                            Cargado
                          </span>
                        ) : req.isMandatory ? (
                          <span className="op-pill op-pill--danger">
                            Obligatorio
                          </span>
                        ) : null}
                        {req.cost > 0 && (
                          <span className="op-pill op-pill--warn">
                            Valorado: ${req.cost.toFixed(2)}
                          </span>
                        )}
                      </div>
                      <span className="op-doc-row__sub">
                        {req.description}
                        {req.note ? ` · ${req.note}` : ''} · Permitidos:{' '}
                        {req.allowedExtensions.join(', ').toUpperCase()} (máx.{' '}
                        {req.maxSizeMb} MB)
                      </span>
                      <div className="op-search-row">
                        <label className="op-file-drop">
                          <Upload size={15} />
                          <span>
                            {chosen
                              ? `Adjuntado: ${chosen.name} (${(chosen.size / 1024).toFixed(1)} KB)`
                              : 'Seleccionar archivo del expediente'}
                          </span>
                          <input
                            type="file"
                            accept={req.allowedExtensions
                              .map((ext) => `.${ext}`)
                              .join(',')}
                            onChange={(e) =>
                              handleSelectFile(req, e.target.files?.[0] ?? null)
                            }
                          />
                        </label>
                        {chosen && (
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => handleSelectFile(req, null)}
                          >
                            Quitar
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              <div className="op-modal-footer">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setStep(2)}
                  leftIcon={<ArrowLeft size={14} />}
                >
                  Paso anterior
                </Button>
                <Button
                  size="sm"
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
                  size="sm"
                  variant="outline"
                  onClick={() => setStep(3)}
                  leftIcon={<ArrowLeft size={14} />}
                >
                  Volver a documentos
                </Button>
                <Button
                  size="sm"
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
