/**
 * DocumentUploadCard
 *
 * Reusable horizontal document upload card with drag-and-drop, inline validation,
 * instant preview/replace/remove controls, accent theming, and Light/Dark mode.
 *
 * Clean Architecture & SOLID:
 * - SRP: Orchestrates focused sub-components (Header, Dropzone, FilePanel) and
 *        delegates interaction/validation state to `useDocumentUploadCard`.
 * - OCP: Extensible via `accent`, `labels`, `extraBadges`, `validator`, and
 *        `previewService` props without modifying component internals.
 * - LSP / DIP: Consumes domain-agnostic `DocumentRequirementItem`,
 *        `IDocumentFileValidator`, and `ILocalFilePreviewService` contracts —
 *        zero coupling to any process module DTO or repository.
 */
import React, { useMemo } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useDocumentUploadCard } from './hooks/useDocumentUploadCard';
import { DocumentUploadHeader } from './DocumentUploadHeader';
import { DocumentUploadDropzone } from './DocumentUploadDropzone';
import { DocumentUploadFilePanel } from './DocumentUploadFilePanel';
import {
  DEFAULT_DOCUMENT_UPLOAD_LABELS,
  type DocumentUploadCardProps,
  type ResolvedDocumentUploadCardLabels
} from './types';
import './DocumentUploadCard.css';

export const DocumentUploadCard: React.FC<DocumentUploadCardProps> = ({
  requirement,
  index,
  stepNumber,
  file,
  disabled = false,
  accent = 'emerald',
  error,
  extraBadges,
  labels,
  validator,
  previewService,
  onSelectFile,
  onRemoveFile,
  onPreviewFile,
  onValidationError,
  className
}) => {
  const resolvedLabels = useMemo<ResolvedDocumentUploadCardLabels>(
    () => ({
      ...DEFAULT_DOCUMENT_UPLOAD_LABELS,
      ...labels
    }),
    [labels]
  );

  const {
    inputRef,
    isDragging,
    isUploaded,
    acceptAttr,
    formatsLabel,
    maxSizeMb,
    displayError,
    handleInputChange,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleOpenPicker,
    handleDropzoneKeyDown,
    handlePreview,
    handleRemove
  } = useDocumentUploadCard({
    allowedExtensions: requirement.allowedExtensions,
    maxSizeMb: requirement.maxSizeMb,
    file,
    disabled,
    externalError: error,
    validator,
    previewService,
    onSelectFile,
    onRemoveFile,
    onPreviewFile,
    onValidationError
  });

  const cardClasses = [
    'doc-upload-card',
    `doc-upload-card--accent-${accent}`,
    isUploaded ? 'doc-upload-card--uploaded' : '',
    isDragging ? 'doc-upload-card--dragging' : '',
    disabled ? 'doc-upload-card--disabled' : '',
    className ?? ''
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={cardClasses}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="doc-upload-card__strip" />

      <div className="doc-upload-card__inner">
        <div className="doc-upload-card__main">
          <DocumentUploadHeader
            requirement={requirement}
            displayNumber={stepNumber ?? index + 1}
            isUploaded={isUploaded}
            extraBadges={extraBadges}
            labels={resolvedLabels}
          />

          <div className="doc-upload-card__control">
            <input
              ref={inputRef}
              type="file"
              className="doc-upload-card__input"
              accept={acceptAttr}
              disabled={disabled}
              onChange={handleInputChange}
              aria-label={`Subir ${requirement.title}`}
            />

            {isUploaded && file ? (
              <DocumentUploadFilePanel
                file={file}
                disabled={disabled}
                labels={resolvedLabels}
                onPreview={handlePreview}
                onReplace={handleOpenPicker}
                onRemove={handleRemove}
              />
            ) : (
              <DocumentUploadDropzone
                isDragging={isDragging}
                disabled={disabled}
                formatsLabel={formatsLabel}
                maxSizeMb={maxSizeMb}
                labels={resolvedLabels}
                onOpenPicker={handleOpenPicker}
                onKeyDown={handleDropzoneKeyDown}
              />
            )}
          </div>
        </div>

        {displayError && (
          <div className="doc-upload-card__error" role="alert">
            <AlertTriangle size={14} />
            <span>{displayError}</span>
          </div>
        )}
      </div>
    </div>
  );
};
