/**
 * useDocumentPreviewLoader
 *
 * SRP: Resolves active document preview URL/MIME, materializes it into a
 *      verified browser-safe preview URL (preferring `blob:` with proper
 *      revocation on change/unmount), and handles file download.
 * DIP: Depends solely on the injected `DocumentPreviewResolver` and
 *      `MaterializeDocumentPreviewUseCase` abstractions.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  HttpDocumentPreviewTransport,
  MaterializeDocumentPreviewUseCase
} from '@/shared/files';
import type {
  DocumentPreviewResolver,
  ValidationDocumentItem
} from '../types';

const defaultMaterializePreviewUseCase = new MaterializeDocumentPreviewUseCase(
  new HttpDocumentPreviewTransport()
);

export interface UseDocumentPreviewLoaderResult {
  previewUrl: string | null;
  previewMimeType: string | null;
  loadingPreview: boolean;
  previewError: string | null;
  isDownloading: boolean;
  downloadActiveDocument: () => Promise<void>;
}

export function useDocumentPreviewLoader(
  activeDoc: ValidationDocumentItem | null,
  resolvePreview: DocumentPreviewResolver,
  materializePreviewUseCase: MaterializeDocumentPreviewUseCase = defaultMaterializePreviewUseCase
): UseDocumentPreviewLoaderResult {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewMimeType, setPreviewMimeType] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const objectUrlRef = useRef<string | null>(null);

  const revokeActiveObjectUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!activeDoc) {
      revokeActiveObjectUrl();
      setPreviewUrl(null);
      setPreviewMimeType(null);
      setPreviewError(null);
      setLoadingPreview(false);
      return;
    }

    let cancelled = false;
    revokeActiveObjectUrl();
    setLoadingPreview(true);
    setPreviewError(null);
    setPreviewUrl(null);
    setPreviewMimeType(activeDoc.mimeType ?? null);

    resolvePreview(activeDoc)
      .then(async (result) => {
        if (cancelled) return;

        if (result.error) {
          setPreviewMimeType(result.mimeType ?? activeDoc.mimeType ?? null);
          setPreviewError(result.error);
          return;
        }

        if (!result.url) {
          setPreviewMimeType(result.mimeType ?? activeDoc.mimeType ?? null);
          setPreviewError('No se pudo obtener la vista previa del documento.');
          return;
        }

        const materialized = await materializePreviewUseCase.execute(
          result.url,
          result.mimeType ?? activeDoc.mimeType ?? null,
          activeDoc.fileName || activeDoc.title
        );

        if (cancelled) {
          if (materialized.isObjectUrl) {
            URL.revokeObjectURL(materialized.url);
          }
          return;
        }

        if (materialized.isObjectUrl) {
          objectUrlRef.current = materialized.url;
        }

        setPreviewUrl(materialized.url);
        setPreviewMimeType(
          materialized.mimeType ?? result.mimeType ?? activeDoc.mimeType ?? null
        );
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'No se pudo cargar la vista previa del documento.';
        setPreviewError(message);
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingPreview(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeDoc, resolvePreview, materializePreviewUseCase, revokeActiveObjectUrl]);

  // Revoke any active blob URL on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      revokeActiveObjectUrl();
    };
  }, [revokeActiveObjectUrl]);

  const downloadActiveDocument = useCallback(async () => {
    if (!activeDoc || !previewUrl || isDownloading) return;

    const downloadName = activeDoc.fileName || activeDoc.title || 'documento';
    setIsDownloading(true);
    try {
      if (previewUrl.startsWith('blob:')) {
        const anchor = document.createElement('a');
        anchor.href = previewUrl;
        anchor.download = downloadName;
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
        return;
      }

      const response = await fetch(previewUrl);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = downloadName;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(objectUrl);
    } catch {
      // Fallback for cross-origin presigned URLs where fetch is restricted by CORS
      const anchor = document.createElement('a');
      anchor.href = previewUrl;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.download = downloadName;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } finally {
      setIsDownloading(false);
    }
  }, [activeDoc, previewUrl, isDownloading]);

  return {
    previewUrl,
    previewMimeType,
    loadingPreview,
    previewError,
    isDownloading,
    downloadActiveDocument
  };
}
