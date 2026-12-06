/**
 * DocumentPreviewTransport
 *
 * Domain contract for materializing a document preview URL (relative API path,
 * authenticated gateway endpoint, or external presigned storage URL) into a
 * verified, preview-safe URL (preferring a `blob:` object URL) that can never
 * accidentally embed the SPA `index.html` inside an `<iframe>`.
 *
 * Clean Architecture: Domain layer — zero HTTP or framework dependencies.
 * SOLID (DIP & SRP): Application and Presentation layers depend solely on this port.
 */
export interface MaterializedDocumentPreview {
  /** Safe URL ready for `<iframe>` or `<img>` (typically `blob:...`). */
  url: string;
  /** Resolved MIME type (e.g. `application/pdf`, `image/png`), or null if unknown. */
  mimeType: string | null;
  /** True when `url` was created via `URL.createObjectURL` and must be revoked on cleanup. */
  isObjectUrl: boolean;
}

export interface DocumentPreviewTransport {
  materialize(
    rawUrl: string,
    hintMimeType?: string | null,
    hintFileName?: string | null
  ): Promise<MaterializedDocumentPreview>;
}
