import { useCallback, useEffect, useRef, useState } from 'react';
import type { SuspensionHistoryEntryResponseDto } from '../../domain/dto/suspension-process.dto';
import type { SuspensionDocumentPreviewRequest } from '../../domain/models/SuspensionDocumentPreview';
import type { ResolveSuspensionDocumentPreviewUseCase } from '../../application/usecases/ResolveSuspensionDocumentPreviewUseCase';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';
import { SUSPENSION_TYPE_CONFIG } from '../config/suspensionProcessConfig';
import { useSuspensionProcessContext } from '../context/SuspensionProcessContext';

/**
 * Pure presentation mapper that converts a Kardex history entry into a
 * `SuspensionDocumentPreviewRequest`. Returns `null` when the entry has no
 * linked backup document.
 */
export function buildKardexEntryPreviewRequest(
  entry: SuspensionHistoryEntryResponseDto,
): SuspensionDocumentPreviewRequest | null {
  const documentId = entry.documentId?.trim();
  if (!documentId) return null;

  const typeLabel =
    SUSPENSION_TYPE_CONFIG[entry.suspensionType]?.shortLabel ??
    entry.suspensionType;

  const descriptionParts = [
    `Acometida ${entry.connectionId}`,
    `Suspensión ${typeLabel}`,
    entry.procedureNumber ? `Trámite ${entry.procedureNumber}` : null,
  ].filter((part): part is string => Boolean(part));

  return {
    documentId,
    fallbackFileName: entry.documentName ?? `respaldo-${entry.connectionId}.pdf`,
    title: entry.documentName || 'Respaldo digital de suspensión',
    description: descriptionParts.join(' · '),
  };
}

interface SuspensionDocumentPreviewState {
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

const INITIAL_STATE: SuspensionDocumentPreviewState = {
  isOpen: false,
  isLoading: false,
  activeDocumentId: null,
  documentUrl: null,
  mimeType: null,
  fileName: 'respaldo-suspension.pdf',
  title: 'Vista previa de documento',
  description: undefined,
  errorMessage: null,
};

function triggerAnchorDownload(
  href: string,
  fileName: string,
  openInNewWindow = false,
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

export interface UseSuspensionDocumentPreviewResult
  extends SuspensionDocumentPreviewState {
  isDownloading: boolean;
  openPreview: (request: SuspensionDocumentPreviewRequest) => Promise<void>;
  closePreview: () => void;
  downloadDocument: () => Promise<void>;
  openInNewTab: () => void;
}

/**
 * useSuspensionDocumentPreview
 *
 * Layer: Presentation (Clean Architecture)
 * SOLID:
 * - SRP: Owns preview modal UI state, in-flight request cancellation,
 *        `blob:` ObjectURL lifecycle cleanup, and download/external-open actions.
 * - DIP: Consumes `ResolveSuspensionDocumentPreviewUseCase` (injected via context
 *        or explicit override) — zero direct HTTP or repository coupling.
 */
export function useSuspensionDocumentPreview(
  resolveUseCaseOverride?: ResolveSuspensionDocumentPreviewUseCase,
): UseSuspensionDocumentPreviewResult {
  const { resolveDocumentPreviewUseCase } = useSuspensionProcessContext();
  const resolveUseCase =
    resolveUseCaseOverride ?? resolveDocumentPreviewUseCase;

  const [state, setState] =
    useState<SuspensionDocumentPreviewState>(INITIAL_STATE);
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
    async (request: SuspensionDocumentPreviewRequest): Promise<void> => {
      const cleanedId = request.documentId.trim();
      if (!cleanedId) return;

      const currentSeq = requestSeqRef.current + 1;
      requestSeqRef.current = currentSeq;
      revokeActiveObjectUrl();

      const fallbackFileName =
        request.fallbackFileName?.trim() || 'respaldo-suspension.pdf';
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
        errorMessage: null,
      });

      try {
        const resolved = await resolveUseCase.execute({
          documentId: cleanedId,
          fallbackFileName,
          fallbackMimeType: request.fallbackMimeType,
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
          errorMessage: null,
        }));
      } catch (err: unknown) {
        if (requestSeqRef.current !== currentSeq) return;

        setState((prev) => ({
          ...prev,
          isLoading: false,
          documentUrl: null,
          errorMessage: extractSuspensionProcessErrorMessage(
            err,
            'No se pudo cargar la vista previa del documento de respaldo.',
          ),
        }));
      }
    },
    [resolveUseCase, revokeActiveObjectUrl],
  );

  const downloadDocument = useCallback(async (): Promise<void> => {
    if (!state.documentUrl || isDownloading) return;

    const url = state.documentUrl;
    const downloadName = state.fileName || 'respaldo-suspension.pdf';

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
      // Fallback for external presigned URLs restricted by CORS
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
    openInNewTab,
  };
}
