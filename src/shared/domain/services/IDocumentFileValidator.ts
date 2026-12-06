/**
 * IDocumentFileValidator
 *
 * Domain port for validating candidate document files against requirement constraints.
 *
 * SOLID:
 * - DIP: Presentation hooks/components depend on this abstraction, never concrete rules.
 * - OCP: New validation strategies (e.g., MIME/magic-byte inspection, antivirus hooks)
 *        can be introduced by implementing this interface without modifying the UI.
 * - ISP: Single focused method.
 */
import type {
  DocumentFileConstraints,
  DocumentFileDescriptor,
  DocumentValidationResult
} from '../models/DocumentUpload';

export interface IDocumentFileValidator {
  validate(
    file: DocumentFileDescriptor,
    constraints: DocumentFileConstraints
  ): DocumentValidationResult;
}
