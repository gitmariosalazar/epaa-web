import React from 'react';
import {
  Calendar,
  CalendarClock,
  Hash,
  Key,
  RefreshCw,
  Save,
  ShieldAlert,
  Tag
} from 'lucide-react';
import { useAuth } from '@/shared/presentation/context/AuthContext';
import { RequireElevatedToken } from '@/modules/auth/presentation/components/RequireElevatedToken';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { Alert } from '@/shared/presentation/components/Alert/Alert';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';
import { ClientLabelInfo } from '../ClientLabelInfo';
import { ReadingSummaryCards } from '../ReadingSummaryCards';
import { ReadingSpecialUpdateInfoForm } from '../ReadingSpecialUpdateInfoForm';
import { AdditionalInfoAccordion } from '../AdditionalInfoAccordion';
import { ReadingConfirmationModal } from '../ReadingConfirmationModal';
import {
  useUpdateMonthlySpecialReadingModal,
  type MonthlySpecialReadingEditTarget
} from '../../hooks/useUpdateMonthlySpecialReadingModal';
import '../../styles/create-reading.css';
import './UpdateMonthlySpecialReadingModal.css';

export type { MonthlySpecialReadingEditTarget };

export interface UpdateMonthlySpecialReadingModalProps {
  isOpen: boolean;
  target: MonthlySpecialReadingEditTarget | null;
  onClose: () => void;
  onSuccess?: () => void;
}

/**
 * UpdateMonthlySpecialReadingModal
 *
 * Completely independent Modal for editing a single, exact month's special reading
 * without touching or coupling to `UpdateMonthlySpecialReadingPage`.
 *
 * Clean Architecture & SOLID:
 * - SRP: Orchestrates the existing `Modal` shell, elevated PIN gate
 *        (`RequireElevatedToken`), reusable form/summary subcomponents, and
 *        2-step `ReadingConfirmationModal`.
 * - OCP: Can be mounted from any reading table or history screen by passing
 *        `{ cadastralKey, yearAndMonth, readingId }`.
 * - DIP: Delegates all fetching, validation, and submission to
 *        `useUpdateMonthlySpecialReadingModal`.
 */
export const UpdateMonthlySpecialReadingModal: React.FC<
  UpdateMonthlySpecialReadingModalProps
