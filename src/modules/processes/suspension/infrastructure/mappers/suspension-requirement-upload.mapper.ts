/**
 * Mapper translating Suspension module requirement DTOs into the shared
 * domain-agnostic DocumentRequirementItem contract.
 *
 * Clean Architecture: Adapter layer isolating module-specific DTOs from
 * shared reusable presentation components.
 */
import type { DocumentRequirementItem } from '@/shared/domain/models/DocumentUpload';
import type { SuspensionRequirementResponseDto } from '../../domain/dto/suspension-process.dto';

export function mapSuspensionRequirementToUploadItem(
  requirement: SuspensionRequirementResponseDto,
  isMandatoryAtIntake: boolean
): DocumentRequirementItem {
  return {
    id: requirement.requirementId,
    title: requirement.documentTypeName,
    description: requirement.description,
    note: requirement.note,
    isMandatory: isMandatoryAtIntake,
    cost: requirement.cost,
    allowedExtensions: requirement.allowedExtensions,
    maxSizeMb: requirement.maxSizeMb
  };
}
