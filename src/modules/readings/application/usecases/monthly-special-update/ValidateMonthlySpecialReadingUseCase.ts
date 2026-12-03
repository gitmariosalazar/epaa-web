import type { UpdateSpecialReadingRequest } from '../../../domain/dto/request/UpdateSpecialReadingRequest';
import type {
  MonthlyReadingValidationResult,
  MonthlySpecialReadingFormState
} from '../../../domain/models/MonthlySpecialReading';
import type { ReadingHistory } from '../../../domain/models/ReadingHistory';
import type { ReadingInfo } from '../../../domain/models/ReadingInfoResponse';

const YEAR_MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

export const DEFAULT_ALLOWED_MONTHS_BACK = 10;

export interface AllowedMonthlyDateRange {
  minYearMonth: string; // YYYY-MM (e.g. "2026-02")
  maxYearMonth: string; // YYYY-MM (e.g. "2026-12")
  minDate: string; // YYYY-MM-DD (e.g. "2026-02-01")
  maxDate: string; // YYYY-MM-DD (e.g. "2026-12-02")
}

/**
 * Pure domain/application rule: computes the allowed inclusive monthly range
 * going `monthsBack` months behind `currentMonth` up to `todayStr`.
 * Single Source of Truth shared between the month DatePicker and history chips.
 */
export const computeAllowedMonthlyDateRange = (
  currentMonth: string,
  todayStr: string,
  monthsBack: number = DEFAULT_ALLOWED_MONTHS_BACK
): AllowedMonthlyDateRange => {
  const normalizedCurrentMonth = currentMonth.trim().substring(0, 7);
  const [year, month] = normalizedCurrentMonth.split('-').map(Number);

  const pastDate = new Date(year, month - 1 - monthsBack, 1);
  const minYear = pastDate.getFullYear();
  const minMonth = String(pastDate.getMonth() + 1).padStart(2, '0');
  const minYearMonth = `${minYear}-${minMonth}`;

  return {
    minYearMonth,
    maxYearMonth: normalizedCurrentMonth,
    minDate: `${minYearMonth}-01`,
    maxDate: todayStr
  };
};

/**
 * Checks whether a normalized "YYYY-MM" period falls within an AllowedMonthlyDateRange.
 */
export const isYearMonthWithinAllowedRange = (
  yearMonth: string,
  range: AllowedMonthlyDateRange
): boolean => {
  const normalized = yearMonth.trim().substring(0, 7);
  if (!YEAR_MONTH_REGEX.test(normalized)) return false;
  return normalized >= range.minYearMonth && normalized <= range.maxYearMonth;
};

const SPANISH_MONTH_TO_NUMBER: Record<string, number> = {
  ENERO: 1,
  FEBRERO: 2,
  MARZO: 3,
  ABRIL: 4,
  MAYO: 5,
  JUNIO: 6,
  JULIO: 7,
  AGOSTO: 8,
  SEPTIEMBRE: 9,
  OCTUBRE: 10,
  NOVIEMBRE: 11,
  DICIEMBRE: 12
};

/**
 * ValidateMonthlySpecialReadingUseCase
 *
 * Layer: Application (Clean Architecture)
 * SOLID:
 *  - SRP: Encapsulates all pure validation and DTO-building rules for monthly special updates.
 *  - OCP: Validation rules can be extended without altering presentation components.
 *  - DIP: Depends exclusively on Domain interfaces.
 */
export class ValidateMonthlySpecialReadingUseCase {
  validateSearchQuery(
    cadastralKey: string,
    yearAndMonth: string
  ): MonthlyReadingValidationResult {
    if (!cadastralKey || cadastralKey.trim().length === 0) {
      return {
        isValid: false,
        errorTitle: 'Clave Catastral Requerida',
        errorMessage: 'Por favor, ingrese una clave catastral para buscar.'
      };
    }

    if (!yearAndMonth || !YEAR_MONTH_REGEX.test(yearAndMonth.trim())) {
      return {
        isValid: false,
        errorTitle: 'Mes Requerido',
        errorMessage:
          'Por favor, seleccione un mes válido (YYYY-MM) para consultar la lectura.'
      };
    }

    return { isValid: true };
  }

