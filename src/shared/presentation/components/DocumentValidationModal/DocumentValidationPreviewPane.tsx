/**
 * DocumentValidationPreviewPane
 *
 * SRP: Renders active document metadata bar, PDF/Image/fallback viewer canvas,
 *      download & external-open actions, and multi-document prev/next navigation.
 */
import React from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Loader2
} from 'lucide-react';
import { Button } from '../Button/Button';
import { DOCUMENT_VALIDATION_STATUS_CONFIG } from './statusConfig';
import type { DocumentDecisionDraft, ValidationDocumentItem } from './types';

interface DocumentValidationPreviewPaneProps {
  activeDoc: ValidationDocumentItem;
  activeDecision: DocumentDecisionDraft;
  activeIdx: number;
  totalDocuments: number;
  previewUrl: string | null;
  previewMimeType: string | null;
  loadingPreview: boolean;
  previewError: string | null;
  isDownloading: boolean;
  onDownload: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export const DocumentValidationPreviewPane: React.FC<
  DocumentValidationPreviewPaneProps
> = ({
  activeDoc,
  activeDecision,
  activeIdx,
  totalDocuments,
  previewUrl,
  previewMimeType,
  loadingPreview,
  previewError,
  isDownloading,
  onDownload,
  onPrev,
  onNext
}) => {
  const activeEstadoCfg =
    DOCUMENT_VALIDATION_STATUS_CONFIG[activeDecision.status] ??
    DOCUMENT_VALIDATION_STATUS_CONFIG.PENDIENTE;

  const normalizedMime = (previewMimeType ?? activeDoc.mimeType ?? '').toLowerCase();
  const isImage = normalizedMime.startsWith('image/');
  const isPdf =
    !isImage &&
    (normalizedMime.includes('pdf') ||
      activeDoc.fileName.toLowerCase().endsWith('.pdf'));

  return (
    <section className="dvm-preview" aria-label="Vista previa del documento">
      {/* Metadata bar */}
      <div className="dvm-meta-bar">
        <div className="dvm-meta-info">
          <span className="dvm-meta-tipo">
            {activeDoc.title}
            {activeDoc.code ? (
              <span className="dvm-meta-code"> ({activeDoc.code})</span>
            ) : null}
          </span>
          {activeDoc.fileName && (
            <span className="dvm-meta-filename" title={activeDoc.fileName}>
              {activeDoc.fileName}
              {activeDoc.fileSizeLabel ? ` · ${activeDoc.fileSizeLabel}` : ''}
            </span>
          )}
        </div>

        <span
          className="dvm-meta-estado"
          style={{
            color: activeEstadoCfg.color,
            background: activeEstadoCfg.bg,
            border: `1px solid ${activeEstadoCfg.color}40`
          }}
        >
          {activeEstadoCfg.icon} {activeEstadoCfg.label}
        </span>

        <div className="dvm-meta-actions">
          {previewUrl && (
            <Button
              type="button"
              onClick={onDownload}
              title="Descargar"
              disabled={isDownloading}
              size="xs"
            >
              {isDownloading ? (
                <Loader2 size={14} className="dvm-spinner" />
              ) : (
                <Download size={14} />
              )}
              Descargar
            </Button>
          )}
          {previewUrl && (
            <Button
              type="button"
              variant="ghost"
              color="info"
              size="xs"
              title="Abrir en nueva pestaña"
              onClick={() =>
                window.open(previewUrl, '_blank', 'noopener,noreferrer')
              }
            >
              <ExternalLink size={14} /> Abrir
            </Button>
          )}
        </div>

        {activeDecision.observation && (
          <span className="dvm-meta-obs">
            <AlertCircle size={12} /> {activeDecision.observation}
          </span>
        )}
      </div>

      {/* PDF / Image / Fallback viewer */}
      <div className="dvm-viewer">
        {loadingPreview ? (
          <div className="dvm-no-preview">
            <Loader2
              size={28}
              className="dvm-spinner"
              style={{ color: 'var(--accent)' }}
            />
            <p>Cargando vista previa...</p>
          </div>
        ) : previewUrl ? (
          isPdf ? (
            <iframe
              key={previewUrl}
              src={`${previewUrl}#toolbar=1&navpanes=0`}
              title={activeDoc.fileName || activeDoc.title}
              className="dvm-iframe"
            />
          ) : isImage ? (
            <div className="dvm-no-preview">
              <img
                src={previewUrl}
                alt={activeDoc.fileName || activeDoc.title}
                className="dvm-image"
              />
            </div>
          ) : (
            <div className="dvm-no-preview">
              <FileText size={48} style={{ color: 'var(--text-muted)' }} />
              <p>Vista previa no disponible para este tipo de archivo.</p>
              <small className="dvm-no-preview-hint">
                Descarga el archivo para visualizarlo.
              </small>
            </div>
          )
        ) : previewError ? (
          <div className="dvm-no-preview">
            <FileText size={48} style={{ color: 'var(--text-muted)' }} />
            <p>No se pudo cargar la vista previa.</p>
            <small className="dvm-no-preview-hint">{previewError}</small>
          </div>
        ) : (
          <div className="dvm-no-preview">
            <FileText size={48} style={{ color: 'var(--text-muted)' }} />
            <p>Vista previa no disponible para este documento.</p>
          </div>
        )}
      </div>

      {/* Navigation arrows if multiple docs */}
      {totalDocuments > 1 && (
        <div className="dvm-nav">
          <button
            type="button"
            className="dvm-nav-btn"
            disabled={activeIdx === 0}
            onClick={onPrev}
            aria-label="Anterior"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="dvm-nav-info">
            {activeIdx + 1} / {totalDocuments}
          </span>
          <button
            type="button"
            className="dvm-nav-btn"
            disabled={activeIdx === totalDocuments - 1}
            onClick={onNext}
            aria-label="Siguiente"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </section>
  );
};
