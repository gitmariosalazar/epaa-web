import type {
  ControlValveFilterQuery,
  ValveGeoJsonResponse
} from '../../domain/models/HydraulicGis';
import type { HydraulicGisRepository } from '../../domain/repositories/HydraulicGisRepository';

export class GetControlValvesGeoJsonUseCase {
  private readonly repository: HydraulicGisRepository;

  constructor(repository: HydraulicGisRepository) {
    this.repository = repository;
  }

  async execute(query?: ControlValveFilterQuery): Promise<ValveGeoJsonResponse> {
    return this.repository.getControlValvesGeoJson(query);
  }
}
