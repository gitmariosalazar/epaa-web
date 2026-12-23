/**
 * SignContractModal — Fase 11
 *
 * Clean Architecture (Presentation View):
 *   Thin declarative component that lets the client or operator:
 *     1. Preview/download the 2 generated official PDFs ready for signature
 *        (`Contrato de Agua Potable EPAA-AA-FCO-07` & `Contrato de Canalización EPAA-AA-FCO-08`).
 *     2. Upload BOTH signed contract PDFs via reusable `DocumentUploadCard`s.
 *   All state, validation, and use-case orchestration live in `useSignContractViewModel`.
 *   Zero `any`.
 */
import React, { useState } from 'react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import {
  DocumentUploadCard,
  type DocumentUploadCardLabels
} from '@/shared/presentation/components/DocumentUploadCard';
import { DocumentPreviewModal } from '@/shared/presentation/components/DocumentPreviewModal/DocumentPreviewModal';
import { useDocumentPreview } from '@/modules/documents/presentation/hooks/useDocumentPreview';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Droplets,
  FileCheck,
  Layers,
  RotateCcw,
  Upload
} from 'lucide-react';
import { Alert } from '@/shared/presentation/components/Alert';
import {
  CONTRACT_SIGNATURE_OPTIONS,
  SEWER_CONTRACT_DOCUMENT_REQUIREMENT,
  WATER_CONTRACT_DOCUMENT_REQUIREMENT
} from '../../domain/constants/ContractSigningConfig';
import {
  useSignContractViewModel,
  type SignContractViewModelDependencies
} from '../hooks/useSignContractViewModel';
import '../styles/ActionModal.css';
import '../styles/SignContractModal.css';

interface SignContractModalProps {
  isOpen: boolean;
  onClose: () => void;
  contractId: string;
  contractNumber?: string | null;
  solicitudId?: string;
  solicitudNumero: string;
  userId: string;
  waterGeneratedContractUrl?: string | null;
  sewerGeneratedContractUrl?: string | null;
  waterSignedContractUrl?: string | null;
  sewerSignedContractUrl?: string | null;
  existingSignedContractUrl?: string | null;
  currentSignatureStatus?: string | null;
  currentSignatureObservation?: string | null;
  onSuccess: () => void;
  /** Optional dependency injection for testing or custom use cases (DIP) */
  dependencies?: SignContractViewModelDependencies;
}

const WATER_UPLOAD_LABELS: DocumentUploadCardLabels = Object.freeze({
  mandatoryBadge: 'Agua Potable',
  uploadedBadge: 'Adjuntado',
  uploadCta: 'Subir Contrato de Agua Potable firmado',
  draggingCta: 'Suelta el PDF aquí',
  dragHint: 'o arrastra el archivo aquí',
  readyStatus: 'Listo para enviar',
  previewAction: 'Ver',
  replaceAction: 'Cambiar',
  removeActionTitle: 'Quitar archivo'
});

const SEWER_UPLOAD_LABELS: DocumentUploadCardLabels = Object.freeze({
  mandatoryBadge: 'Canalización',
  uploadedBadge: 'Adjuntado',
  uploadCta: 'Subir Contrato de Canalización firmado',
  draggingCta: 'Suelta el PDF aquí',
  dragHint: 'o arrastra el archivo aquí',
  readyStatus: 'Listo para enviar',
  previewAction: 'Ver',
  replaceAction: 'Cambiar',
  removeActionTitle: 'Quitar archivo'
});

interface ActiveContractPreview {
  readonly url: string;
  readonly title: string;
  readonly fileName: string;
}

