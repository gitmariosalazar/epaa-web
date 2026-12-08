import type { TankAnalyticsFilter } from '../models/TankAnalytics';

const MIN_VALID_YEAR = 1990;
const MAX_VALID_YEAR = 2100;
const MAX_TANK_CODE_LENGTH = 60;
const SAFE_TANK_CODE_PATTERN = /^[A-Za-z0-9_\-. ]+$/;

/**
 * Pure domain service that enforces TankAnalyticsFilter invariants before
 * executing any repository query. (SRP)
 */
export class TankAnalyticsFilterValidator {
  static normalize(filter: TankAnalyticsFilter): TankAnalyticsFilter {
    if (
      !Number.isInteger(filter.year) ||
      filter.year < MIN_VALID_YEAR ||
      filter.year > MAX_VALID_YEAR
    ) {
      throw new Error(
        `El año debe ser un número entero entre ${MIN_VALID_YEAR} y ${MAX_VALID_YEAR}.`
      );
    }

    const normalizedTankCode = filter.tankCode.trim();

    if (normalizedTankCode.length === 0) {
      throw new Error('El código del tanque es obligatorio.');
    }

    if (normalizedTankCode.length > MAX_TANK_CODE_LENGTH) {
      throw new Error(
        `El código del tanque no puede exceder ${MAX_TANK_CODE_LENGTH} caracteres.`
      );
    }

    if (!SAFE_TANK_CODE_PATTERN.test(normalizedTankCode)) {
      throw new Error('El código del tanque contiene caracteres no permitidos.');
    }

    return {
      year: filter.year,
      tankCode: normalizedTankCode,
      excludeDecember: filter.excludeDecember
    };
  }
}
