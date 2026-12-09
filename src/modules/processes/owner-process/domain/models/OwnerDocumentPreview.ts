import type { UnifiedDocumentPreviewResponseDto } from '../dto/owner-process.dto';

/**
 * Domain contracts for resolving and materializing owner-process backup
 * documents into preview-ready resources.
 *
 * Clean Architecture: Domain layer — zero framework or HTTP dependencies.
 * SOLID (ISP): Segregated single-method port for reading document metadata.
 */

export interface OwnerDocumentPreviewRequest {
  documentId: string;
  fallbackFileName?: string | null;
  fallbackMimeType?: string | null;
  title?: string;
  description?: string;
}

export interface ResolvedOwnerDocumentPreview {
  documentId: string;
  url: string;
  fileName: string;
  mimeType: string | null;
  isObjectUrl: boolean;
}

export interface OwnerDocumentPreviewReader {
  getUnifiedDocumentPreview(
    documentId: string
  ): Promise<UnifiedDocumentPreviewResponseDto>;
}
