import { useState, useEffect } from 'react';
import type { FileCategory } from '../../domain/repositories/FileRepository';
import { buildCandidateFileCategories } from '../../domain/utils/resolveFileCategory';
import { PreviewFileUseCase } from '../../application/usecases/PreviewFileUseCase';
import { FileRepositoryImpl } from '../../infrastructure/repositories/FileRepositoryImpl';

/**
 * Singleton use case: created once at module level to avoid re-instantiating
 * on every render (OCP — swap the implementation via DI if needed later).
 */
const previewUseCase = new PreviewFileUseCase(new FileRepositoryImpl());

function isAuthError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const status = (err as { status?: number }).status;
  return status === 401 || status === 403;
}

export interface UseFilePreviewResult {
  /** Object URL of the previewed blob, or null while loading / on error. */
  blobUrl: string | null;
  /** Resolved MIME type of the file, or null. */
  mimeType: string | null;
  /** Category that actually resolved the file (primary or one of `fallbackCategories`). */
  resolvedCategory: FileCategory | null;
  /** True while the blob is being fetched. */
  loading: boolean;
  /** Error message if the fetch failed, or null. */
  error: string | null;
}

/**
 * useFilePreview
 *
 * Custom hook that fetches a server-hosted file as an authenticated blob
 * and exposes an object URL suitable for `<iframe>`, `<img>`, or `<video>`.
 *
 * Maps to the backend endpoint:
 *   GET /files/:type/:filename/preview  (JWT required)
 *
 * SRP: single responsibility — manage the blob lifecycle for inline preview.
 * DIP: depends on PreviewFileUseCase (application abstraction), not the repo.
 * OCP: optionally accepts `fallbackCategories` when a file reference may physically
 *      reside in another private category folder (e.g. an incident photo linked to a work order).
 *
 * The blob URL is revoked automatically when:
 * - type or filename changes
 * - the consumer component unmounts
 */
export function useFilePreview(
  type?: FileCategory,
  filename?: string,
  fallbackCategories?: readonly FileCategory[]
): UseFilePreviewResult {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string | null>(null);
  const [resolvedCategory, setResolvedCategory] =
    useState<FileCategory | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fallbackKey = fallbackCategories?.join(',') ?? '';

  useEffect(() => {
    if (!type || !filename?.trim()) return;

    let cancelled = false;
    const candidates = buildCandidateFileCategories(
      type,
      fallbackKey
        ? (fallbackKey.split(',') as FileCategory[])
        : undefined
    );

    setLoading(true);
    setError(null);
    setBlobUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setMimeType(null);
    setResolvedCategory(null);

    const loadWithFallback = async () => {
      let lastError: unknown = null;

      for (const candidate of candidates) {
        if (cancelled) return;
        try {
          const blob = await previewUseCase.execute(candidate, filename);
          if (cancelled) return;
          setBlobUrl(URL.createObjectURL(blob));
          setMimeType(blob.type || null);
          setResolvedCategory(candidate);
          return;
        } catch (err: unknown) {
          lastError = err;
          if (isAuthError(err)) {
            break;
          }
        }
      }

      if (cancelled) return;
      setError(
        lastError instanceof Error
          ? lastError.message
          : 'No se pudo cargar la vista previa del archivo.'
      );
    };

    loadWithFallback().finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [type, filename, fallbackKey]);

  // Revoke blob URL on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      setBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    };
  }, []);

  return { blobUrl, mimeType, resolvedCategory, loading, error };
}
