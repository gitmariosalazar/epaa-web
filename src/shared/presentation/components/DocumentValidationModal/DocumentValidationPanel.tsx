/**
 * DocumentValidationPanel
 *
 * SRP: Renders the right-hand analyst validation form (decision buttons,
 *      per-document observation + quick templates, optional general audit comment,
 *      live validation summary, and save action).
 */
import React from 'react';
import {
  CheckCircle,
  CheckCircle2,
  Clock,
  Loader2,
  Save,
  XCircle
} from 'lucide-react';
import { Button } from '../Button/Button';
import type {
  DocumentDecisionDraft,
  DocumentValidationStatus,
  DocumentValidationStatusCounts
} from './types';

interface DocumentValidationPanelProps {
  documentTitle: string;
  activeDecision: DocumentDecisionDraft;
  quickObservations: readonly string[];
  allowApproveAll: boolean;
  allowPendingOption: boolean;
  showStatusCounts: boolean;
  statusCounts: DocumentValidationStatusCounts;
  showGeneralComment: boolean;
  generalComment: string;
  generalCommentLabel: string;
  generalCommentPlaceholder: string;
  hasChanges: boolean;
  hasErrors: boolean;
  hasPending: boolean;
  requireAllDecided: boolean;
  includePendingInSubmit: boolean;
  decidedCount: number;
  canSubmit: boolean;
  isSaving: boolean;
  onStatusChange: (status: DocumentValidationStatus) => void;
  onObservationChange: (value: string) => void;
  onGeneralCommentChange: (value: string) => void;
  onApproveAll: () => void;
  onSave: () => void;
}

const MAX_OBSERVATION_LENGTH = 300;
const MAX_GENERAL_COMMENT_LENGTH = 500;

export const DocumentValidationPanel: React.FC<
  DocumentValidationPanelProps
