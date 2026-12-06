/**
 * Mapper translating Owner Process requirement DTOs into the shared
 * domain-agnostic DocumentRequirementItem contract.
 *
 * Clean Architecture: Adapter layer isolating module-specific DTOs from
 * shared reusable presentation components.
 */
import type { DocumentRequirementItem } from '@/shared/domain/models/DocumentUpload';
import type { OwnerRequirementResponseDto } from '../../domain/dto/owner-process.dto';

export function mapOwnerRequirementToUploadItem(
  requirement: OwnerRequirementResponseDto
): DocumentRequirementItem {
  return {
    id: requirement.requirementId,
    title: requirement.documentTypeName,
    description: requirement.description,
    note: requirement.note,
    isMandatory: requirement.isMandatory,
    cost: requirement.cost,
    allowedExtensions: requirement.allowedExtensions,
    maxSizeMb: requirement.maxSizeMb
  };
}
