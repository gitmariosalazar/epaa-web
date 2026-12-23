/**
 * UploadSignedInspectionReportModal — Fase 9 (Paso previo al dictamen)
 *
 * Clean Architecture (Presentation View):
 *   Thin declarative modal reusing `DocumentUploadCard` and delegating all
 *   state, validation, and use-case orchestration to
 *   `useUploadSignedInspectionReportViewModel`. Zero `any`.
 */
import React, { useState } from 'react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Alert } from '@/shared/presentation/components/Alert';
import {
  DocumentUploadCard,
  type DocumentUploadCardLabels
} from '@/shared/presentation/components/DocumentUploadCard';
import {
  Clock,
  Download,
  Eye,
  FileCheck2,
  Upload,
  X
} from 'lucide-react';
import { SIGNED_INSPECTION_REPORT_DOCUMENT_REQUIREMENT } from '../../domain/constants/InspectionReportSigningConfig';
import {
  useUploadSignedInspectionReportViewModel,
  type UploadSignedInspectionReportViewModelDependencies
} from '../hooks/useUploadSignedInspectionReportViewModel';
import { SignedInspectionReportPreviewModal } from './inspection-report/SignedInspectionReportPreviewModal';
import '../styles/ActionModal.css';
import '../styles/SignContractModal.css';

export interface UploadSignedInspectionReportModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly reportId: string;
  readonly solicitudId?: string;
  readonly solicitudNumero: string;
  readonly userId: string;
  readonly existingSignedReportUrl?: string | null;
  readonly onOpenGeneratePdf?: () => void;
  readonly onSuccess: () => void;
  /** Optional dependency injection for testing or custom use cases (DIP) */
  readonly dependencies?: UploadSignedInspectionReportViewModelDependencies;
}

const SIGNED_REPORT_UPLOAD_LABELS: DocumentUploadCardLabels = Object.freeze({
  mandatoryBadge: 'Obligatorio',
  uploadedBadge: 'Adjuntado',
  uploadCta: 'Subir solicitud / informe PDF firmado',
  draggingCta: 'Suelta el PDF firmado aquí',
  dragHint: 'o arrastra el archivo aquí',
  readyStatus: 'Listo para subir',
  previewAction: 'Ver',
  replaceAction: 'Cambiar',
  removeActionTitle: 'Quitar archivo'
});

export const UploadSignedInspectionReportModal: React.FC<
  UploadSignedInspectionReportModalProps
> = ({
  isOpen,
  onClose,
  reportId,
  solicitudId,
  solicitudNumero,
  userId,
  existingSignedReportUrl,
  onOpenGeneratePdf,
  onSuccess,
  dependencies
}) => {
  const [previewExistingOpen, setPreviewExistingOpen] = useState(false);

  const { state, handlers } = useUploadSignedInspectionReportViewModel({
    reportId,
    solicitudId,
    userId,
    onSuccess,
    onClose,
    dependencies
  });

  if (!isOpen) return null;

  const hasExistingSigned = Boolean(existingSignedReportUrl?.trim());

  return (
    <>
      <div className="action-modal-overlay" onClick={handlers.handleClose}>
        <div
          className="action-modal sign-contract-modal"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="action-modal__header action-modal__header--green">
            <div className="action-modal__header-icon">
              <FileCheck2 size={20} />
            </div>
            <div>
              <h3 className="action-modal__title">
                {hasExistingSigned
                  ? 'Reemplazar Solicitud / Informe PDF Firmado'
                  : 'Subir Solicitud / Informe PDF Firmado'}
              </h3>
              <p className="action-modal__subtitle">
                Solicitud {solicitudNumero} · Fase 9 — Firmas Departamentales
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
            <Alert
              type="info"
              size="small"
              dismissible={false}
              message="Cargue el PDF de la Hoja Oficial EPAA-SERV con las firmas correspondientes (Dpt. Agua Potable, Dpt. Alcantarillado, Jefe de Comercialización y Director Técnico). Una vez cargado, se habilitará el botón para emitir el dictamen."
            />

            {(onOpenGeneratePdf || hasExistingSigned) && (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  alignItems: 'center'
                }}
              >
                {onOpenGeneratePdf && (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    leftIcon={<Download size={14} />}
                    onClick={() => {
                      handlers.handleClose();
                      onOpenGeneratePdf();
                    }}
                    disabled={state.loading}
                  >
                    Generar / Descargar PDF para Firmas
                  </Button>
                )}
                {hasExistingSigned && (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    leftIcon={<Eye size={14} />}
                    onClick={() => setPreviewExistingOpen(true)}
                    disabled={state.loading}
                  >
                    Ver PDF Firmado Actual
                  </Button>
                )}
              </div>
            )}

            <div className="action-modal__field">
              <label className="action-modal__label">
                <Upload size={13} /> Solicitud / Informe Técnico PDF Firmado *
              </label>
              <DocumentUploadCard
                requirement={SIGNED_INSPECTION_REPORT_DOCUMENT_REQUIREMENT}
                index={0}
                file={state.signedReportFile}
                disabled={state.loading}
                accent="emerald"
                error={state.fileError}
                labels={SIGNED_REPORT_UPLOAD_LABELS}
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
                disabled={state.loading || !state.signedReportFile}
                leftIcon={
                  state.loading ? (
                    <Clock size={15} className="spin-icon" />
                  ) : (
                    <FileCheck2 size={15} />
                  )
                }
              >
                {state.loading
                  ? 'Subiendo documento...'
                  : hasExistingSigned
                    ? 'Actualizar PDF Firmado'
                    : 'Subir PDF Firmado'}
              </Button>
            </div>
          </form>
        </div>
      </div>

      {hasExistingSigned && previewExistingOpen && (
        <SignedInspectionReportPreviewModal
          isOpen={previewExistingOpen}
          onClose={() => setPreviewExistingOpen(false)}
          signedReportUrl={existingSignedReportUrl}
          solicitudNumero={solicitudNumero}
        />
      )}
    </>
  );
};
