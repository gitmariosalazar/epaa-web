import React, { useState } from 'react';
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
  FileText,
  Gauge,
  Hash,
  Search,
  ShieldCheck,
  Upload,
  UserCheck,
  Zap,
} from 'lucide-react';
import type {
  CurrentOwnerResponseDto,
  OwnerClientLookupResultDto,
  OwnerHistoryEntryResponseDto,
  OwnerPersonType,
} from '../../domain/dto/owner-process.dto';
import { useOwnerProcessContext } from '../context/OwnerProcessContext';
import { OwnerKardexTimeline } from '../components/OwnerKardexTimeline';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';
import '../styles/OwnerProcess.css';

/**
 * Cambio Directo de Propietario en Ventanilla / Administración.
 * Invoca atómicamente `POST /owner-process/connections/:connectionId/change-owner`
 * -> `public.fn_cambiar_propietario_acometida` (con bloqueo pesimista FOR UPDATE).
 */
export const DirectOwnerChangePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    getCurrentOwnerUseCase,
    lookupOwnerClientUseCase,
    executeDirectChangeUseCase,
    getHistoryByConnectionUseCase,
  } = useOwnerProcessContext();

  const [connectionQuery, setConnectionQuery] = useState('');
  const [currentOwner, setCurrentOwner] =
    useState<CurrentOwnerResponseDto | null>(null);
  const [searchingConnection, setSearchingConnection] = useState(false);

  const [personType, setPersonType] = useState<OwnerPersonType>('NATURAL');
  const [newClientId, setNewClientId] = useState('');
  const [lookedUpClient, setLookedUpClient] =
    useState<OwnerClientLookupResultDto | null>(null);
  const [searchingClient, setSearchingClient] = useState(false);

  const [procedureNumber, setProcedureNumber] = useState('');
  const [supportDocument, setSupportDocument] = useState('');
  const [cutoffReading, setCutoffReading] = useState('');
  const [observation, setObservation] = useState('');
  const [supportFile, setSupportFile] = useState<File | null>(null);

  const [isExecuting, setIsExecuting] = useState(false);
  const [updatedHistory, setUpdatedHistory] = useState<
    OwnerHistoryEntryResponseDto[]
  >([]);
  const [lastResult, setLastResult] =
    useState<OwnerHistoryEntryResponseDto | null>(null);

  const handleSearchConnection = async () => {
    if (!connectionQuery.trim()) return;
    setSearchingConnection(true);
    try {
      const owner = await getCurrentOwnerUseCase.execute(connectionQuery);
      setCurrentOwner(owner);
      const history = await getHistoryByConnectionUseCase.execute(
        owner.connectionId,
      );
      setUpdatedHistory(history);
      setLastResult(null);
    } catch (err: unknown) {
      setCurrentOwner(null);
      setUpdatedHistory([]);
      MessageToastCustom(
        'error',
        extractOwnerProcessErrorMessage(err, 'Acometida no encontrada.'),
        'Error de búsqueda',
      );
    } finally {
      setSearchingConnection(false);
    }
  };

  const handleSearchClient = async () => {
    if (!newClientId.trim()) return;
    setSearchingClient(true);
    try {
      const client = await lookupOwnerClientUseCase.execute(
        newClientId,
        personType,
      );
      setLookedUpClient(client);
      if (!client) {
        MessageToastCustom(
          'warning',
          'No se encontró el cliente en el padrón con esa identificación.',
          'Cliente no encontrado',
        );
      }
    } finally {
      setSearchingClient(false);
    }
  };

  const isSameOwner = Boolean(
    currentOwner &&
      newClientId.trim() &&
      currentOwner.currentClientId.trim() === newClientId.trim(),
  );

  const handleExecute = async () => {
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
        'Lectura inválida',
      );
      return;
    }

    setIsExecuting(true);
    try {
      const record = await executeDirectChangeUseCase.execute({
        connectionId: currentOwner.connectionId,
        newClientId: newClientId.trim(),
        procedureNumber: procedureNumber.trim() || undefined,
        supportDocument: supportDocument.trim() || undefined,
        cutoffReading: parsedReading,
        observation: observation.trim() || undefined,
        documentTypeCode: 'ESCRITURA_PROPIEDAD',
        file: supportFile,
      });

      setLastResult(record);
      MessageToastCustom(
        'success',
        `Cambio de propietario ejecutado en acometida ${record.connectionId}. Nuevo titular: ${record.currentClientName}.`,
        'Traspaso completado',
      );

      const [refreshedOwner, refreshedHistory] = await Promise.all([
        getCurrentOwnerUseCase.execute(currentOwner.connectionId),
        getHistoryByConnectionUseCase.execute(currentOwner.connectionId),
      ]);
      setCurrentOwner(refreshedOwner);
      setUpdatedHistory(refreshedHistory);
      setNewClientId('');
      setLookedUpClient(null);
      setSupportFile(null);
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractOwnerProcessErrorMessage(
          err,
          'No se pudo ejecutar el cambio directo de propietario.',
        ),
        'Error en traspaso',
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
              size="sm"
              variant="outline"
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
                <code>public.fn_cambiar_propietario_acometida</code> con bloqueo
                pesimista y respaldo documental en MinIO
              </p>
            </div>
          </div>
        </header>

        {lastResult && (
          <div className="op-alert op-alert--success">
            <ShieldCheck size={18} />
            <span>
              <strong>Traspaso aplicado:</strong> {lastResult.previousClientName}{' '}
              → <strong>{lastResult.currentClientName}</strong> en acometida{' '}
              <strong>{lastResult.connectionId}</strong>.
            </span>
          </div>
        )}

        <div className="op-detail-layout">
          <div className="op-stack">
            {/* 1. Buscar acometida */}
            <section className="op-card">
              <div className="op-card__header">
                <div className="op-card__header-left">
                  <Search size={16} />
                  <h2 className="op-card__title">1. Acometida Objetivo</h2>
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
                    Consultar
                  </Button>
                </div>

                {currentOwner && (
                  <div className="op-owner-box">
                    <span className="op-owner-box__tag">Titular actual</span>
                    <span className="op-owner-box__name">
                      {currentOwner.currentClientName} (
                      {currentOwner.currentClientId})
                    </span>
                    <span className="op-owner-box__id">
                      Acometida: {currentOwner.connectionId} · Medidor:{' '}
                      {currentOwner.meterNumber ?? '—'} · Sector{' '}
                      {currentOwner.sector} / Cuenta {currentOwner.account}
                    </span>
                  </div>
                )}
              </div>
            </section>

            {/* 2. Datos del traspaso */}
            <section className="op-card">
              <div className="op-card__header">
                <div className="op-card__header-left">
                  <UserCheck size={16} />
                  <h2 className="op-card__title">
                    2. Nuevo Titular y Respaldo Legal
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
                      setPersonType(e.target.value as OwnerPersonType)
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
                  />
                  <Button
                    size="sm"
                    variant="outline"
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
                  <label className="op-field-label">
                    Respaldo digital (PDF / Imagen — opcional, se vincula a la
                    acometida)
                  </label>
                  <label className="op-file-drop">
                    <Upload size={15} />
                    <span>
                      {supportFile
                        ? `Adjuntado: ${supportFile.name} (${(supportFile.size / 1024).toFixed(1)} KB)`
                        : 'Seleccionar escritura o documento probatorio'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) =>
                        setSupportFile(e.target.files?.[0] ?? null)
                      }
                    />
                  </label>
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
                    size="sm"
                    variant="primary"
                    disabled={!currentOwner || !newClientId.trim() || isSameOwner}
                    isLoading={isExecuting}
                    onClick={() => void handleExecute()}
                    rightIcon={<ArrowRight size={14} />}
                  >
                    Ejecutar cambio de propietario
                  </Button>
                </div>
              </div>
            </section>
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
