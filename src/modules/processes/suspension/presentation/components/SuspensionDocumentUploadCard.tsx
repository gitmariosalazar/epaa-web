/**
 * SuspensionDocumentUploadCard
 *
 * Clean Architecture & SOLID:
 * - SRP: Thin module adapter bridging SuspensionRequirementResponseDto to the
 *        shared reusable DocumentUploadCard component.
 * - OCP / DIP: Delegates rendering, validation, drag-and-drop, and preview to
 *        the shared DocumentUploadCard and its domain ports.
 */
import React, { useMemo } from 'react';
import {
  DocumentUploadCard,
  type DocumentUploadAccent,
  type DocumentUploadBadge,
  type DocumentUploadCardLabels
} from '@/shared/presentation/components/DocumentUploadCard';
import type { SuspensionRequirementResponseDto } from '../../domain/dto/suspension-process.dto';
import { mapSuspensionRequirementToUploadItem } from '../../infrastructure/mappers/suspension-requirement-upload.mapper';

export interface SuspensionDocumentUploadCardProps {
  readonly requirement: SuspensionRequirementResponseDto;
  readonly index: number;
  readonly stepNumber?: number;
  /** Optional override when mandatory semantics depend on workflow stage (e.g. intake vs post-approval). */
  readonly isMandatoryOverride?: boolean;
  readonly file?: File | null;
  readonly disabled?: boolean;
  readonly accent?: DocumentUploadAccent;
  readonly error?: string | null;
  readonly extraBadges?: readonly DocumentUploadBadge[];
  readonly labels?: DocumentUploadCardLabels;
  readonly onSelectFile: (file: File) => void;
  readonly onRemoveFile: () => void;
}

export const SuspensionDocumentUploadCard: React.FC<
  SuspensionDocumentUploadCardProps
> = ({
  requirement,
  index,
  stepNumber,
  isMandatoryOverride,
  file,
  disabled = false,
  accent = 'red',
  error,
  extraBadges,
  labels,
  onSelectFile,
  onRemoveFile
}) => {
  const isMandatory = isMandatoryOverride ?? requirement.isMandatory;

  const uploadRequirement = useMemo(
    () => mapSuspensionRequirementToUploadItem(requirement, isMandatory),
    [requirement, isMandatory]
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
