import type { TariffCategory } from '../../domain/models/TariffCategory';
import type { TariffCategoryRepository } from '../../domain/repositories/TariffCategoryRepository';
import { TARIFF_CATEGORIES_CATALOG } from '../data/TariffCategoriesCatalog';

/**
 * StaticTariffCategoryRepository — Infrastructure Adapter
 *
 * Implements `TariffCategoryRepository` backed by the canonical catalog.
 * Can be replaced or wrapped by an HTTP/cached repository without changing
 * any Domain, Application, or Presentation code.
 */
export class StaticTariffCategoryRepository implements TariffCategoryRepository {
  private readonly categories: readonly TariffCategory[];

  constructor(
    categories: readonly TariffCategory[] = TARIFF_CATEGORIES_CATALOG
  ) {
    this.categories = categories;
  }

  async getAll(): Promise<readonly TariffCategory[]> {
    return this.categories;
  }
}
