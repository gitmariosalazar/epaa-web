import type {
  OwnerPersonType,
  OwnerRequirementResponseDto,
} from '../../domain/dto/owner-process.dto';
import type { OwnerProcessRepository } from '../../domain/repositories/OwnerProcessRepository';

export class GetOwnerRequirementsUseCase {
  private readonly repository: OwnerProcessRepository;

  constructor(repository: OwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(
    personType?: OwnerPersonType,
  ): Promise<OwnerRequirementResponseDto[]> {
    return this.repository.getRequirements(personType);
  }
}
