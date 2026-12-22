import type {
  CreationTimeSnapshot,
  RelativeTimeSnapshot
} from '../domain/CalendarTimeModels';
import { CalendarTimeClassifier } from '../domain/CalendarTimeClassifier';

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3_600;
const SECONDS_PER_DAY = 86_400;
const DAYS_PER_MONTH = 30;
const DAYS_PER_YEAR = 365;

// Reusable Intl formatters (avoid re-instantiation inside large data tables)
const RELATIVE_FORMATTER = new Intl.RelativeTimeFormat('es', {
  numeric: 'auto'
});

const COMPACT_DATE_FORMATTER = new Intl.DateTimeFormat('es-EC', {
  day: '2-digit',
  month: 'short',
  year: 'numeric'
});

const COMPACT_TIME_FORMATTER = new Intl.DateTimeFormat('es-EC', {
  hour: '2-digit',
  minute: '2-digit'
});

const FULL_DATE_FORMATTER = new Intl.DateTimeFormat('es-EC', {
  weekday: 'long',
  day: '2-digit',
  month: 'long',
  year: 'numeric'
});

const FULL_TIME_FORMATTER = new Intl.DateTimeFormat('es-EC', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit'
});

const capitalize = (text: string): string =>
  text ? text.charAt(0).toUpperCase() + text.slice(1) : text;

/**
 * Application-layer formatting service that builds calendar-consistent
 * relative labels, exact localized dates, and detailed elapsed ages.
 */
export const TimelineDateFormatter = {
  formatRelativeLabel(target: Date, now: Date = new Date()): string {
    const diffSeconds = Math.floor((target.getTime() - now.getTime()) / 1000);
    const absSeconds = Math.abs(diffSeconds);
    const sign = diffSeconds >= 0 ? 1 : -1;

    if (absSeconds < SECONDS_PER_MINUTE) {
      return diffSeconds > 0 ? 'En un momento' : 'Hace un momento';
    }

    if (absSeconds < SECONDS_PER_HOUR) {
      const minutes = Math.max(1, Math.floor(absSeconds / SECONDS_PER_MINUTE));
      return capitalize(RELATIVE_FORMATTER.format(sign * minutes, 'minute'));
    }

    if (absSeconds < SECONDS_PER_DAY) {
      const hours = Math.max(1, Math.floor(absSeconds / SECONDS_PER_HOUR));
      return capitalize(RELATIVE_FORMATTER.format(sign * hours, 'hour'));
    }

    const calendarDayDiff = CalendarTimeClassifier.getLocalCalendarDayDiff(
      target,
      now
    );
    const absCalendarDays = Math.abs(calendarDayDiff);

    if (absCalendarDays < DAYS_PER_MONTH) {
      const safeDays = calendarDayDiff !== 0 ? calendarDayDiff : sign;
      return capitalize(RELATIVE_FORMATTER.format(safeDays, 'day'));
    }

    if (absCalendarDays < DAYS_PER_YEAR) {
      const months = Math.max(1, Math.floor(absCalendarDays / DAYS_PER_MONTH));
      return capitalize(RELATIVE_FORMATTER.format(sign * months, 'month'));
    }

    const years = Math.max(1, Math.floor(absCalendarDays / DAYS_PER_YEAR));
    return capitalize(RELATIVE_FORMATTER.format(sign * years, 'year'));
  },

  formatDetailedAge(created: Date, now: Date = new Date()): string {
    const diffMs = now.getTime() - created.getTime();
    if (diffMs < -60_000) return 'Fecha futura';
    if (diffMs < 60_000) return 'Menos de 1 minuto';

    const totalMinutes = Math.floor(diffMs / 60_000);
    if (totalMinutes < 60) {
      return `${totalMinutes} ${totalMinutes === 1 ? 'minuto' : 'minutos'}`;
    }

    const totalHours = Math.floor(totalMinutes / 60);
    if (totalHours < 24) {
      return `${totalHours} ${totalHours === 1 ? 'hora' : 'horas'}`;
    }

    const absCalendarDays = Math.abs(
      CalendarTimeClassifier.getLocalCalendarDayDiff(created, now)
    );
    if (absCalendarDays < DAYS_PER_MONTH) {
      const days = Math.max(1, absCalendarDays);
      return `${days} ${days === 1 ? 'día' : 'días'}`;
    }

    let years = now.getFullYear() - created.getFullYear();
    let months = now.getMonth() - created.getMonth();
    if (now.getDate() < created.getDate()) {
      months -= 1;
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }

    if (years <= 0) {
      const safeMonths = Math.max(1, months);
      return `${safeMonths} ${safeMonths === 1 ? 'mes' : 'meses'}`;
    }

    const yearPart = `${years} ${years === 1 ? 'año' : 'años'}`;
    if (months > 0) {
      return `${yearPart} y ${months} ${months === 1 ? 'mes' : 'meses'}`;
    }
    return yearPart;
  },

  buildRelativeSnapshot(
    target: Date,
    now: Date = new Date()
  ): RelativeTimeSnapshot {
    return {
      status: CalendarTimeClassifier.classifyRelativeStatus(target, now),
      relativeLabel: this.formatRelativeLabel(target, now),
      compactDate: COMPACT_DATE_FORMATTER.format(target),
      compactTime: COMPACT_TIME_FORMATTER.format(target),
      fullDate: capitalize(FULL_DATE_FORMATTER.format(target)),
      fullTime: FULL_TIME_FORMATTER.format(target),
      isoString: target.toISOString()
    };
  },

  buildCreationSnapshot(
    target: Date,
    now: Date = new Date()
  ): CreationTimeSnapshot {
    return {
      tier: CalendarTimeClassifier.classifyCreationTier(target, now),
      chipLabel: COMPACT_DATE_FORMATTER.format(target),
      relativeAge: this.formatRelativeLabel(target, now),
      detailedAge: this.formatDetailedAge(target, now),
      compactTime: COMPACT_TIME_FORMATTER.format(target),
      fullDate: capitalize(FULL_DATE_FORMATTER.format(target)),
      fullTime: FULL_TIME_FORMATTER.format(target),
      isoString: target.toISOString()
    };
  }
} as const;
