import type { HydraulicMapFeature } from '../../domain/models/HydraulicGis';
import type { ValveClosureSimulationImpact } from '../../domain/models/HydraulicSimulation';
import { HydraulicSimulationPolicy } from '../../domain/services/HydraulicSimulationPolicy';

export class ComputeValveClosureImpactUseCase {
  execute(
    features: readonly HydraulicMapFeature[],
    closedValveCodes: readonly string[]
  ): ValveClosureSimulationImpact {
    const normalizedSet = new Set<string>(
      closedValveCodes
        .map((code) => HydraulicSimulationPolicy.normalizeCode(code))
        .filter(Boolean)
    );
    return HydraulicSimulationPolicy.computeClosureImpact(
      features,
      normalizedSet
    );
  }
}
