import type { UnifiedSuspensionDocumentPreviewDto } from '../dto/suspension-process.dto';

/**
 * Domain contracts for resolving and materializing suspension backup documents
 * into preview-ready resources.
 *
 * Clean Architecture: Domain layer — zero framework or HTTP dependencies.
 * SOLID:
 * - ISP: `SuspensionDocumentPreviewReader` exposes only the single read method
 *        needed by preview use cases instead of the full 18-method repository.
 */

export interface SuspensionDocumentPreviewRequest {
  documentId: string;
  fallbackFileName?: string | null;
  fallbackMimeType?: string | null;
  title?: string;
  description?: string;
}

export interface ResolvedSuspensionDocumentPreview {
  documentId: string;
  url: string;
  fileName: string;
  mimeType: string | null;
  isObjectUrl: boolean;
}

export interface SuspensionDocumentPreviewReader {
  getUnifiedDocumentPreview(
    documentId: string,
  ): Promise<UnifiedSuspensionDocumentPreviewDto>;
}
