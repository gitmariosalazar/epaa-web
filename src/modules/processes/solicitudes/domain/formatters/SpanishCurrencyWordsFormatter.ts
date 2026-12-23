/**
 * DOMAIN FORMATTER (SRP) — SpanishCurrencyWordsFormatter
 *
 * Pure functions to convert USD monetary values into Ecuadorian legal Spanish
 * uppercase words (e.g. `156.96` -> `"CIENTO CINCUENTA Y SEIS CON 96/100"`)
 * and format official signing dates for EPAA-AA contracts.
 *
 * Strict TypeScript: zero `any`.
 */

const UNITS: readonly string[] = [
  '',
  'UN',
  'DOS',
  'TRES',
  'CUATRO',
  'CINCO',
  'SEIS',
  'SIETE',
  'OCHO',
  'NUEVE'
];

const SPECIAL_TEENS: readonly string[] = [
  'DIEZ',
  'ONCE',
  'DOCE',
  'TRECE',
  'CATORCE',
  'QUINCE',
  'DIECISÉIS',
  'DIECISIETE',
  'DIECIOCHO',
  'DIECINUEVE'
];

const TWENTIES: readonly string[] = [
  'VEINTE',
  'VEINTIÚN',
  'VEINTIDÓS',
  'VEINTITRÉS',
  'VEINTICUATRO',
  'VEINTICINCO',
  'VEINTISÉIS',
  'VEINTISIETE',
  'VEINTIOCHO',
  'VEINTINUEVE'
];

const TENS: readonly string[] = [
  '',
  'DIEZ',
  'VEINTE',
  'TREINTA',
  'CUARENTA',
  'CINCUENTA',
  'SESENTA',
  'SETENTA',
  'OCHENTA',
  'NOVENTA'
];

const HUNDREDS: readonly string[] = [
  '',
  'CIENTO',
  'DOSCIENTOS',
  'TRESCIENTOS',
  'CUATROCIENTOS',
  'QUINIENTOS',
  'SEISCIENTOS',
  'SETECIENTOS',
  'OCHOCIENTOS',
  'NOVECIENTOS'
];

const SPANISH_WEEKDAYS: readonly string[] = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado'
];

const SPANISH_MONTHS: readonly string[] = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre'
];

function convertBelowThousand(n: number): string {
  if (n === 0) return '';
  if (n === 100) return 'CIEN';

  const hundred = Math.floor(n / 100);
  const remainder = n % 100;
  const parts: string[] = [];

  if (hundred > 0) {
    parts.push(HUNDREDS[hundred]);
  }

  if (remainder > 0) {
    if (remainder < 10) {
      parts.push(UNITS[remainder]);
    } else if (remainder < 20) {
      parts.push(SPECIAL_TEENS[remainder - 10]);
    } else if (remainder < 30) {
      parts.push(TWENTIES[remainder - 20]);
    } else {
      const ten = Math.floor(remainder / 10);
      const unit = remainder % 10;
      parts.push(unit > 0 ? `${TENS[ten]} Y ${UNITS[unit]}` : TENS[ten]);
    }
  }

  return parts.join(' ');
}

function integerToSpanishWords(integerPart: number): string {
  if (integerPart === 0) return 'CERO';
  if (integerPart === 1) return 'UN';

  const millions = Math.floor(integerPart / 1_000_000);
  const thousands = Math.floor((integerPart % 1_000_000) / 1_000);
  const remainder = integerPart % 1_000;

  const segments: string[] = [];

  if (millions > 0) {
    segments.push(
      millions === 1
        ? 'UN MILLÓN'
        : `${convertBelowThousand(millions)} MILLONES`
    );
  }

  if (thousands > 0) {
    segments.push(
      thousands === 1 ? 'MIL' : `${convertBelowThousand(thousands)} MIL`
    );
  }

  if (remainder > 0) {
    segments.push(convertBelowThousand(remainder));
  }

  return segments.join(' ');
}

/**
 * Converts a numeric USD amount into legal uppercase words with cents fraction.
 * Example: `156.96` -> `"CIENTO CINCUENTA Y SEIS CON 96/100"`.
 */
export function formatUsdAmountToSpanishWords(amount: number): string {
  const safeAmount = Number.isFinite(amount) && amount >= 0 ? amount : 0;
  const roundedCents = Math.round((safeAmount + Number.EPSILON) * 100);
  const integerPart = Math.floor(roundedCents / 100);
  const centsPart = roundedCents % 100;

  const words = integerToSpanishWords(integerPart);
  const cents = String(centsPart).padStart(2, '0');
  return `${words} CON ${cents}/100`;
}

/**
 * Formats currency with 2 decimal digits (`"156.96"`).
 */
export function formatUsdAmount(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return safe.toFixed(2);
}

/**
 * Formats signing date for `Contrato de Agua Potable` (EPAA-AA-FCO-07):
 * Example: `"Atuntaqui, a los Miércoles, 23 de Diciembre de 2026."`
 */
export function formatWaterContractSigningDate(date: Date): string {
  const validDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const weekday = SPANISH_WEEKDAYS[validDate.getDay()];
  const day = String(validDate.getDate()).padStart(2, '0');
  const month = SPANISH_MONTHS[validDate.getMonth()];
  const year = validDate.getFullYear();
  return `Atuntaqui, a los ${weekday}, ${day} de ${month} de ${year}.`;
}

/**
 * Formats signing date for `Contrato de Canalización` (EPAA-AA-FCO-08):
 * Example: `"23 / DICIEMBRE / 2026"`
 */
export function formatSewerContractSigningDate(date: Date): string {
  const validDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const day = String(validDate.getDate()).padStart(2, '0');
  const month = SPANISH_MONTHS[validDate.getMonth()].toUpperCase();
  const year = validDate.getFullYear();
  return `${day} / ${month} / ${year}`;
}
