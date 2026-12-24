import type { AdvanceDashboardStatsFilter } from '../models/DashboardStats';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const ECUADOR_TIMEZONE = 'America/Guayaquil';

export function getTodayEcuadorIsoDate(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: ECUADOR_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(now);

  const year = parts.find((part) => part.type === 'year')?.value ?? '2026';
  const month = parts.find((part) => part.type === 'month')?.value ?? '01';
  const day = parts.find((part) => part.type === 'day')?.value ?? '01';

  return `${year}-${month}-${day}`;
}

export function subtractDaysIso(isoDate: string, days: number): string {
  const [yearStr, monthStr, dayStr] = isoDate.split('-');
  const utcDate = new Date(
    Date.UTC(Number(yearStr), Number(monthStr) - 1, Number(dayStr))
  );
  utcDate.setUTCDate(utcDate.getUTCDate() - days);

  const year = String(utcDate.getUTCFullYear()).padStart(4, '0');
  const month = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
  const day = String(utcDate.getUTCDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function getFirstDayOfMonthIso(isoDate: string): string {
  const [yearStr, monthStr] = isoDate.split('-');
  return `${yearStr}-${monthStr}-01`;
}

export function isValidIsoCalendarDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() + 1 === month &&
    parsed.getUTCDate() === day
  );
}

export function validateDashboardDateFilter(
  filter?: AdvanceDashboardStatsFilter
): string | null {
  if (!filter) {
    return null;
  }

  const { date, startDate, endDate } = filter;

  if (date && !isValidIsoCalendarDate(date)) {
    return `Fecha inválida "${date}". Usa el formato YYYY-MM-DD.`;
  }

  if (startDate && !isValidIsoCalendarDate(startDate)) {
    return `Fecha inicial inválida "${startDate}". Usa el formato YYYY-MM-DD.`;
  }

  if (endDate && !isValidIsoCalendarDate(endDate)) {
    return `Fecha final inválida "${endDate}". Usa el formato YYYY-MM-DD.`;
  }

  if (startDate && endDate && startDate > endDate) {
    return 'La fecha inicial no puede ser mayor que la fecha final.';
  }

  return null;
}

export function buildCleanDashboardFilter(
  filter?: AdvanceDashboardStatsFilter
): AdvanceDashboardStatsFilter {
  if (!filter) {
    return {};
  }

  return {
    ...(filter.date?.trim() ? { date: filter.date.trim() } : {}),
    ...(filter.startDate?.trim()
      ? { startDate: filter.startDate.trim() }
      : {}),
    ...(filter.endDate?.trim() ? { endDate: filter.endDate.trim() } : {}),
    ...(filter.sector !== undefined && Number.isInteger(filter.sector)
      ? { sector: filter.sector }
      : {}),
    ...(filter.zoneId !== undefined && Number.isInteger(filter.zoneId)
      ? { zoneId: filter.zoneId }
      : {})
  };
}
