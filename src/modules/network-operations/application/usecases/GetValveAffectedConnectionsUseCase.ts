import type {
  ValveAffectedConnectionsQuery,
  ValveAffectedConnectionsResponse
} from '../../domain/models/HydraulicGis';
import type { HydraulicGisRepository } from '../../domain/repositories/HydraulicGisRepository';

export class GetValveAffectedConnectionsUseCase {
  private readonly repository: HydraulicGisRepository;

  constructor(repository: HydraulicGisRepository) {
    this.repository = repository;
  }

  async execute(
    query: ValveAffectedConnectionsQuery
  ): Promise<ValveAffectedConnectionsResponse> {
    return this.repository.getAffectedConnectionsByValves(query);
  }
}
