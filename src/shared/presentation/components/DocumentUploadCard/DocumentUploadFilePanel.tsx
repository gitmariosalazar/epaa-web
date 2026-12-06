/**
 * DocumentUploadFilePanel
 *
 * SRP: Renders the attached-file confirmation panel with file kind icon,
 *      truncated filename, extension/size metadata, and Ver/Cambiar/Quitar actions.
 */
import React from 'react';
import {
  Eye,
  FileImage,
  FileText,
  Paperclip,
  RefreshCw,
  Trash2
} from 'lucide-react';
import {
  extractDocumentFileExtension,
  formatDocumentFileSize,
  resolveDocumentFileKind
} from '@/shared/domain/utils/DocumentFileUtils';
import type { ResolvedDocumentUploadCardLabels } from './types';

interface DocumentUploadFilePanelProps {
  readonly file: File;
  readonly disabled: boolean;
  readonly labels: ResolvedDocumentUploadCardLabels;
  readonly onPreview: () => void;
  readonly onReplace: () => void;
  readonly onRemove: () => void;
}

const renderFileKindIcon = (file: File): React.ReactNode => {
  const kind = resolveDocumentFileKind(file);
  if (kind === 'image') return <FileImage size={18} />;
  if (kind === 'pdf') return <FileText size={18} />;
  return <Paperclip size={18} />;
};

export const DocumentUploadFilePanel: React.FC<
  DocumentUploadFilePanelProps
> = ({ file, disabled, labels, onPreview, onReplace, onRemove }) => {
  const extension =
    extractDocumentFileExtension(file.name) || labels.fallbackExtensionLabel;

  return (
    <div className="doc-upload-card__uploaded-panel">
      <div className="doc-upload-card__file-row">
        <div className="doc-upload-card__file-icon">
          {renderFileKindIcon(file)}
        </div>
        <div className="doc-upload-card__file-info">
          <span className="doc-upload-card__file-name" title={file.name}>
            {file.name}
          </span>
          <span className="doc-upload-card__file-meta">
            <span className="doc-upload-card__file-ext">{extension}</span>
            <span>{formatDocumentFileSize(file.size)}</span>
            <span>· {labels.readyStatus}</span>
          </span>
        </div>
      </div>

      <div className="doc-upload-card__file-actions">
        <button
          type="button"
          className="doc-upload-card__action-btn"
          onClick={onPreview}
          disabled={disabled}
        >
          <Eye size={13} />
          <span>{labels.previewAction}</span>
        </button>
        <button
          type="button"
          className="doc-upload-card__action-btn"
          onClick={onReplace}
          disabled={disabled}
        >
          <RefreshCw size={13} />
          <span>{labels.replaceAction}</span>
        </button>
        <button
          type="button"
          className="doc-upload-card__action-btn doc-upload-card__action-btn--danger"
          onClick={onRemove}
          disabled={disabled}
          title={labels.removeActionTitle}
          aria-label={`${labels.removeActionTitle} ${file.name}`}
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
};
