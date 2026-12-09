/**
 * Pure presentation strategy helper that determines how `DocumentPreviewModal`
 * should render a document based on its MIME type, filename, or URL.
 *
 * SOLID:
 * - SRP: Solely classifies a document into a renderable preview kind.
 * - OCP: Adding a new previewable media type only requires extending this classifier
 *        and its renderer without altering modal lifecycle or download logic.
 */
export type DocumentPreviewKind = 'pdf' | 'image' | 'unsupported';

const IMAGE_EXTENSIONS = new Set([
  'png',
  'jpg',
  'jpeg',
  'webp',
  'gif',
  'bmp',
  'svg',
  'avif'
]);

const EMBEDDABLE_EXTENSIONS = new Set(['pdf', 'txt']);

const NON_PREVIEWABLE_EXTENSIONS = new Set([
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'zip',
  'rar',
  '7z',
  'tar',
  'gz',
  'csv',
  'xml'
]);

const GENERIC_MIME_TYPES = new Set([
  '',
  'application/octet-stream',
  'binary/octet-stream'
]);

function extractExtension(source?: string | null): string | null {
  if (!source) return null;
  const clean = source.split('#')[0].split('?')[0].trim();
  const lastSegment = clean.split('/').pop() ?? '';
  if (!lastSegment.includes('.')) return null;
  return lastSegment.split('.').pop()?.toLowerCase() ?? null;
}

export function resolveDocumentPreviewKind(
  mimeType?: string | null,
  fileName?: string | null,
  documentUrl?: string | null
): DocumentPreviewKind {
  const normalizedMime = (mimeType ?? '').split(';')[0].trim().toLowerCase();

  if (normalizedMime && !GENERIC_MIME_TYPES.has(normalizedMime)) {
    if (normalizedMime.startsWith('image/')) {
      return 'image';
    }
    if (normalizedMime === 'application/pdf' || normalizedMime === 'text/plain') {
      return 'pdf';
    }
    return 'unsupported';
  }

  const ext = extractExtension(fileName) ?? extractExtension(documentUrl);
  if (ext) {
    if (IMAGE_EXTENSIONS.has(ext)) return 'image';
    if (EMBEDDABLE_EXTENSIONS.has(ext)) return 'pdf';
    if (NON_PREVIEWABLE_EXTENSIONS.has(ext)) return 'unsupported';
  }

  // Backwards-compatible default for callers passing client-generated PDF blob URLs
  // without an explicit MIME type.
  return 'pdf';
}
