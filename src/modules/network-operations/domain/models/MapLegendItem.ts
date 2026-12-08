export type LegendSymbolType = 'dot' | 'line';

export type LegendCategory = 'INFRASTRUCTURE' | 'SYSTEMS';

export interface MapLegendItem {
  readonly id: string;
  readonly label: string;
  readonly category: LegendCategory;
  readonly symbolType: LegendSymbolType;
  readonly colorHex: string;
}

export interface MapLegendGroup {
  readonly category: LegendCategory;
  readonly title: string;
  readonly items: readonly MapLegendItem[];
}
