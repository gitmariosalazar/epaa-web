import type { Connection } from '../models/Connection';
import { ACTIVE_STATES } from '../models/ConnectionState';
import {
  ConnectionLegendCategory,
  ConnectionLegendSymbolType,
  type ConnectionLegendCategoryValue,
  type ConnectionMapLegendGroup,
  type ConnectionMapLegendItem,
  type ConnectionMapMetricsSnapshot
} from '../models/ConnectionMapLegend';

const CATEGORY_TITLES: Partial<Record<ConnectionLegendCategoryValue, string>> = {
  [ConnectionLegendCategory.MARKERS]: 'Marcadores en Mapa',
  [ConnectionLegendCategory.STATUS_AND_SERVICES]: 'Estados y Cobertura'
};

const CATEGORY_ORDER: readonly ConnectionLegendCategoryValue[] = [
  ConnectionLegendCategory.MARKERS,
  ConnectionLegendCategory.STATUS_AND_SERVICES
];

const MARKER_SYMBOLOGY_ITEMS: readonly ConnectionMapLegendItem[] = [
  {
    id: 'marker-connection-pin',
    label: 'Acometida Georreferenciada',
    description: 'Pin de ubicación en reposo sobre el mapa',
    category: ConnectionLegendCategory.MARKERS,
    symbolType: ConnectionLegendSymbolType.PIN,
    colorHex: '#ef4444'
  },
  {
    id: 'marker-selected-core',
    label: 'Acometida Seleccionada',
    description: 'Núcleo verde destacado con pulso energético al seleccionar',
    category: ConnectionLegendCategory.MARKERS,
    symbolType: ConnectionLegendSymbolType.PULSE_DOT,
    colorHex: '#16a34a'
  },
  {
    id: 'marker-hover-active',
    label: 'Pulso Estado Activo',
    description: 'Halo verde al señalar o seleccionar una acometida activa',
    category: ConnectionLegendCategory.MARKERS,
    symbolType: ConnectionLegendSymbolType.RING,
    colorHex: '#10b981'
  },
  {
    id: 'marker-hover-inactive',
    label: 'Pulso Estado Inactivo',
    description: 'Halo rojo para acometidas sin estado operativo activo',
    category: ConnectionLegendCategory.MARKERS,
    symbolType: ConnectionLegendSymbolType.RING,
    colorHex: '#ef4444'
  }
];

function hasValidCoordinates(connection: Connection): boolean {
  const lat = Number(connection.latitude);
  const lng = Number(connection.longitude);
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    (lat !== 0 || lng !== 0) &&
    Boolean(connection.latitude) &&
    Boolean(connection.longitude)
  );
}

/**
 * Domain service responsible for computing Service Connections Map metrics
 * and providing the symbology legend catalog.
 *
 * Open/Closed Principle: new legend categories or entries can be registered
 * here without modifying UI presentation components.
 */
export class ConnectionMapLegendCatalog {
  static computeMetrics(
    connections: readonly Connection[],
    visibleInViewportCount: number
  ): ConnectionMapMetricsSnapshot {
    let georeferencedCount = 0;
    let activeCount = 0;
    let restrictedOrInactiveCount = 0;
    let withIncidentsCount = 0;
    let withSewerageCount = 0;

    for (const connection of connections) {
      if (hasValidCoordinates(connection)) {
        georeferencedCount += 1;
      }

      if (ACTIVE_STATES.has(connection.connectionStatus)) {
        activeCount += 1;
      } else {
        restrictedOrInactiveCount += 1;
      }

      if (Number(connection.incidents) > 0) {
        withIncidentsCount += 1;
      }

      if (connection.connectionSewerage) {
        withSewerageCount += 1;
      }
    }

    return {
      totalConnections: connections.length,
      georeferencedCount,
      visibleInViewportCount,
      activeCount,
      restrictedOrInactiveCount,
      withIncidentsCount,
      withSewerageCount
    };
  }

  static getGroups(
    metrics?: ConnectionMapMetricsSnapshot
  ): readonly ConnectionMapLegendGroup[] {
    const statusItems: readonly ConnectionMapLegendItem[] = [
      {
        id: 'status-active',
        label: 'Acometidas Activas',
        description: 'Acometidas en estado operativo ACTIVA',
        category: ConnectionLegendCategory.STATUS_AND_SERVICES,
        symbolType: ConnectionLegendSymbolType.DOT,
        colorHex: '#10b981',
        count: metrics?.activeCount
      },
      {
        id: 'status-restricted-inactive',
        label: 'Restringidas / Inactivas',
        description:
          'Suspendidas, cortadas por mora, clausuradas o pendientes de revisión',
        category: ConnectionLegendCategory.STATUS_AND_SERVICES,
        symbolType: ConnectionLegendSymbolType.DOT,
        colorHex: '#f59e0b',
        count: metrics?.restrictedOrInactiveCount
      },
      {
        id: 'status-incidents',
        label: 'Con Incidencias',
        description: 'Acometidas con uno o más incidentes reportados',
        category: ConnectionLegendCategory.STATUS_AND_SERVICES,
        symbolType: ConnectionLegendSymbolType.DOT,
        colorHex: '#ef4444',
        count: metrics?.withIncidentsCount
      },
      {
        id: 'service-sewerage',
        label: 'Con Alcantarillado',
        description: 'Acometidas que cuentan con servicio de alcantarillado',
        category: ConnectionLegendCategory.STATUS_AND_SERVICES,
        symbolType: ConnectionLegendSymbolType.DOT,
        colorHex: '#0ea5e9',
        count: metrics?.withSewerageCount
      }
    ];

    const allItems: readonly ConnectionMapLegendItem[] = [
      ...MARKER_SYMBOLOGY_ITEMS,
      ...statusItems
    ];

    return CATEGORY_ORDER.map((category) => ({
      category,
      title: CATEGORY_TITLES[category] ?? category,
      items: allItems.filter((item) => item.category === category)
    }));
  }
}
