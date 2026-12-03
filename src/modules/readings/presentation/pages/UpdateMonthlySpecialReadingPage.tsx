import React, { useState, useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import {
  IdCard,
  User,
  ShieldAlert,
  MapPin,
  Hash,
  BarChart2,
  Key,
  Tag,
  FileText,
  Calendar
} from 'lucide-react';
import type { PhotoInputDto } from '../../domain/dto/request/UpdateSpecialReadingRequest';
import {
  checkReadingIsCurrentMonth,
  formatReadingMonth
} from '../../application/usecases/CheckReadingMonthUseCase';
import { dateService } from '@/shared/infrastructure/services/EcuadorDateService';
import { useUpdateMonthlySpecialReading } from '../hooks/useUpdateMonthlySpecialReading';
import { MonthlySpecialReadingToolbar } from '../components/MonthlySpecialReadingToolbar';
import { ReadingSummaryCards } from '../components/ReadingSummaryCards';
import { ReadingSpecialUpdateInfoForm } from '../components/ReadingSpecialUpdateInfoForm';
import { AdditionalInfoAccordion } from '../components/AdditionalInfoAccordion';
import { ReadingHistoryTable } from '../components/ReadingHistoryTable';
import { ReadingConfirmationModal } from '../components/ReadingConfirmationModal';
import { ReadingDetailModal } from '../components/ReadingDetailModal';
import { Alert } from '@/shared/presentation/components/Alert';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { PopoverModal } from '@/shared/presentation/components/PopoverModal';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import { ConnectionProvider } from '@/modules/connections/service-connections/presentation/context/ConnectionContext';
import { ChangeMeterPage } from '@/modules/connections/service-connections/presentation/pages/ChangeMeterPage';
import '../styles/create-reading.css';
import { ClientLabelInfo } from '../components/ClientLabelInfo';
import { Button } from '@/shared/presentation/components/Button/Button';

export interface UpdateMonthlySpecialReadingPageProps {
  initialCadastralKey?: string;
  initialMonth?: string;
  initialPhotos?: (string | PhotoInputDto)[];
  onSuccess?: () => void;
  onCancel?: () => void;
  refreshTrigger?: number;
}

/**
 * UpdateMonthlySpecialReadingPage
 *
 * Completely independent page (Clean Architecture + SOLID) replicating
 * `UpdateSpecialReadingPage` while allowing the operator to select ANY
 * month ("YYYY-MM") to inspect and update its reading.
 *
 * Does NOT modify or couple to `UpdateSpecialReadingPage` or `useUpdateSpecialReading`.
 */
export const UpdateMonthlySpecialReadingPage: React.FC<
  UpdateMonthlySpecialReadingPageProps
> = ({
  initialCadastralKey,
  initialMonth,
  initialPhotos,
  onSuccess,
  onCancel,
  refreshTrigger
}) => {
    const {
      readingInfo,
      readingHistory,
      isLoadingInfo,
      isLoadingHistory,
      isSubmitting,
      error,
      hasSearched,
      lastSearchedKey,
      lastSearchedMonth,
      validateMonthlyReadingUseCase,
      fetchMonthlyReadingData,
      submitMonthlySpecialReading,
      clearData
    } = useUpdateMonthlySpecialReading();

    const [cadastralKey, setCadastralKey] = useState<string>('');
    const [selectedMonth, setSelectedMonth] = useState<string>(
      initialMonth || dateService.getCurrentMonthString()
    );
    const [currentReadingId, setCurrentReadingId] = useState<number | null>(null);
    const [currentReadingInput, setCurrentReadingInput] = useState<number | ''>(
      ''
    );
    const [previousReadingInput, setPreviousReadingInput] = useState<number | ''>(
      ''
    );
    const [observationInput, setObservationInput] = useState('');
    const [tipoAjusteId, setTipoAjusteId] = useState<number | ''>('');
    const [photosInput, setPhotosInput] = useState<PhotoInputDto[]>([]);

    // Modal de confirmación
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

    // Modal de actualización de número de medidor
    const [openUpdateMeterNumberModal, setOpenUpdateMeterNumberModal] =
      useState(false);
    const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

    // Modal de detalle de lectura
    const [detailModalState, setDetailModalState] = useState<{
      isOpen: boolean;
      cadastralKey: string | null;
      yearAndMonth: string | null;
    }>({
      isOpen: false,
      cadastralKey: null,
      yearAndMonth: null
    });

    const activeReading = readingInfo.length > 0 ? readingInfo[0] : null;

    // Synchronize initialPhotos if passed from parent
    useEffect(() => {
      if (initialPhotos && initialPhotos.length > 0) {
        const formatted: PhotoInputDto[] = initialPhotos.map((p) =>
          typeof p === 'string'
            ? { photoUrl: p, description: 'Foto evidencia de lectura' }
            : p
        );
        setPhotosInput(formatted);
      }
    }, [initialPhotos]);

    // Auto-load from navigation state or props
    const location = useLocation();
    useEffect(() => {
      const keyToLoad = initialCadastralKey || location.state?.cadastralKey;
      const monthToLoad =
        initialMonth ||
        location.state?.yearAndMonth ||
        dateService.getCurrentMonthString();

      if (initialMonth || location.state?.yearAndMonth) {
        setSelectedMonth(monthToLoad);
      }

      if (keyToLoad) {
        setCadastralKey(keyToLoad as string);
        fetchMonthlyReadingData(keyToLoad as string, monthToLoad);
      }
    }, [
      initialCadastralKey,
      initialMonth,
      location.state?.cadastralKey,
      location.state?.yearAndMonth,
      refreshTrigger,
      fetchMonthlyReadingData
    ]);

    // Pre-populate reading inputs when a month's reading is loaded
    useEffect(() => {
      if (activeReading) {
        setCurrentReadingId(activeReading.readingId ?? null);
        setCurrentReadingInput(
          activeReading.currentReading !== null &&
            activeReading.currentReading !== undefined
            ? activeReading.currentReading
            : ''
        );
        setPreviousReadingInput(
          activeReading.previousReading !== null &&
            activeReading.previousReading !== undefined
            ? activeReading.previousReading
            : ''
        );
      } else {
        setCurrentReadingId(null);
        setCurrentReadingInput('');
        setPreviousReadingInput('');
      }
    }, [activeReading]);

    // Single Source of Truth for the allowed monthly range (same bounds as the DatePicker)
    const allowedDateRange = useMemo(
      () =>
        validateMonthlyReadingUseCase.getAllowedMonthlyDateRange(
          dateService.getCurrentMonthString(),
          dateService.getCurrentDateString()
        ),
      [validateMonthlyReadingUseCase]
    );

    // Available months extracted from readingHistory, filtered strictly to the allowed DatePicker range
    const availableHistoryMonths = useMemo(() => {
      const unique = new Set<string>();
      const list: { yearMonth: string; label: string }[] = [];
      for (const item of readingHistory) {
        const ym = validateMonthlyReadingUseCase.extractYearMonthFromHistory(item);
        if (
          ym &&
          !unique.has(ym) &&
          validateMonthlyReadingUseCase.isYearMonthWithinRange(
            ym,
            allowedDateRange
          )
        ) {
          unique.add(ym);
          list.push({ yearMonth: ym, label: formatReadingMonth(ym) });
        }
      }
      return list;
    }, [readingHistory, validateMonthlyReadingUseCase, allowedDateRange]);

    // Keep ReadingSummaryCards reactive if operator edits Lectura Anterior
    const summaryReadingInfo = useMemo(() => {
      if (readingInfo.length === 0) return readingInfo;
      if (previousReadingInput === '') return readingInfo;
      return [
        {
          ...readingInfo[0],
          previousReading: Number(previousReadingInput)
        },
        ...readingInfo.slice(1)
      ];
    }, [readingInfo, previousReadingInput]);

    const resetEditableFields = () => {
      setCurrentReadingId(null);
      setObservationInput('');
      setCurrentReadingInput('');
      setPreviousReadingInput('');
      setTipoAjusteId('');
      setPhotosInput([]);
    };

    // Search handler
    const handleSearch = async (overrideMonth?: string) => {
      const targetMonth = overrideMonth || selectedMonth;
      resetEditableFields();
      await fetchMonthlyReadingData(cadastralKey, targetMonth);
    };

    // Month change handler: updates selectedMonth and auto-reloads if a connection is already active
    const handleMonthChange = async (newMonth: string) => {
      setSelectedMonth(newMonth);
      const activeKey = lastSearchedKey || cadastralKey.trim();
      if (hasSearched && activeKey) {
        resetEditableFields();
        await fetchMonthlyReadingData(activeKey, newMonth);
      }
    };

    // Validate and open confirmation modal
    const handleSave = () => {
      const validation = validateMonthlyReadingUseCase.validateBeforeSubmit(
        activeReading,
        {
          currentReadingId,
          previousReading: previousReadingInput,
          currentReading: currentReadingInput,
          tipoAjusteId,
          justificacion: observationInput,
          photos: photosInput
        }
      );

      if (!validation.isValid) {
        MessageToastCustom(
          'warning',
          validation.errorMessage || 'Verifique los datos obligatorios.',
          validation.errorTitle || 'Validación',
          { position: 'top-right' }
        );
        return;
      }

      const resolvedReadingId = currentReadingId || activeReading!.readingId;
      setCurrentReadingId(resolvedReadingId);
      setIsConfirmModalOpen(true);
    };

    // Execute monthly update
    const handleConfirm = async () => {
      if (!activeReading) return;
      const readingIdToUpdate = currentReadingId || activeReading.readingId;
      if (!readingIdToUpdate) return;

      const requestPayload = validateMonthlyReadingUseCase.buildRequest(
        activeReading,
        {
          currentReadingId: readingIdToUpdate,
          previousReading: previousReadingInput,
          currentReading: currentReadingInput,
          tipoAjusteId,
          justificacion: observationInput,
          photos: photosInput
        },
        selectedMonth
      );

      console.log('🚀 [UpdateMonthlySpecialReadingPage] Enviando actualización:', {
        readingId: readingIdToUpdate,
        selectedMonth,
        activeReadingMonth: activeReading.monthReading,
        requestPayload
      });

      const result = await submitMonthlySpecialReading(
        readingIdToUpdate,
        requestPayload
      );
      setIsConfirmModalOpen(false);

      if (result) {
        if (onSuccess) {
          onSuccess();
          return;
        }

        setObservationInput('');
        setTipoAjusteId('');
        setPhotosInput([]);

        const activeKey =
          activeReading.cadastralKey || cadastralKey || initialCadastralKey;
        if (activeKey) {
          await fetchMonthlyReadingData(activeKey, selectedMonth);
        }
      }
    };

    const handleCloseModal = () => {
      if (!isSubmitting) setIsConfirmModalOpen(false);
    };

    const handleCancel = () => {
      setCadastralKey('');
      resetEditableFields();
      clearData();
      if (onCancel) onCancel();
    };

    const handleOpenUpdateMeterNumberModal = (
      e: React.MouseEvent<HTMLButtonElement>
    ) => {
      setAnchorEl(e.currentTarget);
      setOpenUpdateMeterNumberModal(true);
    };

    const handleCloseUpdateMeterNumberModal = () => {
      setOpenUpdateMeterNumberModal(false);
    };

    const handleSuccessUpdateMeterNumberModal = async () => {
      setOpenUpdateMeterNumberModal(false);
      const activeKey =
        activeReading?.cadastralKey ||
        readingHistory[0]?.connectionId ||
        lastSearchedKey ||
        cadastralKey ||
        initialCadastralKey;
      if (activeKey) {
        await fetchMonthlyReadingData(activeKey, selectedMonth);
      }
    };

    const handleViewDetails = (key: string, yearAndMonth: string) => {
      setDetailModalState({ isOpen: true, cadastralKey: key, yearAndMonth });
    };

    const activePeriodLabel = formatReadingMonth(
      activeReading?.monthReading || selectedMonth
    );

    const hasAnyLoadedData = Boolean(activeReading || readingHistory.length > 0);

    return (
      <div className="cr-container">
        <div className="cr-content-wrapper">
          <div className="cr-header-container">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <h2 className="cr-page-title">
                Actualización de Lecturas por Mes
              </h2>
              {selectedMonth && (
                <ColorChip
                  label={activePeriodLabel}
                  status="info"
                  variant="soft"
                  size="sm"
                  icon={<Calendar size={13} />}
                  borderRadius="8px"
                />
              )}
            </div>

            {activeReading && (
              <ClientLabelInfo clientName={activeReading.clientName} clientId={activeReading.cardId} />
            )}
          </div>

          <MonthlySpecialReadingToolbar
            cadastralKeyInput={cadastralKey}
            setCadastralKeyInput={setCadastralKey}
            selectedMonth={selectedMonth}
            onMonthChange={handleMonthChange}
            handleSearch={() => handleSearch()}
            handleSave={handleSave}
            handleCancel={handleCancel}
            isLoadingInfo={isLoadingInfo}
            isSubmitting={isSubmitting}
            readingInfo={activeReading}
            hasAnyLoadedData={hasAnyLoadedData}
            minDate={allowedDateRange.minDate}
            maxDate={allowedDateRange.maxDate}
            onViewSelectedReading={handleViewDetails}
          />

          {/* ── Selector rápido de meses disponibles en historial ────────────── */}
          {hasSearched && availableHistoryMonths.length > 0 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                flexWrap: 'wrap',
                padding: '0.5rem 0.75rem',
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border-color)',
                borderRadius: '0.5rem'
              }}
            >
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  color: 'var(--text-secondary)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  marginRight: '0.25rem'
                }}
              >
                Meses en Historial (Disponibles):
              </span>
              {availableHistoryMonths.map((item) => {
                const isSelected = item.yearMonth === selectedMonth;
                return (
                  <Button
                    key={item.yearMonth}
                    type="button"
                    disabled={isLoadingInfo}
                    size='xs'
                    color={isSelected ? 'primary' : 'info'}
                    variant={isSelected ? 'primary' : 'dashed'}
                    onClick={() => handleMonthChange(item.yearMonth)}
                  >
                    {item.label?.toLocaleUpperCase()}
                  </Button>
                );
              })}
            </div>
          )}

          {/* ── Estado de la conexión bloqueada ──────────────────────────────── */}
          {activeReading && !activeReading.permitReading && (
            <div className="cs-blocked-wrapper">
              <div className="cs-alert-header">
                <span className="cs-alert-icon-wrap">
                  <ShieldAlert size={22} />
                </span>
                <div className="cs-alert-text">
                  <span className="cs-alert-title">
                    Conexión bloqueada para lectura
                  </span>
                  <span className="cs-alert-subtitle">
                    Esta conexión no puede recibir modificaciones de lectura en su
                    estado actual.
                  </span>
                </div>
                <span className="cs-no-permit-badge">
                  <ShieldAlert size={12} style={{ marginRight: 4 }} />
                  Lectura no permitida
                </span>
              </div>

              <div className="cs-state-banner">
                <div className="cs-state-label">
                  Estado actual de la conexión
                </div>
                <div className="cs-state-name">
                  <Tag size={15} style={{ marginRight: 6, flexShrink: 0 }} />
                  {activeReading.connectionStateName
                    ? activeReading.connectionStateName
                      .replace(/_/g, ' ')
                      .replace(/([A-Z])/g, ' $1')
                      .trim()
                    : 'Estado Desconocido'}
                </div>
                <div className="cs-state-description">
                  <FileText
                    size={13}
                    style={{ marginRight: 6, flexShrink: 0, opacity: 0.7 }}
                  />
                  {activeReading.connectionStateDescription}
                </div>
              </div>

              <div className="cs-info-grid">
                <div className="cs-info-cell">
                  <span className="cs-info-icon">
                    <User size={14} />
                  </span>
                  <span className="cs-info-label">Cliente</span>
                  <span className="cs-info-value">
                    {activeReading.clientName}
                  </span>
                </div>

                <div className="cs-info-cell">
                  <span className="cs-info-icon">
                    <Key size={14} />
                  </span>
                  <span className="cs-info-label">Clave catastral</span>
                  <span className="cs-info-value">
                    {activeReading.cadastralKey}
                  </span>
                </div>

                <div className="cs-info-cell">
                  <span className="cs-info-icon">
                    <MapPin size={14} />
                  </span>
                  <span className="cs-info-label">Sector</span>
                  <span className="cs-info-value">{activeReading.sector}</span>
                </div>

                <div className="cs-info-cell">
                  <span className="cs-info-icon">
                    <Hash size={14} />
                  </span>
                  <span className="cs-info-label">Cuenta</span>
                  <span className="cs-info-value">{activeReading.account}</span>
                </div>

                <div className="cs-info-cell">
                  <span className="cs-info-icon">
                    <BarChart2 size={14} />
                  </span>
                  <span className="cs-info-label">Consumo promedio</span>
                  <span className="cs-info-value">
                    {activeReading.averageConsumption} <small>m³</small>
                  </span>
                </div>

                <div className="cs-info-cell">
                  <span className="cs-info-icon">
                    <IdCard size={14} />
                  </span>
                  <span className="cs-info-label">Identificación</span>
                  <span className="cs-info-value">{activeReading.cardId}</span>
                </div>
              </div>
            </div>
          )}

          {/* ── Mensajes de Estado (Cargando, Error, Sin Resultados, Inicial) ── */}
          {isLoadingInfo && !activeReading && (
            <div className="circular-progress">
              <CircularProgress label="Buscando lectura del mes seleccionado..." />
            </div>
          )}

          {!activeReading && !isLoadingInfo && (
            <div style={{ marginTop: '0.2rem' }}>
              {error ? (
                <Alert
                  type="error"
                  title="Error en la búsqueda"
                  message={error}
                />
              ) : hasSearched && lastSearchedKey ? (
                <EmptyState
                  variant="warning"
                  message={`Sin lectura registrada en ${formatReadingMonth(lastSearchedMonth || selectedMonth)}`}
                  description={
                    availableHistoryMonths.length > 0
                      ? `No existe lectura para la clave catastral "${lastSearchedKey.toUpperCase()}" en el período seleccionado. Selecciona uno de los meses disponibles en la barra superior o en el historial.`
                      : `No se han encontrado datos de lectura para la clave catastral "${lastSearchedKey.toUpperCase()}" en el mes seleccionado.`
                  }
                />
              ) : (
                <Alert
                  type="info"
                  title="Buscar Lectura por Mes"
                  message="Ingrese la clave catastral, seleccione el mes deseado en la barra superior y presione buscar para cargar y actualizar esa lectura."
                />
              )}
            </div>
          )}

          {/* ── Formulario y Resumen de la Lectura del Mes Seleccionado ──────── */}
          {activeReading && activeReading.permitReading && (
            <>
              {!checkReadingIsCurrentMonth(
                activeReading.monthReading || selectedMonth
              ) && (
                  <div style={{ marginTop: '0.09rem', marginBottom: '-0.9rem' }}>
                    <Alert
                      type="warning"
                      title={`Advertencia de Facturación — Lectura de Mes Anterior (${formatReadingMonth(activeReading.monthReading || selectedMonth)})`}
                      message="Esta lectura corresponde a un período anterior y posiblemente ya fue facturada en el ciclo correspondiente. Modificar este valor puede generar inconsistencias en los registros contables y en el historial del cliente."
                      size="small"
                      dismissible={false}
                    />
                  </div>
                )}

              <ReadingSummaryCards
                info={summaryReadingInfo}
                currentReadingInput={currentReadingInput}
                method="update"
              />

              <ReadingSpecialUpdateInfoForm
                info={readingInfo}
                currentReadingInput={currentReadingInput}
                setCurrentReadingInput={setCurrentReadingInput}
                previousReadingInput={previousReadingInput}
                setPreviousReadingInput={setPreviousReadingInput}
                observationInput={observationInput}
                setObservationInput={setObservationInput}
                tipoAjusteId={tipoAjusteId}
                setTipoAjusteId={setTipoAjusteId}
                photosInput={photosInput}
                setPhotosInput={setPhotosInput}
              />
            </>
          )}

          {/* ── Historial de Lecturas (visible también si el mes elegido no tiene lectura) ── */}
          {(activeReading || readingHistory.length > 0) && (
            <div className="cr-history-wrapper">
              <ReadingHistoryTable
                history={readingHistory}
                connectionInfo={{
                  cadastralKey:
                    readingHistory[0]?.connectionId ||
                    activeReading?.cadastralKey ||
                    lastSearchedKey ||
                    cadastralKey,
                  meterNumber:
                    readingHistory[0]?.meterNumber ||
                    activeReading?.meterNumber ||
                    '---',
                  clientId:
                    readingHistory[0]?.cardId || activeReading?.cardId || '',
                  clientName:
                    readingHistory[0]?.clientName ||
                    activeReading?.clientName ||
                    ''
                }}
                isLoading={isLoadingHistory}
                onUpdateMeterNumber={handleOpenUpdateMeterNumberModal}
              />
            </div>
          )}

          <AdditionalInfoAccordion info={activeReading} />
        </div>

        {/* ── Modal de detalle de lectura ───────────────────────────────────── */}
        <ReadingDetailModal
          isOpen={detailModalState.isOpen}
          onClose={() =>
            setDetailModalState((prev) => ({ ...prev, isOpen: false }))
          }
          cadastralKey={detailModalState.cadastralKey}
          yearAndMonth={detailModalState.yearAndMonth}
        />

        {/* ── Modal de confirmación ─────────────────────────────────────────── */}
        {activeReading && (
          <ReadingConfirmationModal
            isOpen={isConfirmModalOpen}
            onClose={handleCloseModal}
            onConfirm={handleConfirm}
            readingInfo={activeReading}
            previousReadingInput={previousReadingInput}
            currentReadingInput={currentReadingInput}
            observationInput={observationInput}
            isSubmitting={isSubmitting}
            method="update"
          />
        )}

        {/* ── Popover para cambiar número de medidor ────────────────────────── */}
        {hasAnyLoadedData && (
          <PopoverModal
            isOpen={openUpdateMeterNumberModal}
            onClose={handleCloseUpdateMeterNumberModal}
            anchorElement={anchorEl}
            title="Actualizar número de medidor"
          >
            <ConnectionProvider>
              <ChangeMeterPage
                cadastralKeyProp={
                  activeReading?.cadastralKey ||
                  readingHistory[0]?.connectionId ||
                  lastSearchedKey ||
                  cadastralKey ||
                  initialCadastralKey ||
                  ''
                }
                onSuccess={handleSuccessUpdateMeterNumberModal}
                onCancel={handleCloseUpdateMeterNumberModal}
              />
            </ConnectionProvider>
          </PopoverModal>
        )}
      </div>
    );
  };
