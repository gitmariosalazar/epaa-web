import type {
  HydraulicMapFeature,
  ValveGeoJsonFeature
} from '../models/HydraulicGis';
import { HydraulicGisVisualPolicy } from './HydraulicGisVisualPolicy';

export type ValveCatalogTab = 'all' | 'regulating' | 'control' | 'closed';

/**
 * Pure domain policy for extracting, filtering, and evaluating focus/closure
 * states for the hydraulic valve simulation catalog.
 */
export class ValveSimulationCatalogPolicy {
  public static extractValveFeatures(
    features: readonly HydraulicMapFeature[]
  ): readonly ValveGeoJsonFeature[] {
    return features.filter((feature): feature is ValveGeoJsonFeature =>
      HydraulicGisVisualPolicy.isValveFeature(feature)
    );
  }

  public static isValveClosed(
    valveCode: string,
    closedValveCodes: ReadonlySet<string>
  ): boolean {
    return closedValveCodes.has(valveCode.trim().toUpperCase());
  }

  public static isValveFocused(
    valveCode: string,
    selectedValveCode: string | null | undefined
  ): boolean {
    if (!selectedValveCode) return false;
    return (
      valveCode.trim().toUpperCase() === selectedValveCode.trim().toUpperCase()
    );
  }

  public static filterValves(
    valves: readonly ValveGeoJsonFeature[],
    activeTab: ValveCatalogTab,
    searchTerm: string,
    closedValveCodes: ReadonlySet<string>
  ): readonly ValveGeoJsonFeature[] {
    const query = searchTerm.trim().toLowerCase();

    return valves.filter((feature) => {
      const props = feature.properties;
      const isClosed = this.isValveClosed(props.code, closedValveCodes);

      if (activeTab === 'regulating' && props.valveType !== 'regulating') {
        return false;
      }
      if (activeTab === 'control' && props.valveType !== 'control') {
        return false;
      }
      if (activeTab === 'closed' && !isClosed) {
        return false;
      }

      if (!query) return true;
      return (
        props.code.toLowerCase().includes(query) ||
        (props.sector ?? '').toLowerCase().includes(query) ||
        (props.zoneCode ?? '').toLowerCase().includes(query) ||
        (props.diameter ?? '').toLowerCase().includes(query)
      );
    });
  }
}
