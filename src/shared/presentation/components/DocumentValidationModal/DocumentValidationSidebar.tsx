/**
 * DocumentValidationSidebar
 *
 * SRP: Renders the selectable list of documents with live draft status badges
 *      and unsaved-change indicators.
 */
import React from 'react';
import { FileText } from 'lucide-react';
import {
  DOCUMENT_VALIDATION_STATUS_CONFIG,
  normalizeDocumentValidationStatus
} from './statusConfig';
import type { DocumentDecisionDraft, ValidationDocumentItem } from './types';
import { Divider } from '../divider/Divider';

interface DocumentValidationSidebarProps {
  documents: readonly ValidationDocumentItem[];
  activeIdx: number;
  decisions: Record<string, DocumentDecisionDraft>;
  isDocumentEdited: (doc: ValidationDocumentItem) => boolean;
  onSelectIndex: (index: number) => void;
}

export const DocumentValidationSidebar: React.FC<
  DocumentValidationSidebarProps
> = ({ documents, activeIdx, decisions, isDocumentEdited, onSelectIndex }) => {
  return (
    <aside className="dvm-sidebar" aria-label="Lista de documentos">
      <div className="dvm-sidebar-title-content">
        <p className="dvm-sidebar-title">
          {documents.length} documento{documents.length !== 1 ? 's' : ''}
        </p>
      </div>

      <Divider variant="dashed" />

      {documents.map((doc, idx) => {
        const expectedStatus = normalizeDocumentValidationStatus(doc.status);
        const draft = decisions[doc.id] ?? {
          status: expectedStatus,
          observation: doc.observation ?? ''
        };
        const statusCfg =
          DOCUMENT_VALIDATION_STATUS_CONFIG[draft.status] ??
          DOCUMENT_VALIDATION_STATUS_CONFIG.PENDIENTE;
        const edited = isDocumentEdited(doc);

        return (
          <button
            key={doc.id}
            type="button"
            className={`sdp-sidebar-doc-item dvm-doc-item${idx === activeIdx ? ' dvm-doc-item--active' : ''}`}
            onClick={() => onSelectIndex(idx)}
          >
            <div className="dvm-doc-item-header">
              <div className="dvm-doc-item-title">
                <FileText size={15} className="dvm-doc-item-icon" />
                <span className="dvm-doc-name" title={doc.title}>
                  {doc.title}
                </span>
              </div>
              {edited && (
                <span className="dvm-edited-dot" title="Cambios sin guardar" />
              )}
            </div>

            {(doc.fileName || doc.fileSizeLabel) && (
              <span
                className="dvm-doc-sub"
                title={
                  doc.fileSizeLabel
                    ? `${doc.fileName} · ${doc.fileSizeLabel}`
                    : doc.fileName
                }
              >
                {doc.fileName}
                {doc.fileSizeLabel ? ` · ${doc.fileSizeLabel}` : ''}
              </span>
            )}

            <span
              className="dvm-doc-estado"
              style={{ color: statusCfg.color, background: statusCfg.bg }}
            >
              {statusCfg.icon} {statusCfg.label}
            </span>
          </button>
        );
      })}
    </aside>
  );
};
