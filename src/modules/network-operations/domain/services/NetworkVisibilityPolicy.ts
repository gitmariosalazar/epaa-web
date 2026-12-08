import type { GeoJsonFeature } from '../models/GeoJsonFeature';
import { NodeClassifier } from './NodeClassifier';

export interface TankConnectionSummary {
  readonly name: string;
  readonly count: number;
}

export type PolygonHighlightState = 'default' | 'selected' | 'dimmed';

/**
 * Domain Service enforcing visibility and performance invariants for the
 * EPAA SCADA network map.
 *
 * Core invariants:
 * 1. Household connections (acometidas) and their virtual links MUST ONLY
 *    be displayed for a specifically selected tank or plant—never all at once.
 * 2. Hydraulic sector polygons for all plants and tanks ALWAYS remain visible
 *    so operators retain full coverage context, with the active/selected
 *    polygon visually distinguished from the rest.
 */
export class NetworkVisibilityPolicy {
  /**
   * Returns true only when a concrete tank or plant is selected, allowing
   * its associated connections to be rendered or listed.
   */
  static canDisplayConnections(activeTankName?: string | null): boolean {
    return Boolean(activeTankName && activeTankName.trim().length > 0);
  }

  /**
   * Filters GeoJSON features to render on the map according to the active tank.
   * - Hydraulic sector polygons are ALWAYS kept visible.
   * - Household connections and virtual links are strictly excluded when no tank
   *   is selected, and strictly scoped to the selected tank when one is active.
   */
  static filterMapFeatures(
    features: readonly GeoJsonFeature[] | undefined | null,
    activeTankFilter?: string | null
  ): GeoJsonFeature[] {
    if (!features || features.length === 0) {
      return [];
    }

    if (!this.canDisplayConnections(activeTankFilter)) {
      return features.filter(
        (feature) =>
          !NodeClassifier.isConnection(feature) &&
          feature.properties?.nodeType !== 'VIRTUAL_LINK'
      );
    }

    return features.filter((feature) => {
      // 1. Hydraulic sector polygons (plants & tanks coverage) are ALWAYS shown
      if (NodeClassifier.isHydraulicSector(feature)) {
        return true;
      }

      // 2. Macro facilities remain visible for spatial context
      if (NodeClassifier.isPlant(feature) || NodeClassifier.isPump(feature)) {
        return true;
      }

      // 3. Transmission / conduction pipelines linked to the active facility
      if (
        feature.properties?.nodeType === 'TRANSMISSION_LINK' ||
        feature.properties?.nodeType === 'PIPELINE'
      ) {
        return (
          feature.properties?.source === activeTankFilter ||
          feature.properties?.destination === activeTankFilter
        );
      }

      // 4. Selected tank
      if (NodeClassifier.isTank(feature)) {
        return feature.properties?.name === activeTankFilter;
      }

      // 5. Household connections strictly belonging to the selected tank/plant
      if (NodeClassifier.isConnection(feature)) {
        return feature.properties?.suppliedByTank === activeTankFilter;
      }

      // 6. Virtual links originating from the selected tank/plant
      if (feature.properties?.nodeType === 'VIRTUAL_LINK') {
        return feature.properties?.source === activeTankFilter;
      }

      return false;
    });
  }

  /**
   * Determines whether a hydraulic sector polygon should render in its default
   * style, highlighted as the selected polygon, or dimmed to contrast against
   * the currently active selection.
   */
  static resolveHydraulicSectorState(
    feature: GeoJsonFeature,
    selectedNode?: GeoJsonFeature | null,
    activeTankFilter?: string | null
  ): PolygonHighlightState {
    if (!NodeClassifier.isHydraulicSector(feature)) {
      return 'default';
    }

    // Priority 1: A specific polygon was directly clicked/selected
    if (selectedNode && NodeClassifier.isHydraulicSector(selectedNode)) {
      const matchesById =
        selectedNode.id !== undefined && feature.id === selectedNode.id;
      const matchesByCode =
        Boolean(selectedNode.properties?.code) &&
        feature.properties?.code === selectedNode.properties?.code;
      const matchesByName =
        Boolean(selectedNode.properties?.name) &&
        feature.properties?.name === selectedNode.properties?.name;

      return matchesById || matchesByCode || matchesByName
        ? 'selected'
        : 'dimmed';
    }

    // Priority 2: A tank/plant filter or tank/plant/connection node is active
    const targetTank =
      (this.canDisplayConnections(activeTankFilter) ? activeTankFilter : null) ||
      (selectedNode &&
      (NodeClassifier.isTank(selectedNode) ||
        NodeClassifier.isPlant(selectedNode))
        ? selectedNode.properties?.name || null
        : null) ||
      (selectedNode && NodeClassifier.isConnection(selectedNode)
        ? selectedNode.properties?.suppliedByTank || null
        : null);

    if (!targetTank) {
      return 'default';
    }

    const belongsToActiveFacility =
      feature.properties?.suppliedByTank === targetTank ||
      feature.properties?.name === targetTank;

    return belongsToActiveFacility ? 'selected' : 'dimmed';
  }

  /**
   * Returns household connections strictly supplied by the specified tank/plant.
   * Never returns the full network connection list when no tank is active.
   */
  static getConnectionsByTank(
    features: readonly GeoJsonFeature[] | undefined | null,
    tankName?: string | null
  ): GeoJsonFeature[] {
    if (!features || !this.canDisplayConnections(tankName)) {
      return [];
    }

    return features.filter(
      (feature) =>
        NodeClassifier.isConnection(feature) &&
        feature.properties?.suppliedByTank === tankName
    );
  }

  /**
   * Aggregates available tanks and plants with their respective connection counts.
   */
  static extractTankSummaries(
    features: readonly GeoJsonFeature[] | undefined | null
  ): TankConnectionSummary[] {
    if (!features || features.length === 0) {
      return [];
    }

    const tankRecord: Record<string, { name: string; count: number }> = {};

    features.forEach((feature) => {
      if (
        (NodeClassifier.isTank(feature) || NodeClassifier.isPlant(feature)) &&
        feature.properties?.name
      ) {
        if (!tankRecord[feature.properties.name]) {
          tankRecord[feature.properties.name] = {
            name: feature.properties.name,
            count: 0
          };
        }
      }
    });

    features.forEach((feature) => {
      if (!NodeClassifier.isConnection(feature)) return;
      const tankName = feature.properties?.suppliedByTank;
      if (tankName) {
        if (tankRecord[tankName]) {
          tankRecord[tankName].count += 1;
        } else {
          tankRecord[tankName] = { name: tankName, count: 1 };
        }
      }
    });

    return Object.values(tankRecord).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }
}
