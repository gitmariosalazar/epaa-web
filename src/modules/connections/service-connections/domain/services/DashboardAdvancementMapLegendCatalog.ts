import type { LiveMapConnectionResponse } from '../models/DashboardStats';
import {
  ConnectionLegendCategory,
  ConnectionLegendSymbolType,
  type ConnectionLegendCategoryValue,
  type ConnectionMapLegendGroup,
  type ConnectionMapLegendItem
} from '../models/ConnectionMapLegend';

export interface DashboardAdvancementMapCounts {
  readonly completed: number;
  readonly pendingClient: number;
  readonly pendingProperty: number;
  readonly pendingGeolocation: number;
  readonly withFacade: number;
  readonly withoutFacade: number;
  readonly meterUpdated: number;
  readonly withRouteLocation: number;
}

const CATEGORY_TITLES: Partial<Record<ConnectionLegendCategoryValue, string>> = {
  [ConnectionLegendCategory.ADVANCEMENT_STATUS]: 'Estado de Avance',
  [ConnectionLegendCategory.FIELD_COVERAGE]: 'Levantamiento en Campo'
};

const CATEGORY_ORDER: readonly ConnectionLegendCategoryValue[] = [
  ConnectionLegendCategory.ADVANCEMENT_STATUS,
  ConnectionLegendCategory.FIELD_COVERAGE
];

/**
 * Domain service providing the symbology legend catalog and live counts for
 * the Connections Advancement Dashboard Map (DashboardMapTab).
 *
 * Open/Closed Principle: new advancement categories or field indicators can be
 * registered here without modifying the floating legend presentation component.
 */
export class DashboardAdvancementMapLegendCatalog {
  static computeCounts(
    liveData: readonly LiveMapConnectionResponse[]
  ): DashboardAdvancementMapCounts {
    let completed = 0;
    let pendingClient = 0;
    let pendingProperty = 0;
    let pendingGeolocation = 0;
    let withFacade = 0;
    let withoutFacade = 0;
    let meterUpdated = 0;
    let withRouteLocation = 0;

    for (const conn of liveData) {
      switch (conn.statusCategory) {
        case 'Completado (Full)':
          completed += 1;
          break;
        case 'Pendiente Datos Cliente':
          pendingClient += 1;
          break;
        case 'Pendiente Ficha Predial':
          pendingProperty += 1;
          break;
        case 'Pendiente Geolocalización':
        default:
          pendingGeolocation += 1;
          break;
      }

      if (conn.hasFacade) {
        withFacade += 1;
      } else {
        withoutFacade += 1;
      }

      if (conn.meterUpdated) {
        meterUpdated += 1;
      }

      if (conn.hasRouteLocation) {
        withRouteLocation += 1;
      }
    }

    return {
      completed,
      pendingClient,
      pendingProperty,
      pendingGeolocation,
      withFacade,
      withoutFacade,
      meterUpdated,
      withRouteLocation
    };
  }

  static getGroups(
    counts?: DashboardAdvancementMapCounts
  ): readonly ConnectionMapLegendGroup[] {
    const items: readonly ConnectionMapLegendItem[] = [
      {
        id: 'adv-completed',
        label: 'Completado (100%)',
        description:
          'Acometida geolocalizada con datos de cliente validados al 100%',
        category: ConnectionLegendCategory.ADVANCEMENT_STATUS,
        symbolType: ConnectionLegendSymbolType.DOT,
        colorHex: '#10b981',
        count: counts?.completed
      },
      {
        id: 'adv-pending-client',
        label: 'Pendiente Datos Cliente',
        description:
          'Falta correo electrónico o teléfono válido del cliente titular',
        category: ConnectionLegendCategory.ADVANCEMENT_STATUS,
        symbolType: ConnectionLegendSymbolType.DOT,
        colorHex: '#f59e0b',
        count: counts?.pendingClient
      },
      {
        id: 'adv-pending-property',
        label: 'Pendiente Ficha Predial',
        description:
          'Falta vincular o completar los datos geográficos de la ficha predial',
        category: ConnectionLegendCategory.ADVANCEMENT_STATUS,
        symbolType: ConnectionLegendSymbolType.DOT,
        colorHex: '#3b82f6',
        count: counts?.pendingProperty
      },
      {
        id: 'adv-pending-geolocation',
        label: 'Pendiente Geolocalización',
        description: 'Falta registrar coordenadas GPS válidas en la acometida',
        category: ConnectionLegendCategory.ADVANCEMENT_STATUS,
        symbolType: ConnectionLegendSymbolType.DOT,
        colorHex: '#ef4444',
        count: counts?.pendingGeolocation
      },
      {
        id: 'field-with-facade',
        label: 'Con Fachada',
        description: 'Acometidas con fotografía de fachada registrada',
        category: ConnectionLegendCategory.FIELD_COVERAGE,
        symbolType: ConnectionLegendSymbolType.DOT,
        colorHex: '#0ea5e9',
        count: counts?.withFacade
      },
      {
        id: 'field-without-facade',
        label: 'Sin Fachada',
        description: 'Acometidas pendientes de captura fotográfica de fachada',
        category: ConnectionLegendCategory.FIELD_COVERAGE,
        symbolType: ConnectionLegendSymbolType.DOT,
        colorHex: '#94a3b8',
        count: counts?.withoutFacade
      },
      {
        id: 'field-meter-updated',
        label: 'Medidor Actualizado',
        description: 'Acometidas cuyo medidor ya fue verificado en campo',
        category: ConnectionLegendCategory.FIELD_COVERAGE,
        symbolType: ConnectionLegendSymbolType.DOT,
        colorHex: '#22c55e',
        count: counts?.meterUpdated
      },
      {
        id: 'field-route-location',
        label: 'Ubicación de Ruta',
        description: 'Acometidas con punto georreferenciado de lectura en ruta',
        category: ConnectionLegendCategory.FIELD_COVERAGE,
        symbolType: ConnectionLegendSymbolType.DOT,
        colorHex: '#8b5cf6',
        count: counts?.withRouteLocation
      }
    ];

    return CATEGORY_ORDER.map((category) => ({
      category,
      title: CATEGORY_TITLES[category] ?? category,
      items: items.filter((item) => item.category === category)
    }));
  }
}
