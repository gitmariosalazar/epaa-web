/**
 * DocumentUploadDropzone
 *
 * SRP: Renders the pending-state interactive dropzone with CTA button visual,
 *      allowed formats/max-size hints, and keyboard accessibility.
 */
import React from 'react';
import { UploadCloud } from 'lucide-react';
import type { ResolvedDocumentUploadCardLabels } from './types';

interface DocumentUploadDropzoneProps {
  readonly isDragging: boolean;
  readonly disabled: boolean;
  readonly formatsLabel: string;
  readonly maxSizeMb: number;
  readonly labels: ResolvedDocumentUploadCardLabels;
  readonly onOpenPicker: () => void;
  readonly onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => void;
}

export const DocumentUploadDropzone: React.FC<DocumentUploadDropzoneProps> = ({
  isDragging,
  disabled,
  formatsLabel,
  maxSizeMb,
  labels,
  onOpenPicker,
  onKeyDown
}) => {
  return (
    <div
      className={`doc-upload-card__dropzone ${
        isDragging ? 'doc-upload-card__dropzone--dragging' : ''
      } ${disabled ? 'doc-upload-card__dropzone--disabled' : ''}`}
      onClick={onOpenPicker}
      role="button"
      tabIndex={disabled ? -1 : 0}
      onKeyDown={onKeyDown}
      aria-disabled={disabled}
    >
      <div className="doc-upload-card__cta">
        <UploadCloud size={16} />
        <span>{isDragging ? labels.draggingCta : labels.uploadCta}</span>
      </div>
      <div className="doc-upload-card__hint">
        <span>{formatsLabel}</span>
        <span className="doc-upload-card__hint-sep">•</span>
        <span>
          {labels.maxSizePrefix} {maxSizeMb} MB
        </span>
        <span className="doc-upload-card__hint-sep">•</span>
        <span>{labels.dragHint}</span>
      </div>
    </div>
  );
};
