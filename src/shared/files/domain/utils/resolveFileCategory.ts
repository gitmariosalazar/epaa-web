import type { FileCategory } from '../repositories/FileRepository';

const VALID_FILE_CATEGORIES: ReadonlySet<FileCategory> = new Set<FileCategory>([
  'incidents',
  'readings',
  'qrcodes',
  'connections',
  'connection_documents',
  'work_orders'
]);

const CATEGORY_ALIASES: Readonly<Record<string, FileCategory>> = {
  incidents: 'incidents',
  incident: 'incidents',
  readings: 'readings',
  reading: 'readings',
  qrcodes: 'qrcodes',
  qrcode: 'qrcodes',
  connections: 'connections',
  connection: 'connections',
  connection_documents: 'connection_documents',
  'connection-documents': 'connection_documents',
  work_orders: 'work_orders',
  'work-orders': 'work_orders',
  workorders: 'work_orders'
};

/**
 * Extracts only the filename (without query string, `/preview` or `/download` suffix,
 * or directory segments) from a file path or URL.
 */
export function extractFileNameFromPath(filePath: string): string {
  const withoutQuery = (filePath || '').split('#')[0].split('?')[0].trim();
  const segments = withoutQuery.split('/').filter(Boolean);
  if (
    segments.length > 1 &&
    (segments[segments.length - 1] === 'preview' ||
      segments[segments.length - 1] === 'download')
  ) {
    segments.pop();
  }
  return segments.length > 0 ? segments[segments.length - 1] : withoutQuery;
}

/**
 * Detects if a file path/URL already encodes a known backend `FileCategory`
 * directory (e.g. `/images/incidents/2-321-...jpg` or `/files/incidents/...`).
 * Falls back to `defaultCategory` when no known category segment is present.
 */
export function resolveFileCategoryFromPath(
  filePath: string | undefined | null,
  defaultCategory: FileCategory
): FileCategory {
  if (!filePath) return defaultCategory;

  const withoutQuery = filePath.split('#')[0].split('?')[0];
  const segments = withoutQuery
    .split('/')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  // Inspect directory segments (exclude the last segment, which is the filename)
  for (let i = segments.length - 2; i >= 0; i -= 1) {
    const mapped = CATEGORY_ALIASES[segments[i]];
    if (mapped && VALID_FILE_CATEGORIES.has(mapped)) {
      return mapped;
    }
  }

  return defaultCategory;
}

/**
 * Builds an ordered, deduplicated list of candidate categories to attempt:
 * primary category first, followed by any configured fallback categories.
 */
export function buildCandidateFileCategories(
  primaryCategory: FileCategory,
  fallbackCategories?: readonly FileCategory[]
): FileCategory[] {
  const candidates: FileCategory[] = [primaryCategory];
  if (!fallbackCategories || fallbackCategories.length === 0) {
    return candidates;
  }

  for (const candidate of fallbackCategories) {
    if (
      VALID_FILE_CATEGORIES.has(candidate) &&
      !candidates.includes(candidate)
    ) {
      candidates.push(candidate);
    }
  }

  return candidates;
}
