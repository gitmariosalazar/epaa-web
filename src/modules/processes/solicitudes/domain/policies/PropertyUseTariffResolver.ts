import type {
  TariffCategory,
  TariffResolutionResult
} from '../models/TariffCategory';

/**
 * Normalizes a property use or tariff category name for resilient matching:
 * - trims whitespace
 * - strips diacritics/accents
 * - converts underscores and hyphens to spaces
 * - collapses repeated spaces
 * - uppercases
 */
export const normalizePropertyUseText = (value?: string | null): string => {
  if (!value) return '';

  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
};

/**
 * TariffResolverStrategy — Strategy Port (OCP & LSP)
 *
 * Allows extending or replacing how a `usoPredio` string maps to a TariffCategory.
 */
export interface TariffResolverStrategy {
  resolve(
    propertyUse: string | null | undefined,
    categories: readonly TariffCategory[]
  ): TariffResolutionResult;
}

/**
 * Safe canonical aliases for historical/alternative textual representations.
 * Exact normalized category name matches always take precedence over aliases.
 */
export const DEFAULT_PROPERTY_USE_ALIASES: Readonly<Record<string, string>> = {
  DOMESTICO: 'RESIDENCIAL',
  DOMICILIARIO: 'RESIDENCIAL',
  VIVIENDA: 'RESIDENCIAL',
  COMERCIO: 'COMERCIAL',
  INDUSTRIA: 'INDUSTRIAL',
  PUBLICO: 'OFICIAL RESIDENCIAL',
  'SERVICIO PUBLICO': 'OFICIAL RESIDENCIAL'
};

/**
 * PropertyUseTariffResolver — Domain Policy (SRP & OCP)
 *
 * Pure domain rule that resolves a solicitud's `usoPredio` text to a
 * `TariffCategory` from any provided catalog.
 */
export class PropertyUseTariffResolver implements TariffResolverStrategy {
  private readonly aliases: Readonly<Record<string, string>>;

  constructor(
    aliases: Readonly<Record<string, string>> = DEFAULT_PROPERTY_USE_ALIASES
  ) {
    this.aliases = aliases;
  }

  resolve(
    propertyUse: string | null | undefined,
    categories: readonly TariffCategory[]
  ): TariffResolutionResult {
    const sourcePropertyUse = propertyUse ?? '';
    const normalizedPropertyUse = normalizePropertyUseText(sourcePropertyUse);

    if (!normalizedPropertyUse || categories.length === 0) {
      return {
        category: null,
        matchedBy: 'none',
        normalizedPropertyUse,
        sourcePropertyUse
      };
    }

    const categoriesByNormalizedName = new Map<string, TariffCategory>();
    for (const category of categories) {
      categoriesByNormalizedName.set(
        normalizePropertyUseText(category.name),
        category
      );
    }

    // 1. Exact normalized match (handles case, accents, underscores, hyphens, extra spaces)
    const exactMatch = categoriesByNormalizedName.get(normalizedPropertyUse);
    if (exactMatch) {
      return {
        category: exactMatch,
        matchedBy: 'exact',
        normalizedPropertyUse,
        sourcePropertyUse
      };
    }

    // 2. Alias match (extensible via constructor injection without modifying this class)
    const canonicalAliasTarget = this.aliases[normalizedPropertyUse];
    if (canonicalAliasTarget) {
      const aliasMatch = categoriesByNormalizedName.get(
        normalizePropertyUseText(canonicalAliasTarget)
      );
      if (aliasMatch) {
        return {
          category: aliasMatch,
          matchedBy: 'alias',
          normalizedPropertyUse,
          sourcePropertyUse
        };
      }
    }

    return {
      category: null,
      matchedBy: 'none',
      normalizedPropertyUse,
      sourcePropertyUse
    };
  }
}
