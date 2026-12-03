import type {
  ListOwnerChangeRequestsQueryDto,
  PaginatedOwnerChangeRequestsResponseDto,
} from '../../domain/dto/owner-process.dto';
import type { OwnerProcessRepository } from '../../domain/repositories/OwnerProcessRepository';

export class ListOwnerChangeRequestsUseCase {
  private readonly repository: OwnerProcessRepository;

  constructor(repository: OwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(
    query?: ListOwnerChangeRequestsQueryDto,
  ): Promise<PaginatedOwnerChangeRequestsResponseDto> {
    return this.repository.listRequests(query);
  }
}
