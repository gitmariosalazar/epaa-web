import type {
  DocumentPreviewTransport,
  MaterializedDocumentPreview
} from '../../domain/repositories/DocumentPreviewTransport';

/**
 * MaterializeDocumentPreviewUseCase
 *
 * Layer: Application (Clean Architecture)
 * SOLID:
 *  - SRP: Single action — validate the preview URL and materialize it into a
 *    safe, browser-renderable preview source.
 *  - DIP: Depends strictly on the `DocumentPreviewTransport` domain port.
 */
export class MaterializeDocumentPreviewUseCase {
  private readonly transport: DocumentPreviewTransport;

  constructor(transport: DocumentPreviewTransport) {
    this.transport = transport;
  }

  async execute(
    rawUrl: string,
    hintMimeType?: string | null,
    hintFileName?: string | null
  ): Promise<MaterializedDocumentPreview> {
    const trimmed = rawUrl.trim();
    if (!trimmed) {
      throw new Error('La URL de vista previa del documento es obligatoria.');
    }

    return this.transport.materialize(trimmed, hintMimeType, hintFileName);
  }
}
