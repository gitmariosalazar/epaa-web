/**
 * Pure domain utilities for document files, constraints normalization,
 * file size formatting, and file kind classification.
 *
 * Clean Architecture: Zero React, zero DOM/browser APIs, deterministic pure functions.
 */
import type {
  DocumentFileConstraints,
  DocumentFileDescriptor,
  DocumentFileKind
} from '../models/DocumentUpload';

export const DEFAULT_ALLOWED_DOCUMENT_EXTENSIONS: readonly string[] = [
  'pdf',
  'jpg',
  'jpeg',
  'png'
];

export const DEFAULT_MAX_DOCUMENT_SIZE_MB = 10;

export function extractDocumentFileExtension(fileName: string): string {
  const trimmed = fileName.trim();
  const lastDot = trimmed.lastIndexOf('.');
  if (lastDot <= 0 || lastDot === trimmed.length - 1) {
    return '';
  }
  return trimmed.slice(lastDot + 1).toLowerCase();
}

export function normalizeAllowedExtensions(
  extensions?: readonly string[]
): string[] {
  if (!extensions || extensions.length === 0) {
    return [...DEFAULT_ALLOWED_DOCUMENT_EXTENSIONS];
  }

  const normalized = extensions
    .map((ext) => ext.trim().replace(/^\./, '').toLowerCase())
    .filter((ext) => ext.length > 0);

  return normalized.length > 0
    ? Array.from(new Set(normalized))
    : [...DEFAULT_ALLOWED_DOCUMENT_EXTENSIONS];
}

export function resolveMaxDocumentSizeMb(maxSizeMb?: number): number {
  return typeof maxSizeMb === 'number' &&
    Number.isFinite(maxSizeMb) &&
    maxSizeMb > 0
    ? maxSizeMb
    : DEFAULT_MAX_DOCUMENT_SIZE_MB;
}

export function resolveDocumentFileConstraints(
  allowedExtensions?: readonly string[],
  maxSizeMb?: number
): DocumentFileConstraints {
  return {
    allowedExtensions: normalizeAllowedExtensions(allowedExtensions),
    maxSizeMb: resolveMaxDocumentSizeMb(maxSizeMb)
  };
}

export function buildFileAcceptAttribute(
  allowedExtensions: readonly string[]
): string {
  return allowedExtensions.map((ext) => `.${ext}`).join(',');
}

export function formatAllowedExtensionsLabel(
  allowedExtensions: readonly string[]
): string {
  return allowedExtensions.map((ext) => ext.toUpperCase()).join(' · ');
}

export function formatDocumentFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function resolveDocumentFileKind(
  file: DocumentFileDescriptor
): DocumentFileKind {
  if (file.type.startsWith('image/')) {
    return 'image';
  }
  if (
    file.type === 'application/pdf' ||
    extractDocumentFileExtension(file.name) === 'pdf'
  ) {
    return 'pdf';
  }
  return 'other';
}
