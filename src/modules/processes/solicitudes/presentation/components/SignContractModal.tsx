/**
 * SignContractModal — Fase 11
 *
 * Clean Architecture (Presentation View):
 *   Thin declarative component that reuses the shared `DocumentUploadCard`
 *   and delegates all state, validation, and use-case orchestration to
 *   `useSignContractViewModel`. Zero `any`.
 */
import React from 'react';
import { Button } from '@/shared/presentation/components/Button/Button';
import {
  DocumentUploadCard,
  type DocumentUploadCardLabels
} from '@/shared/presentation/components/DocumentUploadCard';
import { FileCheck, X, Clock, Upload } from 'lucide-react';
import {
  CONTRACT_SIGNATURE_OPTIONS,
  SIGNED_CONTRACT_DOCUMENT_REQUIREMENT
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
  solicitudId?: string;
  solicitudNumero: string;
  userId: string;
  onSuccess: () => void;
  /** Optional dependency injection for testing or custom use cases (DIP) */
  dependencies?: SignContractViewModelDependencies;
}

const SIGNED_CONTRACT_UPLOAD_LABELS: DocumentUploadCardLabels = Object.freeze({
  mandatoryBadge: 'Obligatorio',
  uploadedBadge: 'Adjuntado',
  uploadCta: 'Subir contrato firmado',
  draggingCta: 'Suelta el contrato aquí',
  dragHint: 'o arrastra el archivo aquí',
  readyStatus: 'Listo para enviar',
  previewAction: 'Ver',
  replaceAction: 'Cambiar',
  removeActionTitle: 'Quitar archivo'
});

export const SignContractModal: React.FC<SignContractModalProps> = ({
  isOpen,
  onClose,
  contractId,
  solicitudId,
  solicitudNumero,
  userId,
  onSuccess,
  dependencies
}) => {
  const { state, setters, handlers } = useSignContractViewModel({
    contractId,
    solicitudId,
    userId,
    onSuccess,
    onClose,
    dependencies
  });

  if (!isOpen) return null;

  return (
    <div className="action-modal-overlay" onClick={handlers.handleClose}>
      <div
        className="action-modal sign-contract-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="action-modal__header action-modal__header--green">
          <div className="action-modal__header-icon">
            <FileCheck size={20} />
          </div>
          <div>
            <h3 className="action-modal__title">
              Registrar Firma del Contrato
            </h3>
            <p className="action-modal__subtitle">
              Solicitud {solicitudNumero} · Fase 11
            </p>
          </div>
          <button
            type="button"
            className="action-modal__close"
            onClick={handlers.handleClose}
            disabled={state.loading}
          >
            <X size={18} />
          </button>
        </div>

        <form
          className="action-modal__body sign-contract-modal__body"
          onSubmit={handlers.handleSubmit}
        >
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
                    <span className="action-modal__radio-desc">{opt.desc}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="action-modal__field">
            <label className="action-modal__label">
              <Upload size={13} /> Documento del Contrato Firmado *
            </label>
            <DocumentUploadCard
              requirement={SIGNED_CONTRACT_DOCUMENT_REQUIREMENT}
              index={0}
              file={state.signedContractFile}
              disabled={state.loading}
              accent="emerald"
              error={state.fileError}
              labels={SIGNED_CONTRACT_UPLOAD_LABELS}
              onSelectFile={handlers.handleSelectFile}
              onRemoveFile={handlers.handleRemoveFile}
              onValidationError={handlers.handleValidationError}
              className="sign-contract-modal__upload-card"
            />
          </div>

          <div className="action-modal__actions">
            <Button
              variant="dashed"
              type="button"
              size="xs"
              onClick={handlers.handleClose}
              disabled={state.loading}
            >
              Cancelar
            </Button>
            <Button
              variant="dashed"
              type="submit"
              size="xs"
              disabled={state.loading || !state.signedContractFile}
              leftIcon={
                state.loading ? (
                  <Clock size={15} className="spin-icon" />
                ) : (
                  <FileCheck size={15} />
                )
              }
            >
              {state.loading ? 'Subiendo y registrando...' : 'Registrar Firma'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
