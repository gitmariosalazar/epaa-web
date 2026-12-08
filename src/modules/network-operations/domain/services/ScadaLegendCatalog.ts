import type {
  LegendCategory,
  MapLegendGroup,
  MapLegendItem
} from '../models/MapLegendItem';

const CATEGORY_TITLES: Record<LegendCategory, string> = {
  INFRASTRUCTURE: 'Infraestructura',
  SYSTEMS: 'Sistemas'
};

const EPAA_LEGEND_ITEMS: readonly MapLegendItem[] = [
  {
    id: 'treatment-plant',
    label: 'Planta de Tratamiento',
    category: 'INFRASTRUCTURE',
    symbolType: 'dot',
    colorHex: '#10b981'
  },
  {
    id: 'storage-tank',
    label: 'Tanque de Reserva',
    category: 'INFRASTRUCTURE',
    symbolType: 'dot',
    colorHex: '#475569'
  },
  {
    id: 'main-distribution',
    label: 'Red de Distribución Principal',
    category: 'SYSTEMS',
    symbolType: 'line',
    colorHex: '#22c55e'
  },
  {
    id: 'transmission-lines',
    label: 'Líneas de Conducción',
    category: 'SYSTEMS',
    symbolType: 'line',
    colorHex: '#ef4444'
  },
  {
    id: 'household-connections',
    label: 'Acometidas Domiciliarias',
    category: 'SYSTEMS',
    symbolType: 'line',
    colorHex: '#3b82f6'
  },
  {
    id: 'virtual-links',
    label: 'Enlaces Virtuales',
    category: 'SYSTEMS',
    symbolType: 'line',
    colorHex: '#a855f7'
  },
  {
    id: 'hydraulic-sectors',
    label: 'Sectores Hidráulicos',
    category: 'SYSTEMS',
    symbolType: 'line',
    colorHex: '#2dd4bf'
  },
  {
    id: 'selected-hydraulic-sector',
    label: 'Sector Seleccionado',
    category: 'SYSTEMS',
    symbolType: 'line',
    colorHex: '#f59e0b'
  }
];

/**
 * Domain service providing the EPAA water distribution network legend catalog.
 * Follows Open/Closed Principle: new symbology items can be registered here
 * without altering UI legend components.
 */
export class ScadaLegendCatalog {
  static getItems(): readonly MapLegendItem[] {
    return EPAA_LEGEND_ITEMS;
  }

  static getGroups(): readonly MapLegendGroup[] {
    const categories: readonly LegendCategory[] = ['INFRASTRUCTURE', 'SYSTEMS'];
    return categories.map((category) => ({
      category,
      title: CATEGORY_TITLES[category],
      items: EPAA_LEGEND_ITEMS.filter((item) => item.category === category)
    }));
  }
}
