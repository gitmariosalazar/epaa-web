import type { GeoJsonFeature } from '../models/GeoJsonFeature';
import { NodeClassifier } from './NodeClassifier';

export interface TankAnalyticsTarget {
  readonly tankCode: string;
  readonly displayName: string;
}

/**
 * Pure domain service that resolves the legacy tank code (`codigo_tanque`)
 * from the currently selected map feature (Hydraulic Sector, Tank, or Plant).
 */
export class TankAnalyticsTargetResolver {
  static resolve(
    selectedNode: GeoJsonFeature | null | undefined,
    features: readonly GeoJsonFeature[] | null | undefined
  ): TankAnalyticsTarget | null {
    if (!selectedNode) {
      return null;
    }

    if (NodeClassifier.isHydraulicSector(selectedNode)) {
      const sectorCode = selectedNode.properties.code?.trim();
      if (!sectorCode) {
        return null;
      }

      return {
        tankCode: sectorCode,
        displayName: selectedNode.properties.name?.trim() || sectorCode
      };
    }

    if (
      NodeClassifier.isTank(selectedNode) ||
      NodeClassifier.isPlant(selectedNode)
    ) {
      const nodeCode = selectedNode.properties.code?.trim();
      const nodeName = selectedNode.properties.name?.trim();

      const linkedSector = TankAnalyticsTargetResolver.findLinkedSector(
        features,
        nodeCode,
        nodeName
      );

      if (linkedSector?.properties.code?.trim()) {
        const linkedCode = linkedSector.properties.code.trim();
        return {
          tankCode: linkedCode,
          displayName:
            nodeName || linkedSector.properties.name?.trim() || linkedCode
        };
      }

      if (nodeCode) {
        return {
          tankCode: nodeCode,
          displayName: nodeName || nodeCode
        };
      }
    }

    return null;
  }

  private static findLinkedSector(
    features: readonly GeoJsonFeature[] | null | undefined,
    nodeCode?: string,
    nodeName?: string
  ): GeoJsonFeature | null {
    if (!features || features.length === 0) {
      return null;
    }

    return (
      features.find((feature) => {
        if (!NodeClassifier.isHydraulicSector(feature)) {
          return false;
        }
        const matchesSourceCode =
          Boolean(nodeCode) &&
          feature.properties.sourceCode?.trim().toUpperCase() ===
            nodeCode?.toUpperCase();
        const matchesSuppliedByTank =
          Boolean(nodeName) &&
          feature.properties.suppliedByTank?.trim().toLowerCase() ===
            nodeName?.toLowerCase();
        const matchesName =
          Boolean(nodeName) &&
          feature.properties.name?.trim().toLowerCase() ===
            nodeName?.toLowerCase();

        return matchesSourceCode || matchesSuppliedByTank || matchesName;
      }) ?? null
    );
  }
}
