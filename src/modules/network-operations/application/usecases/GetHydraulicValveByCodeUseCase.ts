import type { ValveDetailResponse } from '../../domain/models/HydraulicGis';
import type { HydraulicGisRepository } from '../../domain/repositories/HydraulicGisRepository';

export class GetHydraulicValveByCodeUseCase {
  private readonly repository: HydraulicGisRepository;

  constructor(repository: HydraulicGisRepository) {
    this.repository = repository;
  }

  async execute(code: string): Promise<ValveDetailResponse> {
    return this.repository.getValveByCode(code);
  }
}