export const SignContractModal: React.FC<SignContractModalProps> = ({
  isOpen,
  onClose,
  contractId,
  contractNumber,
  solicitudId,
  solicitudNumero,
  userId,
  waterGeneratedContractUrl,
  sewerGeneratedContractUrl,
  waterSignedContractUrl,
  sewerSignedContractUrl,
  existingSignedContractUrl,
  currentSignatureStatus,
  currentSignatureObservation,
  onSuccess,
  dependencies
}) => {
  const [activePreview, setActivePreview] =
    useState<ActiveContractPreview | null>(null);

  const {
    blobUrl: previewBlobUrl,
    mimeType: previewMimeType,
    loading: previewLoading,
    error: previewError
  } = useDocumentPreview(undefined, activePreview?.url);

  const { state, setters, handlers } = useSignContractViewModel({
    contractId,
    solicitudId,
    userId,
    existingWaterSignedUrl: waterSignedContractUrl,
    existingSewerSignedUrl: sewerSignedContractUrl,
    existingSignedUrl: existingSignedContractUrl,
    onSuccess,
    onClose,
    dependencies
  });

  if (!isOpen) return null;

  const hasReadyDocuments = Boolean(
    waterGeneratedContractUrl?.trim() ||
      sewerGeneratedContractUrl?.trim() ||
      waterSignedContractUrl?.trim() ||
      sewerSignedContractUrl?.trim()
  );

  const safeNumber = (contractNumber || solicitudNumero || 'contrato').replace(
    /[^a-zA-Z0-9_-]/g,
    ''
  );
  const formId = `sign-contract-form-${contractId}`;

  const handleModalClose = () => {
    if (activePreview) {
      setActivePreview(null);
      return;
    }
    if (state.isBusy) return;
    handlers.handleClose();
  };

  const canObserveClientSignature =
    currentSignatureStatus !== 'COMPLETO' &&
    (currentSignatureStatus === 'FIRMADO_USUARIO' ||
      state.hasExistingSignedDocuments);

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleModalClose}
        title="Registrar Firma de Contratos"
        description={`${contractNumber ? `Contrato ${contractNumber} · ` : ''}Solicitud ${solicitudNumero} · Fase 11`}
        icon={<FileCheck size={20} color="#ffffff" />}
        headerColor="green"
        size="lg"
        footer={
          <div className="sign-contract-modal__footer">
            <Button
              variant="dashed"
              type="button"
              size="xs"
              onClick={handlers.handleClose}
              disabled={state.isBusy}
            >
              Cancelar
            </Button>
            <Button
              variant="dashed"
              type="submit"
              form={formId}
              size="xs"
              disabled={state.isBusy || !state.canSubmit}
              leftIcon={
                state.loading ? (
                  <Clock size={15} className="spin-icon" />
                ) : (
                  <FileCheck size={15} />
                )
              }
            >
              {state.loading
                ? 'Procesando firma...'
                : state.hasExistingSignedDocuments &&
                    !state.waterSignedFile &&
                    !state.sewerSignedFile
                  ? 'Confirmar y Formalizar Contrato'
                  : 'Registrar Firma'}
            </Button>
          </div>
        }
      >
        <form
          id={formId}
          className="action-modal__body sign-contract-modal__body"
          onSubmit={handlers.handleSubmit}
        >
            {currentSignatureObservation?.trim() && (
              <Alert
                type="warning"
                size="small"
                dismissible={false}
                message={`Última observación enviada al cliente: ${currentSignatureObservation}`}
              />
            )}

            {state.hasExistingSignedDocuments && (
              <Alert
                type="success"
                size="small"
                dismissible={false}
                message={
                  currentSignatureStatus === 'FIRMADO_USUARIO'
                    ? 'El cliente ya subió los contratos firmados. Revíselos arriba y seleccione "Firmado por EPAA-AA" o "Completo — Ambas Partes" para formalizar y avanzar a instalación (opcionalmente puede adjuntar los PDFs contrafirmados por EPAA).'
                    : 'Ya existen documentos firmados cargados. Puede revisarlos arriba, confirmar la firma o reemplazarlos adjuntando nuevos PDFs.'
                }
              />
            )}

            {/* ── Contratos generados listos para descargar y firmar ── */}
            {hasReadyDocuments && (
              <div className="action-modal__field">
                <label className="action-modal__label">
                  Documentos Listos para Descargar / Firmar
                </label>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '0.5rem'
                  }}
                >
                  {waterGeneratedContractUrl && (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      leftIcon={<Droplets size={13} />}
                      onClick={() =>
                        setActivePreview({
                          url: waterGeneratedContractUrl,
                          title: 'Contrato de Agua Potable (EPAA-AA-FCO-07)',
                          fileName: `contrato-agua-potable-${safeNumber}.pdf`
                        })
                      }
                    >
                      Ver / Descargar Agua Potable (FCO-07)
                    </Button>
                  )}
                  {sewerGeneratedContractUrl && (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      leftIcon={<Layers size={13} />}
                      onClick={() =>
                        setActivePreview({
                          url: sewerGeneratedContractUrl,
                          title: 'Contrato de Canalización (EPAA-AA-FCO-08)',
                          fileName: `contrato-canalizacion-${safeNumber}.pdf`
                        })
                      }
                    >
                      Ver / Descargar Canalización (FCO-08)
                    </Button>
                  )}
                  {waterSignedContractUrl && (
                    <Button
                      type="button"
                      variant="primary"
                      size="xs"
                      leftIcon={<CheckCircle2 size={13} />}
                      onClick={() =>
                        setActivePreview({
                          url: waterSignedContractUrl,
                          title: 'Contrato de Agua Potable Firmado',
                          fileName: `contrato-agua-potable-firmado-${safeNumber}.pdf`
                        })
                      }
                    >
                      Ver Agua Potable Firmado
                    </Button>
                  )}
                  {sewerSignedContractUrl && (
                    <Button
                      type="button"
                      variant="primary"
                      size="xs"
                      leftIcon={<CheckCircle2 size={13} />}
                      onClick={() =>
                        setActivePreview({
                          url: sewerSignedContractUrl,
                          title: 'Contrato de Canalización Firmado',
                          fileName: `contrato-canalizacion-firmado-${safeNumber}.pdf`
                        })
                      }
                    >
                      Ver Canalización Firmado
                    </Button>
                  )}
                </div>
              </div>
            )}

            <div className="action-modal__field">
              <label className="action-modal__label">Estado de Firma</label>
              <div className="action-modal__radio-group">
                {CONTRACT_SIGNATURE_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className={`action-modal__radio${state.signatureStatus === opt.value ? ' action-modal__radio--selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="signatureStatus"
                      value={opt.value}
                      checked={state.signatureStatus === opt.value}
                      disabled={state.loading}
                      onChange={() => setters.setSignatureStatus(opt.value)}
                    />
                    <div>
                      <span className="action-modal__radio-title">
                        {opt.label}
                      </span>
                      <span className="action-modal__radio-desc">
                        {opt.desc}
                      </span>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="action-modal__field">
              <label className="action-modal__label">
                <Upload size={13} /> 1. Contrato de Agua Potable Firmado
                (EPAA-AA-FCO-07)
              </label>
              <DocumentUploadCard
                requirement={WATER_CONTRACT_DOCUMENT_REQUIREMENT}
                index={0}
                file={state.waterSignedFile}
                disabled={state.loading}
                accent="emerald"
                error={state.waterFileError}
                labels={WATER_UPLOAD_LABELS}
                onSelectFile={handlers.handleSelectWaterFile}
                onRemoveFile={handlers.handleRemoveWaterFile}
                onValidationError={handlers.handleWaterValidationError}
                className="sign-contract-modal__upload-card"
              />
            </div>

            <div className="action-modal__field">
              <label className="action-modal__label">
                <Upload size={13} /> 2. Contrato de Canalización Firmado
                (EPAA-AA-FCO-08)
              </label>
              <DocumentUploadCard
                requirement={SEWER_CONTRACT_DOCUMENT_REQUIREMENT}
                index={1}
                file={state.sewerSignedFile}
                disabled={state.isBusy}
                accent="indigo"
                error={state.sewerFileError}
                labels={SEWER_UPLOAD_LABELS}
                onSelectFile={handlers.handleSelectSewerFile}
                onRemoveFile={handlers.handleRemoveSewerFile}
                onValidationError={handlers.handleSewerValidationError}
                className="sign-contract-modal__upload-card"
              />
            </div>

            {canObserveClientSignature && (
              <div className="sign-contract-modal__observe-box">
                <div className="sign-contract-modal__observe-header">
                  <span className="sign-contract-modal__observe-title">
                    <AlertTriangle size={14} />
                    ¿Los contratos firmados tienen errores o firma ilegible?
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    disabled={state.isBusy}
                    leftIcon={<RotateCcw size={13} />}
                    onClick={() =>
                      setters.setShowObservationPanel(
                        !state.showObservationPanel
                      )
                    }
                  >
                    {state.showObservationPanel
                      ? 'Ocultar'
                      : 'Observar / Devolver al Cliente'}
                  </Button>
                </div>

                {state.showObservationPanel && (
                  <div className="sign-contract-modal__observe-form">
                    <textarea
                      className="action-modal__textarea"
                      rows={3}
                      placeholder="Indique qué debe corregir el cliente (ej. firma faltante en la página 3, PDF borroso, falta contrato de canalización)..."
                      value={state.observationReason}
                      disabled={state.isBusy}
                      onChange={(e) =>
                        setters.setObservationReason(e.target.value)
                      }
                    />
                    <div className="sign-contract-modal__observe-actions">
                      <Button
                        type="button"
                        variant="primary"
                        size="xs"
                        disabled={
                          state.isBusy ||
                          state.observationReason.trim().length < 5
                        }
                        leftIcon={
                          state.isObserving ? (
                            <Clock size={13} className="spin-icon" />
                          ) : (
                            <RotateCcw size={13} />
                          )
                        }
                        onClick={() => {
                          void handlers.handleObserveSignature();
                        }}
                      >
                        {state.isObserving
                          ? 'Enviando observación...'
                          : 'Confirmar Observación y Devolver Firma'}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
        </form>
      </Modal>

      {activePreview && (
        <DocumentPreviewModal
          isOpen={Boolean(activePreview)}
          onClose={() => setActivePreview(null)}
          documentUrl={previewBlobUrl}
          mimeType={previewMimeType}
          isLoading={previewLoading}
          loadingMessage="Cargando documento de contrato..."
          errorMessage={previewError}
          title={activePreview.title}
          description={`Solicitud ${solicitudNumero}`}
          fileName={activePreview.fileName}
          onOpenExternal={
            previewBlobUrl
              ? () =>
                  window.open(previewBlobUrl, '_blank', 'noopener,noreferrer')
              : undefined
          }
        />
      )}
    </>
  );
};
