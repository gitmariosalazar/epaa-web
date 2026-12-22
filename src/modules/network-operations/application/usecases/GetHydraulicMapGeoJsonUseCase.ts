import type {
  HydraulicMapFilterQuery,
  HydraulicMapGeoJsonResponse
} from '../../domain/models/HydraulicGis';
import type { HydraulicGisRepository } from '../../domain/repositories/HydraulicGisRepository';

export class GetHydraulicMapGeoJsonUseCase {
  private readonly repository: HydraulicGisRepository;

  constructor(repository: HydraulicGisRepository) {
    this.repository = repository;
  }

  async execute(
    query?: HydraulicMapFilterQuery
  ): Promise<HydraulicMapGeoJsonResponse> {
    return this.repository.getHydraulicMap(query);
  }
}
