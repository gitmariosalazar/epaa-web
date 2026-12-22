import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  X
} from 'lucide-react';
import { Modal } from '../Modal/Modal';
import { Button } from '../Button/Button';
import { resolveDocumentPreviewKind } from './resolveDocumentPreviewKind';
import './DocumentPreviewModal.css';

export type DocumentPreviewWidth = 'sm' | 'md' | 'lg' | 'full';

const WIDTH_PRESETS: readonly {
  readonly value: DocumentPreviewWidth;
  readonly label: string;
  readonly title: string;
}[] = Object.freeze([
  { value: 'sm', label: 'S', title: 'Ancho pequeño (680px)' },
  { value: 'md', label: 'M', title: 'Ancho mediano (900px)' },
  { value: 'lg', label: 'L', title: 'Ancho grande (1180px)' },
  { value: 'full', label: 'Total', title: 'Ancho total (95%)' }
]);

export interface DocumentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentUrl: string | null;
  title?: string;
  description?: string;
  fileName?: string;
  mimeType?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | 'full';
  width?: DocumentPreviewWidth;
  showWidthToggle?: boolean;
  onDownload?: () => void;
  onOpenExternal?: () => void;
  isLoading?: boolean;
  isDownloading?: boolean;
  loadingMessage?: string;
  errorMessage?: string | null;
}

/**
 * DocumentPreviewModal
 *
 * Shared, decoupled document preview shell supporting PDFs, images, and
 * non-previewable file fallbacks.
 *
 * Clean Architecture & SOLID:
 * - SRP: Strictly handles modal preview presentation; delegates data fetching,
 *        URL materialization, and custom download strategies to callers/hooks.
 * - OCP: Backwards-compatible with existing PDF callers while extensible via
 *        optional `mimeType`, `description`, `errorMessage`, `loadingMessage`,
 *        `onDownload`, and `onOpenExternal` props.
 * - DIP: Zero coupling to any domain repository, HTTP client, or module context.
 */
export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  isOpen,
  onClose,
  documentUrl,
  title = 'Vista previa de documento',
  description,
  fileName = 'DOCUMENTO.pdf',
  mimeType,
  size = 'full',
  width = 'md',
  showWidthToggle = true,
  onDownload,
  onOpenExternal,
  isLoading = false,
  isDownloading = false,
  loadingMessage = 'Generando documento...',
  errorMessage = null
}) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [activeWidth, setActiveWidth] = useState<DocumentPreviewWidth>(width);

  useEffect(() => {
    setActiveWidth(width);
  }, [width, isOpen]);

  const previewKind = useMemo(
    () => resolveDocumentPreviewKind(mimeType, fileName, documentUrl),
    [mimeType, fileName, documentUrl]
  );

  const hasRenderError = Boolean(documentUrl && failedUrl === documentUrl);
  const canInteractWithDocument = Boolean(documentUrl) && !isLoading;

  const handleDownload = () => {
    if (!canInteractWithDocument || isDownloading) return;

    if (onDownload) {
      onDownload();
      return;
    }

    if (documentUrl) {
      const link = document.createElement('a');
      link.href = documentUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="document-preview-state">
          <Loader2 className="document-preview-spinner" size={48} />
          <p>{loadingMessage}</p>
        </div>
      );
    }

    if (errorMessage || !documentUrl) {
      return (
        <div className="document-preview-state error">
          <AlertCircle size={48} />
          <p>{errorMessage || 'No se pudo cargar el documento.'}</p>
        </div>
      );
    }

    if (hasRenderError) {
      return (
        <div className="document-preview-state error">
          <AlertCircle size={48} />
          <p>
            {previewKind === 'image'
              ? 'No se pudo renderizar la imagen en el visor.'
              : 'El navegador bloqueó la previsualización.'}
          </p>
          <Button
            variant="outline"
            size="xs"
            onClick={handleDownload}
            disabled={isDownloading}
            leftIcon={<Download size={16} />}
          >
            Descargar para ver
          </Button>
        </div>
      );
    }

    if (previewKind === 'image') {
      return (
        <div className="document-preview-image-wrapper">
          <img
            key={documentUrl}
            src={documentUrl}
            alt={fileName || title}
            className="document-preview-image"
            onError={() => setFailedUrl(documentUrl)}
          />
        </div>
      );
    }

    if (previewKind === 'unsupported') {
      return (
        <div className="document-preview-state">
          <FileText size={48} />
          <p>Vista previa no disponible para este tipo de archivo.</p>
          <span className="document-preview-hint">{fileName}</span>
          <Button
            variant="outline"
            size="xs"
            onClick={handleDownload}
            disabled={isDownloading}
            leftIcon={<Download size={16} />}
          >
            Descargar para ver
          </Button>
        </div>
      );
    }

    return (
      <iframe
        key={documentUrl}
        src={documentUrl}
        className="document-preview-iframe"
        title={title}
        onError={() => setFailedUrl(documentUrl)}
      />
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      description={description}
      icon={<FileText size={20} />}
      size={size}
      headerColor="indigo"
      headerActions={
        showWidthToggle ? (
          <div
            className="document-preview-width-switcher"
            role="group"
            aria-label="Ancho del visor"
          >
            {WIDTH_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                title={preset.title}
                className={`document-preview-width-btn ${
                  activeWidth === preset.value
                    ? 'document-preview-width-btn--active'
                    : ''
                }`}
                onClick={() => setActiveWidth(preset.value)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        ) : undefined
      }
      footer={
        <div className="document-preview-footer">
          <Button
            variant="dashed"
            onClick={onClose}
            color="error"
            size="xs"
            leftIcon={<X size={16} />}
          >
            Cerrar
          </Button>
          {onOpenExternal && canInteractWithDocument && (
            <Button
              variant="outline"
              size="xs"
              onClick={onOpenExternal}
              leftIcon={<ExternalLink size={16} />}
            >
              Abrir en nueva pestaña
            </Button>
          )}
          <Button
            variant="primary"
            size="xs"
            onClick={handleDownload}
            disabled={!canInteractWithDocument || isDownloading}
            isLoading={isDownloading}
            leftIcon={<Download size={16} />}
          >
            Descargar
          </Button>
        </div>
      }
    >
      <div
        className={`document-preview-container document-preview-container--w-${activeWidth}`}
      >
        {renderContent()}
      </div>
    </Modal>
  );
};
