import type { SectorValvesSummaryResponse } from '../../domain/models/HydraulicGis';
import type { HydraulicGisRepository } from '../../domain/repositories/HydraulicGisRepository';

export class GetHydraulicSectorValvesSummaryUseCase {
  private readonly repository: HydraulicGisRepository;

  constructor(repository: HydraulicGisRepository) {
    this.repository = repository;
  }

  async execute(): Promise<readonly SectorValvesSummaryResponse[]> {
    return this.repository.getSectorValvesSummary();
  }
}
