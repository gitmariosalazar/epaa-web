import type {
  ZoningFilterQuery,
  ZoningGeoJsonResponse
} from '../../domain/models/HydraulicGis';
import type { HydraulicGisRepository } from '../../domain/repositories/HydraulicGisRepository';

export class GetHydraulicZoningGeoJsonUseCase {
  private readonly repository: HydraulicGisRepository;

  constructor(repository: HydraulicGisRepository) {
    this.repository = repository;
  }

  async execute(query?: ZoningFilterQuery): Promise<ZoningGeoJsonResponse> {
    return this.repository.getZoningGeoJson(query);
  }
}