> = ({
  documentTitle,
  activeDecision,
  quickObservations,
  allowApproveAll,
  allowPendingOption,
  showStatusCounts,
  statusCounts,
  showGeneralComment,
  generalComment,
  generalCommentLabel,
  generalCommentPlaceholder,
  hasChanges,
  hasErrors,
  hasPending,
  requireAllDecided,
  includePendingInSubmit,
  decidedCount,
  canSubmit,
  isSaving,
  onStatusChange,
  onObservationChange,
  onGeneralCommentChange,
  onApproveAll,
  onSave
}) => {
    return (
      <aside
        className="dvm-validation-panel"
        aria-label="Panel de validación de documento"
      >
        <div className="dvm-validation-header">
          <div className="dvm-validation-header-top">
            <div className="dvm-validation-header-text">
              <h4 className="dvm-validation-title">Validación de Documento</h4>
              <p className="dvm-validation-subtitle" title={documentTitle}>
                {documentTitle}
              </p>
            </div>
            {allowApproveAll && (
              <Button
                type="button"
                size="xs"
                variant="outline"
                color="success"
                onClick={onApproveAll}
                disabled={isSaving}
                leftIcon={<CheckCircle2 size={13} />}
                title="Marcar todos los documentos como aprobados"
              >
                Aprobar todos
              </Button>
            )}
          </div>
        </div>

        <div className="dvm-validation-form">
          <div>
            <label className="dvm-validation-label">
              Decisión de Validación
            </label>
            <div
              className={`dvm-validation-buttons${allowPendingOption ? ' dvm-validation-buttons--three' : ''}`}
            >
              <Button
                type="button"
                className={`dvm-validation-btn dvm-validation-btn--approve${activeDecision.status === 'APROBADO' ? ' active' : ''}`}
                onClick={() => onStatusChange('APROBADO')}
              >
                <CheckCircle size={15} />
                <span>Aprobar</span>
              </Button>
              <Button
                type="button"
                className={`dvm-validation-btn dvm-validation-btn--reject${activeDecision.status === 'RECHAZADO' ? ' active' : ''}`}
                onClick={() => onStatusChange('RECHAZADO')}
              >
                <XCircle size={15} />
                <span>Rechazar</span>
              </Button>
              {allowPendingOption && (
                <Button
                  type="button"
                  className={`dvm-validation-btn dvm-validation-btn--pending${activeDecision.status === 'PENDIENTE' ? ' active' : ''}`}
                  onClick={() => onStatusChange('PENDIENTE')}
                >
                  <Clock size={15} />
                  <span>Pendiente</span>
                </Button>
              )}
            </div>
          </div>

          <div className="dvm-observation-section">
            <div className="dvm-observation-header">
              <label className="dvm-validation-label">
                Observación{' '}
                {activeDecision.status === 'RECHAZADO' && (
                  <span className="dvm-required-star">*</span>
                )}
              </label>
              <span className="dvm-char-count">
                {activeDecision.observation.length} / {MAX_OBSERVATION_LENGTH}
              </span>
            </div>
            <textarea
              className="dvm-textarea"
              value={activeDecision.observation}
              onChange={(e) => onObservationChange(e.target.value)}
              placeholder={
                activeDecision.status === 'RECHAZADO'
                  ? 'Explique claramente el motivo del rechazo (obligatorio)...'
                  : 'Añada una observación opcional...'
              }
              maxLength={MAX_OBSERVATION_LENGTH}
            />

            {quickObservations.length > 0 && (
              <div className="dvm-quick-obs">
                <span className="dvm-quick-obs-title">Plantillas rápidas:</span>
                <div className="dvm-quick-obs-tags">
                  {quickObservations.map((obsText) => (
                    <button
                      key={obsText}
                      type="button"
                      className="dvm-quick-tag"
                      onClick={() => onObservationChange(obsText)}
                    >
                      {obsText}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {showGeneralComment && (
            <div className="dvm-observation-section dvm-general-comment-section">
              <div className="dvm-observation-header">
                <label className="dvm-validation-label">
                  {generalCommentLabel}
                </label>
                <span className="dvm-char-count">
                  {generalComment.length} / {MAX_GENERAL_COMMENT_LENGTH}
                </span>
              </div>
              <textarea
                className="dvm-textarea dvm-textarea--compact"
                value={generalComment}
                onChange={(e) => onGeneralCommentChange(e.target.value)}
                placeholder={generalCommentPlaceholder}
                maxLength={MAX_GENERAL_COMMENT_LENGTH}
              />
            </div>
          )}
        </div>

        <div className="dvm-validation-footer">
          {showStatusCounts && (
            <div className="dvm-status-counts">
              <span className="dvm-count-pill dvm-count-pill--approved">
                Aprobados: {statusCounts.approved}
              </span>
              <span className="dvm-count-pill dvm-count-pill--rejected">
                Rechazados: {statusCounts.rejected}
              </span>
              <span className="dvm-count-pill dvm-count-pill--pending">
                Pendientes: {statusCounts.pending}
              </span>
            </div>
          )}

          <div className="dvm-validation-summary">
            {hasChanges ? (
              <span className="dvm-summary-text">
                Tiene cambios pendientes por guardar.
              </span>
            ) : (
              <span className="dvm-summary-text dvm-summary-text--empty">
                No hay cambios sin guardar.
              </span>
            )}
            {hasErrors && (
              <span className="dvm-error-text">
                * Ingrese observación para los documentos rechazados.
              </span>
            )}
            {requireAllDecided && hasPending && (
              <span className="dvm-error-text">
                * Debe validar todos los documentos.
              </span>
            )}
            {!requireAllDecided &&
              !includePendingInSubmit &&
              hasChanges &&
              decidedCount === 0 && (
                <span className="dvm-error-text">
                  * Apruebe o rechace al menos un documento.
                </span>
              )}
          </div>

          <Button
            type="button"
            disabled={!canSubmit || isSaving}
            onClick={onSave}
            leftIcon={<Save size={15} />}
            variant="dashed"
            isLoading={isSaving}
            color="primary"
            size="sm"
            fullWidth
          >
            {isSaving ? (
              <div className="dvm-saving-label">
                <Loader2 className="dvm-spinner" size={15} />
                <span>Guardando...</span>
              </div>
            ) : (
              <span>Guardar Validación</span>
            )}
          </Button>
        </div>
      </aside>
    );
  };
