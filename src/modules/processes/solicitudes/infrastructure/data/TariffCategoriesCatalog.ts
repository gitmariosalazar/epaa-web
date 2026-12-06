import type { TariffCategory } from '../../domain/models/TariffCategory';

/**
 * Canonical catalog of tariff categories (`categoria_id`, `nombre`, `descripcion`).
 * Kept isolated in Infrastructure so future migration to a remote API only requires
 * providing an HTTP implementation of `TariffCategoryRepository`.
 */
export const TARIFF_CATEGORIES_CATALOG: readonly TariffCategory[] = Object.freeze([
  {
    id: 1,
    name: 'BENEFICENCIA',
    description: 'Tarifas especiales para instituciones de beneficencia'
  },
  {
    id: 2,
    name: 'RESIDENCIAL',
    description: 'Tarifa aplicable a viviendas y domicilios particulares'
  },
  {
    id: 3,
    name: 'INDUSTRIAL',
    description: 'Tarifa para actividades industriales'
  },
  {
    id: 4,
    name: 'OFICIAL RESIDENCIAL',
    description: 'Tarifa residencial para viviendas de entidades públicas'
  },
  {
    id: 5,
    name: 'OFICIAL COMERCIAL',
    description:
      'Tarifa comercial para locales de instituciones gubernamentales'
  },
  {
    id: 6,
    name: 'COMERCIAL',
    description: 'Tarifa para comercios, negocios, locales comerciales'
  },
  {
    id: 7,
    name: 'OFICIAL INDUSTRIAL',
    description: 'Tarifa para actividades Industriales'
  }
]);
