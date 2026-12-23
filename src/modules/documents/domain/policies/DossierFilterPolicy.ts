import type {
  DocumentCategoryCode,
  DossierCategoryGroup,
  DossierDocumentItem,
  UnifiedDocumentStatus
} from '../models/CategorizedDocumentDossier';

/**
 * Pure Domain Policy (SRP + OCP) — DossierFilterPolicy
 *
 * Handles filtering, status badge visual metadata, safe URL normalization,
 * and formatting for the Categorized Document Center. Zero React/UI deps; zero `any`.
 */

export type DossierStatusFilterBucket =
  | 'ALL'
  | 'APPROVED'
  | 'IN_REVIEW'
  | 'ATTENTION'
  | 'MISSING';

export interface DossierFilterCriteria {
  readonly category: DocumentCategoryCode | 'ALL';
  readonly statusBucket: DossierStatusFilterBucket;
  readonly searchQuery: string;
}

export interface DocumentStatusVisualMeta {
  readonly color: string;
  readonly bg: string;
  readonly bucket: Exclude<DossierStatusFilterBucket, 'ALL'>;
}

const STATUS_VISUAL_MAP: Readonly<
  Record<UnifiedDocumentStatus, DocumentStatusVisualMeta>
> = Object.freeze({
  APROBADO: {
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.12)',
    bucket: 'APPROVED'
  },
  FIRMADO_COMPLETO: {
    color: '#059669',
    bg: 'rgba(5, 150, 105, 0.12)',
    bucket: 'APPROVED'
  },
  GENERADO: {
    color: '#0284c7',
    bg: 'rgba(2, 132, 199, 0.12)',
    bucket: 'APPROVED'
  },
  FIRMADO_PARCIAL: {
    color: '#6366f1',
    bg: 'rgba(99, 102, 241, 0.12)',
    bucket: 'IN_REVIEW'
  },
  EN_REVISION: {
    color: '#3b82f6',
    bg: 'rgba(59, 130, 246, 0.12)',
    bucket: 'IN_REVIEW'
  },
  PENDIENTE: {
    color: '#64748b',
    bg: 'rgba(100, 116, 139, 0.14)',
    bucket: 'MISSING'
  },
  OBSERVADO: {
    color: '#d97706',
    bg: 'rgba(217, 119, 6, 0.14)',
    bucket: 'ATTENTION'
  },
  RECHAZADO: {
    color: '#ef4444',
    bg: 'rgba(239, 68, 68, 0.12)',
    bucket: 'ATTENTION'
  },
  FALTANTE: {
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.12)',
    bucket: 'MISSING'
  }
});

const UPLOADS_PREFIX = '/uploads/connection-documents/';

export const getDocumentStatusVisualMeta = (
  status: UnifiedDocumentStatus
): DocumentStatusVisualMeta => STATUS_VISUAL_MAP[status];

export const resolveDossierDocumentAccess = (
  doc: DossierDocumentItem
): { readonly documentId?: string; readonly documentUrl?: string } => {
  const rawUrl = doc.fileUrl?.trim();
  const normalizedUrl = rawUrl
    ? rawUrl.startsWith(UPLOADS_PREFIX)
      ? `/files/connection_documents/${rawUrl.slice(UPLOADS_PREFIX.length)}/preview`
      : rawUrl
    : undefined;

  if (doc.sourceEntity === 'DOCUMENTO_ADJUNTO' && doc.sourceEntityId) {
    return {
      documentId: doc.sourceEntityId,
      documentUrl: normalizedUrl
    };
  }

  return {
    documentId: undefined,
    documentUrl: normalizedUrl
  };
};

export const filterDossierCategories = (
  categories: readonly DossierCategoryGroup[],
  criteria: DossierFilterCriteria
): readonly DossierCategoryGroup[] => {
  const normalizedQuery = criteria.searchQuery
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  return categories
    .filter(
      (group) => criteria.category === 'ALL' || group.code === criteria.category
    )
    .map((group) => {
      const filteredDocs = group.documents.filter((doc) => {
        if (criteria.statusBucket !== 'ALL') {
          const meta = getDocumentStatusVisualMeta(doc.status);
          if (meta.bucket !== criteria.statusBucket) {
            return false;
          }
        }

        if (!normalizedQuery) return true;

        const searchable = [
          doc.title,
          doc.subtitle,
          doc.documentCode,
          doc.fileName,
          doc.statusLabel,
          doc.observation,
          doc.phaseLabel
        ]
          .filter(Boolean)
          .join(' ')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase();

        return searchable.includes(normalizedQuery);
      });

      return {
        ...group,
        documents: filteredDocs
      };
    })
    .filter((group) => {
      if (
        criteria.category !== 'ALL' ||
        criteria.statusBucket !== 'ALL' ||
        normalizedQuery.length > 0
      ) {
        return group.documents.length > 0;
      }
      return true;
    });
};

export const formatDossierFileSize = (
  sizeInBytes: number | null | undefined
): string | null => {
  if (sizeInBytes === null || sizeInBytes === undefined || sizeInBytes <= 0) {
    return null;
  }
  if (sizeInBytes < 1024) return `${sizeInBytes} B`;
  const kb = sizeInBytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
};

export const formatDossierDate = (isoDate: string | null): string | null => {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};
