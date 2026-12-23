import type {
  GenerateContractDto,
  GeneratedContractResult,
  SolicitudRepository
} from '../../domain/repositories/SolicitudRepository';

export class GenerateContractUseCase {
  private readonly repo: SolicitudRepository;

  constructor(repo: SolicitudRepository) {
    this.repo = repo;
  }

  execute(dto: GenerateContractDto): Promise<GeneratedContractResult> {
    return this.repo.generateContract(dto);
  }
}
