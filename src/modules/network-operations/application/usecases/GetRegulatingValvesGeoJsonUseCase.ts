import type {
  RegulatingValveFilterQuery,
  ValveGeoJsonResponse
} from '../../domain/models/HydraulicGis';
import type { HydraulicGisRepository } from '../../domain/repositories/HydraulicGisRepository';

export class GetRegulatingValvesGeoJsonUseCase {
  private readonly repository: HydraulicGisRepository;

  constructor(repository: HydraulicGisRepository) {
    this.repository = repository;
  }

  async execute(
    query?: RegulatingValveFilterQuery
  ): Promise<ValveGeoJsonResponse> {
    return this.repository.getRegulatingValvesGeoJson(query);
  }
}