> = ({ isOpen, target, onClose, onSuccess }) => {
  const { isModuleSpecialUnlocked } = useAuth();

  const {
    readingInfo,
    summaryReadingInfo,
    activeReading,
    isLoading,
    isSubmitting,
    error,
    notFoundForMonth,
    periodLabel,
    normalizedMonth,
    isCurrentMonth,
    canSave,
    previousReadingInput,
    setPreviousReadingInput,
    currentReadingInput,
    setCurrentReadingInput,
    tipoAjusteId,
    setTipoAjusteId,
    observationInput,
    setObservationInput,
    photosInput,
    setPhotosInput,
    isConfirmModalOpen,
    requestSaveConfirmation,
    confirmUpdate,
    closeConfirmModal,
    reloadTarget
  } = useUpdateMonthlySpecialReadingModal({
    isOpen,
    target,
    isAuthorized: isModuleSpecialUnlocked,
    onSuccess
  });

  if (!isOpen || !target) return null;

  const displayClientName =
    activeReading?.clientName || target.clientName || '';
  const displayCardId = activeReading?.cardId || target.cardId || '';
  const displayReadingId = activeReading?.readingId ?? target.readingId ?? null;

  const handleSafeClose = () => {
    if (!isSubmitting) onClose();
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleSafeClose}
        title={`Editar Lectura · ${periodLabel || normalizedMonth}`}
        description={`Actualización especial para la acometida ${target.cadastralKey} (${normalizedMonth})`}
        icon={<CalendarClock size={18} />}
        headerColor="orange"
        size="xl"
        footer={
          <div className="umsr-modal__footer">
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={handleSafeClose}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>

            {isModuleSpecialUnlocked && (
              <Button
                type="button"
                variant="primary"
                color="primary"
                size="xs"
                leftIcon={<Save size={14} />}
                onClick={requestSaveConfirmation}
                disabled={!canSave || isSubmitting}
                isLoading={isSubmitting}
              >
                Guardar cambios
              </Button>
            )}
          </div>
        }
      >
        <div className="umsr-modal__body">
          {/* Context target banner — locked to exact month & connection */}
          <div className="umsr-modal__target-bar">
            <div className="umsr-modal__target-chips">
              <ColorChip
                label={`Acometida: ${target.cadastralKey}`}
                color="var(--palette-sky)"
                variant="soft"
                size="xs"
                icon={<Key size={11} />}
              />
              <ColorChip
                label={periodLabel || normalizedMonth}
                color="var(--palette-amber)"
                variant="soft"
                size="xs"
                icon={<Calendar size={11} />}
              />
              {displayReadingId !== null && (
                <ColorChip
                  label={`Lectura #${displayReadingId}`}
                  color="var(--palette-slate)"
                  variant="soft"
                  size="xs"
                  icon={<Hash size={11} />}
                />
              )}
            </div>

            {displayClientName && (
              <ClientLabelInfo
                clientName={displayClientName}
                clientId={displayCardId}
              />
            )}
          </div>

          {/* Elevated security PIN gate */}
          <RequireElevatedToken fallbackMessage="La edición especial de lecturas por mes requiere autorización elevada. Ingresa tu PIN de seguridad para continuar.">
            {isLoading && (
              <div className="umsr-modal__loading">
                <CircularProgress
                  label={`Cargando lectura de ${periodLabel || normalizedMonth}...`}
                />
              </div>
            )}

            {!isLoading && error && (
              <div className="umsr-modal__state">
                <Alert
                  type="error"
                  title="Error al cargar la lectura"
                  message={error}
                  dismissible={false}
                />
                <div className="umsr-modal__retry">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    leftIcon={<RefreshCw size={13} />}
                    onClick={reloadTarget}
                  >
                    Reintentar
                  </Button>
                </div>
              </div>
            )}

            {!isLoading && !error && notFoundForMonth && (
              <EmptyState
                variant="warning"
                minHeight="220px"
                message={`Sin lectura editable en ${periodLabel || normalizedMonth}`}
                description={`No se encontró una lectura habilitada para actualizar en la clave catastral ${target.cadastralKey} para el período ${normalizedMonth}.`}
              />
            )}

            {!isLoading && activeReading && !activeReading.permitReading && (
              <div className="umsr-modal__blocked">
                <Alert
                  type="error"
                  title="Conexión bloqueada para lectura"
                  message="Esta conexión no permite modificaciones de lectura en su estado actual."
                  dismissible={false}
                />
                <div className="umsr-modal__blocked-card">
                  <div className="umsr-modal__blocked-head">
                    <ShieldAlert size={16} />
                    <span>Estado actual de la conexión</span>
                  </div>
                  <div className="umsr-modal__blocked-state">
                    <Tag size={14} />
                    <strong>
                      {activeReading.connectionStateName
                        ? activeReading.connectionStateName
                            .replace(/_/g, ' ')
                            .replace(/([A-Z])/g, ' $1')
                            .trim()
                        : 'Estado Desconocido'}
                    </strong>
                  </div>
                  {activeReading.connectionStateDescription && (
                    <p className="umsr-modal__blocked-desc">
                      {activeReading.connectionStateDescription}
                    </p>
                  )}
                </div>
              </div>
            )}

            {!isLoading && activeReading && activeReading.permitReading && (
              <div className="umsr-modal__editor">
                {!isCurrentMonth && (
                  <Alert
                    type="warning"
                    size="small"
                    dismissible={false}
                    title={`Advertencia de Facturación — Período Anterior (${periodLabel})`}
                    message="Esta lectura pertenece a un mes anterior y podría haber sido facturada. Verifica los valores y respalda el ajuste con una justificación clara."
                  />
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

                <AdditionalInfoAccordion info={activeReading} />
              </div>
            )}
          </RequireElevatedToken>
        </div>
      </Modal>

      {/* 2-step safety confirmation modal */}
      {activeReading && (
        <ReadingConfirmationModal
          isOpen={isConfirmModalOpen}
          onClose={closeConfirmModal}
          onConfirm={confirmUpdate}
          readingInfo={activeReading}
          previousReadingInput={previousReadingInput}
          currentReadingInput={currentReadingInput}
          observationInput={observationInput}
          isSubmitting={isSubmitting}
          method="update"
        />
      )}
    </>
  );
};
