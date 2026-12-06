/**
 * OwnerDocumentUploadCard
 *
 * Clean Architecture & SOLID:
 * - SRP: Thin module adapter bridging OwnerRequirementResponseDto to the
 *        shared reusable DocumentUploadCard component.
 * - OCP / DIP: Delegates rendering, file validation, drag-and-drop, and local
 *        preview to the shared DocumentUploadCard and its domain abstractions.
 */
import React, { useMemo } from 'react';
import {
  DocumentUploadCard,
  type DocumentUploadAccent,
  type DocumentUploadBadge,
  type DocumentUploadCardLabels
} from '@/shared/presentation/components/DocumentUploadCard';
import type { OwnerRequirementResponseDto } from '../../domain/dto/owner-process.dto';
import { mapOwnerRequirementToUploadItem } from '../../infrastructure/mappers/owner-requirement-upload.mapper';

export interface OwnerDocumentUploadCardProps {
  readonly requirement: OwnerRequirementResponseDto;
  readonly index: number;
  readonly stepNumber?: number;
  readonly file?: File | null;
  readonly disabled?: boolean;
  readonly accent?: DocumentUploadAccent;
  readonly error?: string | null;
  readonly extraBadges?: readonly DocumentUploadBadge[];
  readonly labels?: DocumentUploadCardLabels;
  readonly onSelectFile: (file: File) => void;
  readonly onRemoveFile: () => void;
}

export const OwnerDocumentUploadCard: React.FC<
  OwnerDocumentUploadCardProps
> = ({
  requirement,
  index,
  stepNumber,
  file,
  disabled = false,
  accent = 'amber',
  error,
  extraBadges,
  labels,
  onSelectFile,
  onRemoveFile
}) => {
  const uploadRequirement = useMemo(
    () => mapOwnerRequirementToUploadItem(requirement),
    [requirement]
  );

  return (
    <DocumentUploadCard
      requirement={uploadRequirement}
      index={index}
      stepNumber={stepNumber}
      file={file}
      disabled={disabled}
      accent={accent}
      error={error}
      extraBadges={extraBadges}
      labels={labels}
      onSelectFile={onSelectFile}
      onRemoveFile={onRemoveFile}
    />
  );
};
