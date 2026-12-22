import type {
  NearbyValveResponse,
  NearbyValvesQuery
} from '../../domain/models/HydraulicGis';
import type { HydraulicGisRepository } from '../../domain/repositories/HydraulicGisRepository';

export class GetNearbyHydraulicValvesUseCase {
  private readonly repository: HydraulicGisRepository;

  constructor(repository: HydraulicGisRepository) {
    this.repository = repository;
  }

  async execute(
    query: NearbyValvesQuery
  ): Promise<readonly NearbyValveResponse[]> {
    return this.repository.getNearbyValves(query);
  }
}
