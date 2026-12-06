import type { TariffCategory } from '../models/TariffCategory';

/**
 * TariffCategoryRepository — Domain Port (DIP & ISP)
 *
 * Segregated read-only contract for retrieving tariff categories.
 * Allows swapping or composing data sources (static catalog, HTTP endpoint,
 * cache/fallback decorator) without affecting Domain, Application, or UI.
 */
export interface TariffCategoryRepository {
  getAll(): Promise<readonly TariffCategory[]>;
}
