/**
 * Presentation contracts for the reusable DocumentUploadCard component.
 *
 * Clean Architecture: Depends ONLY on shared domain models & ports (never on
 * module-specific DTOs or contexts).
 * SOLID (ISP & OCP): Narrow, extensible interfaces with zero `any`.
 */
import type {
  DocumentRequirementItem,
  DocumentUploadBadge
} from '@/shared/domain/models/DocumentUpload';
import type { IDocumentFileValidator } from '@/shared/domain/services/IDocumentFileValidator';
import type { ILocalFilePreviewService } from '@/shared/domain/services/ILocalFilePreviewService';

export type DocumentUploadAccent =
  | 'emerald'
  | 'purple'
  | 'red'
  | 'amber'
  | 'blue'
  | 'indigo';

export interface DocumentUploadCardLabels {
  readonly mandatoryBadge?: string;
  readonly optionalBadge?: string;
  readonly uploadedBadge?: string;
  readonly uploadCta?: string;
  readonly draggingCta?: string;
  readonly dragHint?: string;
  readonly maxSizePrefix?: string;
  readonly readyStatus?: string;
  readonly previewAction?: string;
  readonly replaceAction?: string;
  readonly removeActionTitle?: string;
  readonly fallbackExtensionLabel?: string;
}

export interface ResolvedDocumentUploadCardLabels {
  readonly mandatoryBadge: string;
  readonly optionalBadge: string;
  readonly uploadedBadge: string;
  readonly uploadCta: string;
  readonly draggingCta: string;
  readonly dragHint: string;
  readonly maxSizePrefix: string;
  readonly readyStatus: string;
  readonly previewAction: string;
  readonly replaceAction: string;
  readonly removeActionTitle: string;
  readonly fallbackExtensionLabel: string;
}

export const DEFAULT_DOCUMENT_UPLOAD_LABELS: ResolvedDocumentUploadCardLabels =
  {
    mandatoryBadge: 'Obligatorio',
    optionalBadge: 'Opcional',
    uploadedBadge: 'Cargado',
    uploadCta: 'Subir documento',
    draggingCta: 'Suelta el archivo aquí',
    dragHint: 'o arrastra aquí',
    maxSizePrefix: 'Máx.',
    readyStatus: 'Listo',
    previewAction: 'Ver',
    replaceAction: 'Cambiar',
    removeActionTitle: 'Quitar archivo',
    fallbackExtensionLabel: 'ARCHIVO'
  };

export interface DocumentUploadCardProps {
  readonly requirement: DocumentRequirementItem;
  /** Zero-based position in the requirement list (rendered as index + 1 unless stepNumber is set). */
  readonly index: number;
  /** Optional explicit numeric badge to render instead of index + 1. */
  readonly stepNumber?: number;
  readonly file?: File | null;
  readonly disabled?: boolean;
  readonly accent?: DocumentUploadAccent;
  /** Optional external validation or server error message to display below the card. */
  readonly error?: string | null;
  /** Optional additional badges for module-specific metadata (OCP). */
  readonly extraBadges?: readonly DocumentUploadBadge[];
  /** Optional label overrides for domain-specific copy (OCP). */
  readonly labels?: DocumentUploadCardLabels;
  /** Injectable validation strategy (DIP). Defaults to ValidateDocumentFileUseCase. */
  readonly validator?: IDocumentFileValidator;
  /** Injectable local file preview strategy (DIP). Defaults to BrowserLocalFilePreviewService. */
  readonly previewService?: ILocalFilePreviewService;
  readonly onSelectFile: (file: File) => void;
  readonly onRemoveFile: () => void;
  /** Optional callback overriding preview behavior (e.g. opening an in-app modal). */
  readonly onPreviewFile?: (file: File) => void;
  /** Optional callback fired whenever client-side file validation fails. */
  readonly onValidationError?: (message: string) => void;
  readonly className?: string;
}
