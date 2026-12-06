/**
 * Mapper translating Benefit Process requirement DTOs into the shared
 * domain-agnostic DocumentRequirementItem contract.
 *
 * Clean Architecture: Adapter layer isolating module-specific DTOs from
 * shared reusable presentation components.
 */
import type { DocumentRequirementItem } from '@/shared/domain/models/DocumentUpload';
import type { BenefitRequirementResponseDto } from '../../domain/dto/benefit-process.dto';

export function mapBenefitRequirementToUploadItem(
  requirement: BenefitRequirementResponseDto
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
