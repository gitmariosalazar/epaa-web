import { environments } from '@/settings/environments/environments';
import { apiClient } from '@/shared/infrastructure/api/client/ApiClient';
import type { HttpClientInterface } from '@/shared/infrastructure/api/interfaces/HttpClientInterface';
import type {
  DocumentPreviewTransport,
  MaterializedDocumentPreview
} from '../../domain/repositories/DocumentPreviewTransport';

const GENERIC_MIME_TYPES = new Set([
  '',
  'application/octet-stream',
  'binary/octet-stream'
]);

function inferMimeTypeFromNameOrUrl(source?: string | null): string | null {
  if (!source) return null;
  const clean = source.split('#')[0].split('?')[0];
  const ext = clean.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'pdf':
      return 'application/pdf';
    case 'png':
      return 'image/png';
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'webp':
      return 'image/webp';
    case 'gif':
      return 'image/gif';
    case 'bmp':
      return 'image/bmp';
    case 'svg':
      return 'image/svg+xml';
    case 'txt':
      return 'text/plain';
    default:
      return null;
  }
}

function normalizeLegacyUploadPath(path: string): string {
  if (path.startsWith('/uploads/connection-documents/')) {
    const filename = path.replace('/uploads/connection-documents/', '');
    return `/files/connection_documents/${encodeURIComponent(filename)}/preview`;
  }
  return path;
}

function tryParseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

async function isHtmlPayload(blob: Blob): Promise<boolean> {
  const mime = (blob.type || '').toLowerCase();
  if (mime.includes('text/html') || mime.includes('application/xhtml+xml')) {
    return true;
  }
  try {
    const head = (await blob.slice(0, 128).text()).trimStart().toLowerCase();
    return (
      head.startsWith('<!doctype html') ||
      head.startsWith('<html') ||
      (head.startsWith('<!--') && head.includes('<html'))
    );
  } catch {
    return false;
  }
}

async function extractJsonErrorMessage(blob: Blob): Promise<string | null> {
  const mime = (blob.type || '').toLowerCase();
  if (!mime.includes('application/json')) return null;
  try {
    const text = await blob.text();
    const parsed = JSON.parse(text) as { message?: string | string[] };
    if (Array.isArray(parsed.message)) {
      return parsed.message.join(', ');
    }
    return typeof parsed.message === 'string' ? parsed.message : null;
  } catch {
    return null;
  }
}

function resolveFinalMimeType(
  blob: Blob,
  hintMimeType?: string | null,
  hintFileName?: string | null,
  rawUrl?: string | null
): string | null {
  const blobMime = (blob.type || '').split(';')[0].trim().toLowerCase();
  if (blobMime && !GENERIC_MIME_TYPES.has(blobMime)) {
    return blobMime;
  }

  const normalizedHint = (hintMimeType || '').split(';')[0].trim().toLowerCase();
  if (normalizedHint && !GENERIC_MIME_TYPES.has(normalizedHint)) {
    return normalizedHint;
  }

  return (
    inferMimeTypeFromNameOrUrl(hintFileName) ??
    inferMimeTypeFromNameOrUrl(rawUrl)
  );
}

/**
 * HttpDocumentPreviewTransport
 *
 * Layer: Infrastructure (Clean Architecture)
 * SOLID:
 *  - SRP: Normalizes preview URLs, fetches document bytes through the authenticated
 *    API gateway (or external storage URL), rejects HTML SPA fallback responses,
 *    and produces a browser-safe `blob:` URL with an accurate MIME type.
 *  - DIP: Implements `DocumentPreviewTransport` and injects `HttpClientInterface`.
 */
export class HttpDocumentPreviewTransport implements DocumentPreviewTransport {
  private readonly client: HttpClientInterface;
  private readonly apiBase: string;
  private readonly apiParsed: URL | null;

  constructor(
    client: HttpClientInterface = apiClient,
    apiUrl: string = environments.API_URL || ''
  ) {
    this.client = client;
    this.apiBase = apiUrl.replace(/\/$/, '');
    this.apiParsed = tryParseUrl(this.apiBase);
  }

