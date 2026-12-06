import type {
  TariffCategory,
  TariffResolutionResult
} from '../../domain/models/TariffCategory';
import {
  PropertyUseTariffResolver,
  type TariffResolverStrategy
} from '../../domain/policies/PropertyUseTariffResolver';
import type { TariffCategoryRepository } from '../../domain/repositories/TariffCategoryRepository';

export interface ResolveTariffByPropertyUseOutput {
  readonly resolution: TariffResolutionResult;
  readonly categories: readonly TariffCategory[];
}

/**
 * ResolveTariffByPropertyUseUseCase — Application Layer (SRP & DIP)
 *
 * Orchestrates loading tariff categories from the injected repository port
 * and applying the injected domain resolution strategy against `usoPredio`.
 */
export class ResolveTariffByPropertyUseUseCase {
  private readonly tariffCategoryRepository: TariffCategoryRepository;
  private readonly resolver: TariffResolverStrategy;

  constructor(
    tariffCategoryRepository: TariffCategoryRepository,
    resolver: TariffResolverStrategy = new PropertyUseTariffResolver()
  ) {
    this.tariffCategoryRepository = tariffCategoryRepository;
    this.resolver = resolver;
  }

  async execute(
    propertyUse?: string | null
  ): Promise<ResolveTariffByPropertyUseOutput> {
    const categories = await this.tariffCategoryRepository.getAll();
    const resolution = this.resolver.resolve(propertyUse, categories);

    return {
      resolution,
      categories
    };
  }
}
