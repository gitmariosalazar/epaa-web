import type { DocumentPreviewTransport } from '@/shared/files';
import type {
  OwnerDocumentPreviewReader,
  OwnerDocumentPreviewRequest,
  ResolvedOwnerDocumentPreview
} from '../../domain/models/OwnerDocumentPreview';

/**
 * ResolveOwnerDocumentPreviewUseCase
 *
 * Layer: Application (Clean Architecture)
 * SOLID:
 * - SRP: Fetches unified document metadata by ID and materializes its preview
 *        URL into a verified, browser-safe resource (preferring a typed `blob:` URL).
 * - DIP / ISP: Depends strictly on `OwnerDocumentPreviewReader` and
 *              `DocumentPreviewTransport` domain ports.
 */
export class ResolveOwnerDocumentPreviewUseCase {
  private readonly documentReader: OwnerDocumentPreviewReader;
  private readonly previewTransport: DocumentPreviewTransport;

  constructor(
    documentReader: OwnerDocumentPreviewReader,
    previewTransport: DocumentPreviewTransport
  ) {
    this.documentReader = documentReader;
    this.previewTransport = previewTransport;
  }

  async execute(
    request: Pick<
      OwnerDocumentPreviewRequest,
      'documentId' | 'fallbackFileName' | 'fallbackMimeType'
    >
  ): Promise<ResolvedOwnerDocumentPreview> {
    const cleanedDocumentId = request.documentId.trim();
    if (!cleanedDocumentId) {
      throw new Error('El identificador del documento de respaldo es obligatorio.');
    }

    const metadata =
      await this.documentReader.getUnifiedDocumentPreview(cleanedDocumentId);

    const rawUrl = metadata.downloadUrl?.trim() ?? '';
    if (!rawUrl) {
      throw new Error(
        'El documento no dispone de un enlace de vista previa disponible.'
      );
    }

    const resolvedFileName =
      metadata.nombre_original?.trim() ||
      request.fallbackFileName?.trim() ||
      'respaldo-propietario.pdf';

    const hintMimeType =
      metadata.mime_type?.trim() || request.fallbackMimeType?.trim() || null;

    const materialized = await this.previewTransport.materialize(
      rawUrl,
      hintMimeType,
      resolvedFileName
    );

    return {
      documentId: cleanedDocumentId,
      url: materialized.url,
      fileName: resolvedFileName,
      mimeType: materialized.mimeType ?? hintMimeType,
      isObjectUrl: materialized.isObjectUrl
    };
  }
}
