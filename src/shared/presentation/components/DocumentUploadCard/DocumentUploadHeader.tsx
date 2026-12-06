/**
 * DocumentUploadHeader
 *
 * SRP: Renders the document requirement identity block (index/check indicator,
 *      title, mandatory/optional/cost/uploaded/extra badges, description, and note).
 */
import React from 'react';
import { Check, CheckCircle2, Info } from 'lucide-react';
import type {
  DocumentRequirementItem,
  DocumentUploadBadge
} from '@/shared/domain/models/DocumentUpload';
import type { ResolvedDocumentUploadCardLabels } from './types';

interface DocumentUploadHeaderProps {
  readonly requirement: DocumentRequirementItem;
  readonly displayNumber: number;
  readonly isUploaded: boolean;
  readonly extraBadges?: readonly DocumentUploadBadge[];
  readonly labels: ResolvedDocumentUploadCardLabels;
}

export const DocumentUploadHeader: React.FC<DocumentUploadHeaderProps> = ({
  requirement,
  displayNumber,
  isUploaded,
  extraBadges,
  labels
}) => {
  const hasCost =
    typeof requirement.cost === 'number' &&
    Number.isFinite(requirement.cost) &&
    requirement.cost > 0;

  return (
    <div className="doc-upload-card__header">
      <div className="doc-upload-card__index" aria-hidden="true">
        {isUploaded ? <Check size={18} strokeWidth={2.8} /> : displayNumber}
      </div>

      <div className="doc-upload-card__meta">
        <div className="doc-upload-card__title-row">
          <h3 className="doc-upload-card__title">{requirement.title}</h3>
          <div className="doc-upload-card__badges">
            {requirement.isMandatory ? (
              <span className="doc-upload-card__badge doc-upload-card__badge--mandatory">
                {labels.mandatoryBadge}
              </span>
            ) : (
              <span className="doc-upload-card__badge doc-upload-card__badge--optional">
                {labels.optionalBadge}
              </span>
            )}

            {hasCost && requirement.cost !== undefined && (
              <span className="doc-upload-card__badge doc-upload-card__badge--cost">
                ${requirement.cost.toFixed(2)} USD
              </span>
            )}

            {extraBadges?.map((badge, badgeIdx) => (
              <span
                key={badge.id ?? `${badge.label}-${badgeIdx}`}
                className={`doc-upload-card__badge doc-upload-card__badge--tone-${badge.tone}`}
              >
                {badge.label}
              </span>
            ))}

            {isUploaded && (
              <span className="doc-upload-card__badge doc-upload-card__badge--uploaded">
                <CheckCircle2 size={11} /> {labels.uploadedBadge}
              </span>
            )}
          </div>
        </div>

        {requirement.description && (
          <p className="doc-upload-card__desc">{requirement.description}</p>
        )}

        {requirement.note && (
          <p className="doc-upload-card__note">
            <Info size={12} className="doc-upload-card__note-icon" />
            <span>{requirement.note}</span>
          </p>
        )}
      </div>
    </div>
  );
};
