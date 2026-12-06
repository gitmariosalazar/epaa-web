/**
 * Domain models for reusable document upload requirements and file validation.
 *
 * Clean Architecture: Pure domain contracts with zero React, DOM, or module-specific
 * dependencies. Any process module (benefit, suspension, owner, solicitudes, etc.)
 * maps its own DTOs into these domain contracts.
 */

export type DocumentUploadBadgeTone =
  | 'danger'
  | 'neutral'
  | 'warning'
  | 'success'
  | 'info';

export interface DocumentUploadBadge {
  readonly id?: string;
  readonly label: string;
  readonly tone: DocumentUploadBadgeTone;
}

export interface DocumentRequirementItem {
  readonly id: string;
  readonly title: string;
  readonly description?: string | null;
  readonly note?: string | null;
  readonly isMandatory: boolean;
  readonly cost?: number;
  readonly allowedExtensions?: readonly string[];
  readonly maxSizeMb?: number;
}

export interface DocumentFileConstraints {
  readonly allowedExtensions: readonly string[];
  readonly maxSizeMb: number;
}

/**
 * Narrow structural descriptor of a file (ISP) so domain validation logic
 * never depends on browser-specific File internals and is trivially testable.
 */
export interface DocumentFileDescriptor {
  readonly name: string;
  readonly size: number;
  readonly type: string;
}

export type DocumentFileKind = 'image' | 'pdf' | 'other';

export type DocumentValidationErrorCode =
  | 'EMPTY_FILE'
  | 'INVALID_EXTENSION'
  | 'FILE_TOO_LARGE';

export interface DocumentValidationResult {
  readonly valid: boolean;
  readonly errorCode?: DocumentValidationErrorCode;
  readonly errorMessage?: string;
}
