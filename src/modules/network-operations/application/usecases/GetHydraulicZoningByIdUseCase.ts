import type { ZoningZoneDetailResponse } from '../../domain/models/HydraulicGis';
import type { HydraulicGisRepository } from '../../domain/repositories/HydraulicGisRepository';

export class GetHydraulicZoningByIdUseCase {
  private readonly repository: HydraulicGisRepository;

  constructor(repository: HydraulicGisRepository) {
    this.repository = repository;
  }

  async execute(id: number): Promise<ZoningZoneDetailResponse> {
    return this.repository.getZoningById(id);
  }
}
