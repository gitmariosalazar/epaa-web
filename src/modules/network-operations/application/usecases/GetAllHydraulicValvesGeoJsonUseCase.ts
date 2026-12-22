import type {
  UnifiedValveFilterQuery,
  ValveGeoJsonResponse
} from '../../domain/models/HydraulicGis';
import type { HydraulicGisRepository } from '../../domain/repositories/HydraulicGisRepository';

export class GetAllHydraulicValvesGeoJsonUseCase {
  private readonly repository: HydraulicGisRepository;

  constructor(repository: HydraulicGisRepository) {
    this.repository = repository;
  }

  async execute(query?: UnifiedValveFilterQuery): Promise<ValveGeoJsonResponse> {
    return this.repository.getAllValvesGeoJson(query);
  }
}