  validateBeforeSubmit(
    activeReading: ReadingInfo | null,
    form: MonthlySpecialReadingFormState
  ): MonthlyReadingValidationResult {
    if (!activeReading) {
      return {
        isValid: false,
        errorTitle: 'Lectura No Cargada',
        errorMessage:
          'Primero debe buscar una conexión y seleccionar un mes con lectura registrada.'
      };
    }

    if (!activeReading.permitReading) {
      return {
        isValid: false,
        errorTitle: 'Conexión Bloqueada',
        errorMessage:
          'Esta conexión no permite modificaciones de lectura en su estado actual.'
      };
    }

    if (form.currentReading === '') {
      return {
        isValid: false,
        errorTitle: 'Lectura Actual Requerida',
        errorMessage: 'Por favor, ingrese una lectura actual.'
      };
    }

    if (form.tipoAjusteId === '') {
      return {
        isValid: false,
        errorTitle: 'Tipo de Ajuste Requerido',
        errorMessage: 'Por favor, seleccione un tipo de ajuste.'
      };
    }

    if (form.justificacion.trim() === '') {
      return {
        isValid: false,
        errorTitle: 'Justificación Requerida',
        errorMessage:
          'Por favor, ingrese una justificación detallada para el ajuste especial.'
      };
    }

    const resolvedReadingId = form.currentReadingId || activeReading.readingId;
    if (!resolvedReadingId) {
      return {
        isValid: false,
        errorTitle: 'Sin ID de Lectura',
        errorMessage:
          'No se encontró un identificador de lectura válido para actualizar en el mes seleccionado.'
      };
    }

    return { isValid: true };
  }

  buildRequest(
    activeReading: ReadingInfo,
    form: MonthlySpecialReadingFormState,
    selectedMonth?: string
  ): UpdateSpecialReadingRequest {
    const resolvedMonth = (
      selectedMonth ||
      activeReading.monthReading ||
      ''
    )
      .trim()
      .substring(0, 7);

    return {
      tipoAjusteId: Number(form.tipoAjusteId),
      justificacion: form.justificacion.trim(),
      previousReading:
        form.previousReading === '' ? null : Number(form.previousReading),
      currentReading:
        form.currentReading === '' ? null : Number(form.currentReading),
      meterStatus: 'NORMAL',
      cadastralKey: activeReading.cadastralKey ?? '',
      averageConsumption: activeReading.averageConsumption ?? 0,
      readingMonth: resolvedMonth || undefined,
      photos: form.photos.length > 0 ? form.photos : undefined,
      evidencePhotos: form.photos.length > 0 ? form.photos : undefined,
      images: form.photos.length > 0 ? form.photos : undefined
    };
  }

  /**
   * Normalizes a ReadingHistory record into a "YYYY-MM" string so the UI
   * can safely highlight or match available periods in history.
   */
  extractYearMonthFromHistory(item: ReadingHistory): string | null {
    if (!item.readingYear || !item.readingMonth) return null;
    const raw = item.readingMonth.trim().toUpperCase();
    const monthNum =
      SPANISH_MONTH_TO_NUMBER[raw] || Number.parseInt(raw, 10) || 0;
    if (monthNum < 1 || monthNum > 12) return null;
    return `${item.readingYear}-${String(monthNum).padStart(2, '0')}`;
  }

  getAllowedMonthlyDateRange(
    currentMonth: string,
    todayStr: string,
    monthsBack: number = DEFAULT_ALLOWED_MONTHS_BACK
  ): AllowedMonthlyDateRange {
    return computeAllowedMonthlyDateRange(currentMonth, todayStr, monthsBack);
  }

  isYearMonthWithinRange(
    yearMonth: string,
    range: AllowedMonthlyDateRange
  ): boolean {
    return isYearMonthWithinAllowedRange(yearMonth, range);
  }
}
