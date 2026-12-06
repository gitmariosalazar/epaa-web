/**
 * ValidateDocumentFileUseCase
 *
 * Application-layer implementation of IDocumentFileValidator.
 *
 * Clean Architecture: Depends strictly on the shared domain layer (models, ports,
 * and pure utilities). Zero React or browser APIs.
 *
 * SOLID:
 * - SRP: Single responsibility — validate a file descriptor against extension and size rules.
 * - LSP: Strictly honors IDocumentFileValidator contract for any consumer.
 */
import type {
  DocumentFileConstraints,
  DocumentFileDescriptor,
  DocumentValidationResult
} from '../../domain/models/DocumentUpload';
import type { IDocumentFileValidator } from '../../domain/services/IDocumentFileValidator';
import {
  extractDocumentFileExtension,
  formatAllowedExtensionsLabel,
  formatDocumentFileSize,
  normalizeAllowedExtensions,
  resolveMaxDocumentSizeMb
} from '../../domain/utils/DocumentFileUtils';

const BYTES_PER_MEGABYTE = 1024 * 1024;

export class ValidateDocumentFileUseCase implements IDocumentFileValidator {
  validate(
    file: DocumentFileDescriptor,
    constraints: DocumentFileConstraints
  ): DocumentValidationResult {
    if (!Number.isFinite(file.size) || file.size <= 0) {
      return {
        valid: false,
        errorCode: 'EMPTY_FILE',
        errorMessage: 'El archivo seleccionado está vacío.'
      };
    }

    const allowedExtensions = normalizeAllowedExtensions(
      constraints.allowedExtensions
    );
    const formatsLabel = formatAllowedExtensionsLabel(allowedExtensions);
    const ext = extractDocumentFileExtension(file.name);

    if (!ext) {
      return {
        valid: false,
        errorCode: 'INVALID_EXTENSION',
        errorMessage: `El archivo no tiene una extensión válida. Use: ${formatsLabel}.`
      };
    }

    if (!allowedExtensions.includes(ext)) {
      return {
        valid: false,
        errorCode: 'INVALID_EXTENSION',
        errorMessage: `Formato .${ext.toUpperCase()} no permitido. Use: ${formatsLabel}.`
      };
    }

    const maxSizeMb = resolveMaxDocumentSizeMb(constraints.maxSizeMb);
    const maxBytes = maxSizeMb * BYTES_PER_MEGABYTE;

    if (file.size > maxBytes) {
      return {
        valid: false,
        errorCode: 'FILE_TOO_LARGE',
        errorMessage: `El archivo supera el límite de ${maxSizeMb} MB (${formatDocumentFileSize(file.size)}).`
      };
    }

    return { valid: true };
  }
}

export const defaultDocumentFileValidator: IDocumentFileValidator =
  new ValidateDocumentFileUseCase();
