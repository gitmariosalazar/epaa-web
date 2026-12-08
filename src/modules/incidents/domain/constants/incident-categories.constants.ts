export const INCIDENT_CATEGORY_IDS = {
  AGUA_POTABLE: 1,
  ALCANTARILLADO: 7,
  RUTA_LECTURA: 8,
  DIRECCION_TECNICA: 9
} as const;

/**
 * Default active incident categories permitted in the Incidents module.
 * Single Source of Truth (Domain Layer — OCP).
 */
export const DEFAULT_PERMITTED_INCIDENT_CATEGORIES: readonly number[] = [
  INCIDENT_CATEGORY_IDS.AGUA_POTABLE,
  INCIDENT_CATEGORY_IDS.ALCANTARILLADO,
  INCIDENT_CATEGORY_IDS.RUTA_LECTURA,
  INCIDENT_CATEGORY_IDS.DIRECCION_TECNICA
];
