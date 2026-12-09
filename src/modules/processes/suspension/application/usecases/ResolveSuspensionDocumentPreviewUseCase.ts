import type { DocumentPreviewTransport } from '@/shared/files';
import type {
  ResolvedSuspensionDocumentPreview,
  SuspensionDocumentPreviewReader,
  SuspensionDocumentPreviewRequest,
} from '../../domain/models/SuspensionDocumentPreview';

/**
 * ResolveSuspensionDocumentPreviewUseCase
 *
 * Layer: Application (Clean Architecture)
 * SOLID:
 * - SRP: Orchestrates a single use case — fetch unified document metadata by ID
 *        and materialize its download URL into a verified browser-safe preview
 *        resource (preferring a typed `blob:` URL).
 * - DIP: Depends strictly on the domain ports `SuspensionDocumentPreviewReader`
 *        and `DocumentPreviewTransport`.
 * - ISP: Requires only the minimal `SuspensionDocumentPreviewReader` interface.
 */
export class ResolveSuspensionDocumentPreviewUseCase {
  private readonly documentReader: SuspensionDocumentPreviewReader;
  private readonly previewTransport: DocumentPreviewTransport;

  constructor(
    documentReader: SuspensionDocumentPreviewReader,
    previewTransport: DocumentPreviewTransport,
  ) {
    this.documentReader = documentReader;
    this.previewTransport = previewTransport;
  }

  async execute(
    request: Pick<
      SuspensionDocumentPreviewRequest,
      'documentId' | 'fallbackFileName' | 'fallbackMimeType'
    >,
  ): Promise<ResolvedSuspensionDocumentPreview> {
    const cleanedDocumentId = request.documentId.trim();
    if (!cleanedDocumentId) {
      throw new Error('El identificador del documento de respaldo es obligatorio.');
    }

    const metadata =
      await this.documentReader.getUnifiedDocumentPreview(cleanedDocumentId);

    const rawUrl = metadata.downloadUrl?.trim() ?? '';
    if (!rawUrl) {
      throw new Error(
        'No se obtuvo enlace de vista previa para el documento solicitado.',
      );
    }

    const resolvedFileName =
      metadata.nombre_original?.trim() ||
      request.fallbackFileName?.trim() ||
      'respaldo-suspension.pdf';

    const hintMimeType =
      metadata.mime_type?.trim() || request.fallbackMimeType?.trim() || null;

    const materialized = await this.previewTransport.materialize(
      rawUrl,
      hintMimeType,
      resolvedFileName,
    );

    return {
      documentId: cleanedDocumentId,
      url: materialized.url,
      fileName: resolvedFileName,
      mimeType: materialized.mimeType ?? hintMimeType,
      isObjectUrl: materialized.isObjectUrl,
    };
  }
}
