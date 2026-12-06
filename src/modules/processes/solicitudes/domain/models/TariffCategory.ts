/**
 * TariffCategory — Domain Model
 *
 * Represents a tariff category associated with a property use (`usoPredio`).
 * Pure domain entity with zero infrastructure or UI dependencies.
 */
export interface TariffCategory {
  readonly id: number;
  readonly name: string;
  readonly description: string;
}

export type TariffMatchStrategy = 'exact' | 'alias' | 'none';

export interface TariffResolutionResult {
  readonly category: TariffCategory | null;
  readonly matchedBy: TariffMatchStrategy;
  readonly normalizedPropertyUse: string;
  readonly sourcePropertyUse: string;
}