  async materialize(
    rawUrl: string,
    hintMimeType?: string | null,
    hintFileName?: string | null
  ): Promise<MaterializedDocumentPreview> {
    const trimmed = rawUrl.trim();

    // Already materialized blob or data URL
    if (/^(blob:|data:)/i.test(trimmed)) {
      return {
        url: trimmed,
        mimeType:
          hintMimeType || inferMimeTypeFromNameOrUrl(hintFileName) || null,
        isObjectUrl: false
      };
    }

    const isAbsolute = /^https?:\/\//i.test(trimmed);

    // 1. Relative URL → route through authenticated apiClient (prevents hitting SPA index.html)
    if (!isAbsolute) {
      const normalizedPath = this.normalizeApiRelativePath(
        normalizeLegacyUploadPath(
          trimmed.startsWith('/') ? trimmed : `/${trimmed}`
        )
      );
      const blob = await this.fetchBlobViaApiClient(normalizedPath);
      return this.buildObjectUrlFromBlob(
        blob,
        hintMimeType,
        hintFileName,
        trimmed
      );
    }

    const parsedTarget = tryParseUrl(trimmed);
    const currentOrigin =
      typeof window !== 'undefined' ? window.location.origin : null;

    // 2. Absolute URL pointing to our own API gateway → use authenticated apiClient
    if (
      parsedTarget &&
      this.apiParsed &&
      parsedTarget.origin === this.apiParsed.origin
    ) {
      const relativePath = this.normalizeApiRelativePath(
        normalizeLegacyUploadPath(
          `${parsedTarget.pathname}${parsedTarget.search}`
        )
      );
      const blob = await this.fetchBlobViaApiClient(relativePath);
      return this.buildObjectUrlFromBlob(
        blob,
        hintMimeType,
        hintFileName,
        trimmed
      );
    }

    // 3. Absolute URL pointing to the frontend SPA origin (when API is on a different origin)
    if (parsedTarget && currentOrigin && parsedTarget.origin === currentOrigin) {
      const response = await fetch(trimmed, {
        method: 'GET',
        credentials: 'include'
      });

      if (response.ok) {
        const blob = await response.blob();
        if (!(await isHtmlPayload(blob))) {
          return this.buildObjectUrlFromBlob(
            blob,
            hintMimeType,
            hintFileName,
            trimmed
          );
        }
      }

      // Frontend origin returned SPA HTML (or non-OK) → retry the path against the API gateway
      if (this.apiParsed) {
        const fallbackPath = this.normalizeApiRelativePath(
          normalizeLegacyUploadPath(
            `${parsedTarget.pathname}${parsedTarget.search}`
          )
        );
        const blob = await this.fetchBlobViaApiClient(fallbackPath);
        return this.buildObjectUrlFromBlob(
          blob,
          hintMimeType,
          hintFileName,
          trimmed
        );
      }

      throw new Error(
        'La URL de vista previa apunta a la aplicación web en lugar del archivo del documento.'
      );
    }

    // 4. External storage URL (e.g. MinIO/S3 presigned URL) — do NOT attach Bearer token
    try {
      const response = await fetch(trimmed, { method: 'GET' });
      if (!response.ok) {
        throw new Error(`No se pudo cargar el documento (HTTP ${response.status}).`);
      }
      const blob = await response.blob();
      return this.buildObjectUrlFromBlob(
        blob,
        hintMimeType,
        hintFileName,
        trimmed
      );
    } catch (err: unknown) {
      // If an external presigned URL blocks fetch via CORS (TypeError), it is still
      // safe to render directly in <iframe>/<img> because it is NOT the SPA origin.
      if (err instanceof TypeError) {
        return {
          url: trimmed,
          mimeType:
            hintMimeType ||
            inferMimeTypeFromNameOrUrl(hintFileName) ||
            inferMimeTypeFromNameOrUrl(trimmed) ||
            null,
          isObjectUrl: false
        };
      }
      throw err;
    }
  }

  private normalizeApiRelativePath(pathWithQuery: string): string {
    const apiPathname = this.apiParsed?.pathname?.replace(/\/$/, '') || '';
    if (
      apiPathname &&
      apiPathname !== '/' &&
      (pathWithQuery === apiPathname ||
        pathWithQuery.startsWith(`${apiPathname}/`) ||
        pathWithQuery.startsWith(`${apiPathname}?`))
    ) {
      return pathWithQuery.slice(apiPathname.length) || '/';
    }
    return pathWithQuery;
  }

  private async fetchBlobViaApiClient(relativePath: string): Promise<Blob> {
    const response = await this.client.get<Blob>(relativePath, {
      responseType: 'blob'
    });
    return response.data;
  }

  private async buildObjectUrlFromBlob(
    blob: Blob,
    hintMimeType?: string | null,
    hintFileName?: string | null,
    rawUrl?: string | null
  ): Promise<MaterializedDocumentPreview> {
    if (await isHtmlPayload(blob)) {
      throw new Error(
        'El servidor retornó una página HTML en lugar del documento solicitado.'
      );
    }

    const jsonError = await extractJsonErrorMessage(blob);
    if (jsonError) {
      throw new Error(jsonError);
    }

    const resolvedMime = resolveFinalMimeType(
      blob,
      hintMimeType,
      hintFileName,
      rawUrl
    );
    const typedBlob =
      resolvedMime && blob.type !== resolvedMime
        ? blob.slice(0, blob.size, resolvedMime)
        : blob;

    return {
      url: URL.createObjectURL(typedBlob),
      mimeType: resolvedMime,
      isObjectUrl: true
    };
  }
}
