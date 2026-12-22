import type { MapLegendGroup } from '../models/MapLegendItem';

const HYDRAULIC_GIS_LEGEND_GROUPS: readonly MapLegendGroup[] = [
  {
    category: 'INFRASTRUCTURE',
    title: 'Tanques y Plantas',
    items: [
      {
        id: 'gis-plant',
        label: 'Planta de Tratamiento',
        category: 'INFRASTRUCTURE',
        symbolType: 'dot',
        colorHex: '#10b981'
      },
      {
        id: 'gis-tank',
        label: 'Tanque de Reserva',
        category: 'INFRASTRUCTURE',
        symbolType: 'dot',
        colorHex: '#475569'
      },
      {
        id: 'gis-pump',
        label: 'Estación de Bombeo',
        category: 'INFRASTRUCTURE',
        symbolType: 'dot',
        colorHex: '#f97316'
      },
      {
        id: 'gis-source',
        label: 'Captación / Fuente',
        category: 'INFRASTRUCTURE',
        symbolType: 'dot',
        colorHex: '#059669'
      },
      {
        id: 'gis-tank-poly-rancho',
        label: 'Polígono Tanque: El Rancho',
        category: 'INFRASTRUCTURE',
        symbolType: 'line',
        colorHex: '#d946ef'
      },
      {
        id: 'gis-tank-poly-enriquez',
        label: 'Polígono Tanque: Gral. Enríquez',
        category: 'INFRASTRUCTURE',
        symbolType: 'line',
        colorHex: '#84cc16'
      }
    ]
  },
  {
    category: 'SYSTEMS',
    title: 'Zonificación, Válvulas y Simulación',
    items: [
      {
        id: 'gis-zoning',
        label: 'Polígono de Zonificación',
        category: 'SYSTEMS',
        symbolType: 'line',
        colorHex: '#0ea5e9'
      },
      {
        id: 'gis-affected-zone',
        label: 'Zona Afectada (Corte Simulado)',
        category: 'SYSTEMS',
        symbolType: 'line',
        colorHex: '#dc2626'
      },
      {
        id: 'gis-reg-32',
        label: 'Reguladora Ø 32 mm',
        category: 'SYSTEMS',
        symbolType: 'dot',
        colorHex: '#f59e0b'
      },
      {
        id: 'gis-reg-40',
        label: 'Reguladora Ø 40 mm',
        category: 'SYSTEMS',
        symbolType: 'dot',
        colorHex: '#22c55e'
      },
      {
        id: 'gis-reg-50',
        label: 'Reguladora Ø 50 mm',
        category: 'SYSTEMS',
        symbolType: 'dot',
        colorHex: '#06b6d4'
      },
      {
        id: 'gis-reg-90',
        label: 'Reguladora Ø 90 mm',
        category: 'SYSTEMS',
        symbolType: 'dot',
        colorHex: '#8b5cf6'
      },
      {
        id: 'gis-control-valve',
        label: 'Válvula de Control',
        category: 'SYSTEMS',
        symbolType: 'dot',
        colorHex: '#2563eb'
      },
      {
        id: 'gis-closed-valve',
        label: 'Válvula Cerrada (Simulación)',
        category: 'SYSTEMS',
        symbolType: 'dot',
        colorHex: '#b91c1c'
      },
      {
        id: 'gis-affected-connection',
        label: 'Acometida Afectada (Corte)',
        category: 'SYSTEMS',
        symbolType: 'dot',
        colorHex: '#f97316'
      }
    ]
  }
];

export class HydraulicGisLegendCatalog {
  static getGroups(): readonly MapLegendGroup[] {
    return HYDRAULIC_GIS_LEGEND_GROUPS;
  }
}
