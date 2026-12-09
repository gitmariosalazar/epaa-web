import { useCallback, useEffect, useRef, useState } from 'react';
import type { OwnerDocumentPreviewRequest } from '../../domain/models/OwnerDocumentPreview';
import type { ResolveOwnerDocumentPreviewUseCase } from '../../application/usecases/ResolveOwnerDocumentPreviewUseCase';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';
import { useOwnerProcessContext } from '../context/OwnerProcessContext';

interface OwnerDocumentPreviewState {
  isOpen: boolean;
  isLoading: boolean;
  activeDocumentId: string | null;
  documentUrl: string | null;
  mimeType: string | null;
  fileName: string;
  title: string;
  description?: string;
  errorMessage: string | null;
}

const INITIAL_STATE: OwnerDocumentPreviewState = {
  isOpen: false,
  isLoading: false,
  activeDocumentId: null,
  documentUrl: null,
  mimeType: null,
  fileName: 'respaldo-propietario.pdf',
  title: 'Vista previa de documento',
  description: undefined,
  errorMessage: null
};

function triggerAnchorDownload(
  href: string,
  fileName: string,
  openInNewWindow = false
): void {
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = fileName;
  if (openInNewWindow) {
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
  }
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export interface UseOwnerDocumentPreviewResult
  extends OwnerDocumentPreviewState {
  isDownloading: boolean;
  openPreview: (request: OwnerDocumentPreviewRequest) => Promise<void>;
  closePreview: () => void;
  downloadDocument: () => Promise<void>;
  openInNewTab: () => void;
}

/**
 * useOwnerDocumentPreview
 *
 * Layer: Presentation (Clean Architecture)
 * SOLID:
 * - SRP: Manages `DocumentPreviewModal` state, in-flight cancellation,
 *        `blob:` ObjectURL revocation, and download/external-open actions.
 * - DIP: Consumes `ResolveOwnerDocumentPreviewUseCase` (via context or override).
 */
export function useOwnerDocumentPreview(
  resolveUseCaseOverride?: ResolveOwnerDocumentPreviewUseCase
): UseOwnerDocumentPreviewResult {
  const { resolveDocumentPreviewUseCase } = useOwnerProcessContext();
  const resolveUseCase =
    resolveUseCaseOverride ?? resolveDocumentPreviewUseCase;

  const [state, setState] = useState<OwnerDocumentPreviewState>(INITIAL_STATE);
  const [isDownloading, setIsDownloading] = useState(false);

  const activeObjectUrlRef = useRef<string | null>(null);
  const requestSeqRef = useRef(0);

  const revokeActiveObjectUrl = useCallback(() => {
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      requestSeqRef.current += 1;
      revokeActiveObjectUrl();
    };
  }, [revokeActiveObjectUrl]);

  const closePreview = useCallback(() => {
    requestSeqRef.current += 1;
    revokeActiveObjectUrl();
    setState(INITIAL_STATE);
  }, [revokeActiveObjectUrl]);

  const openPreview = useCallback(
    async (request: OwnerDocumentPreviewRequest): Promise<void> => {
      const cleanedId = request.documentId.trim();
      if (!cleanedId) return;

      const currentSeq = requestSeqRef.current + 1;
      requestSeqRef.current = currentSeq;
      revokeActiveObjectUrl();

      const fallbackFileName =
        request.fallbackFileName?.trim() || 'respaldo-propietario.pdf';
      const title =
        request.title?.trim() || fallbackFileName || 'Vista previa de documento';

      setState({
        isOpen: true,
        isLoading: true,
        activeDocumentId: cleanedId,
        documentUrl: null,
        mimeType: request.fallbackMimeType ?? null,
        fileName: fallbackFileName,
        title,
        description: request.description,
        errorMessage: null
      });

      try {
        const resolved = await resolveUseCase.execute({
          documentId: cleanedId,
          fallbackFileName,
          fallbackMimeType: request.fallbackMimeType
        });

        if (requestSeqRef.current !== currentSeq) {
          if (resolved.isObjectUrl) {
            URL.revokeObjectURL(resolved.url);
          }
          return;
        }

        if (resolved.isObjectUrl) {
          activeObjectUrlRef.current = resolved.url;
        }

        setState((prev) => ({
          ...prev,
          isLoading: false,
          documentUrl: resolved.url,
          mimeType: resolved.mimeType,
          fileName: resolved.fileName,
          errorMessage: null
        }));
      } catch (err: unknown) {
        if (requestSeqRef.current !== currentSeq) return;

        setState((prev) => ({
          ...prev,
          isLoading: false,
          documentUrl: null,
          errorMessage: extractOwnerProcessErrorMessage(
            err,
            'No se pudo cargar la vista previa del documento de respaldo.'
          )
        }));
      }
    },
    [resolveUseCase, revokeActiveObjectUrl]
  );

  const downloadDocument = useCallback(async (): Promise<void> => {
    if (!state.documentUrl || isDownloading) return;

    const url = state.documentUrl;
    const downloadName = state.fileName || 'respaldo-propietario.pdf';

    if (url.startsWith('blob:') || url.startsWith('data:')) {
      triggerAnchorDownload(url, downloadName);
      return;
    }

    setIsDownloading(true);
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const blob = await response.blob();
      const tempObjectUrl = URL.createObjectURL(blob);
      triggerAnchorDownload(tempObjectUrl, downloadName);
      URL.revokeObjectURL(tempObjectUrl);
    } catch {
      triggerAnchorDownload(url, downloadName, true);
    } finally {
      setIsDownloading(false);
    }
  }, [state.documentUrl, state.fileName, isDownloading]);

  const openInNewTab = useCallback(() => {
    if (!state.documentUrl) return;
    window.open(state.documentUrl, '_blank', 'noopener,noreferrer');
  }, [state.documentUrl]);

  return {
    ...state,
    isDownloading,
    openPreview,
    closePreview,
    downloadDocument,
    openInNewTab
  };
}
