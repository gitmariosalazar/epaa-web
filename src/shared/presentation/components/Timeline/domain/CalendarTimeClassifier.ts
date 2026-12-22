import type {
  CreationTimeTier,
  DateInput,
  ParsedDateResult,
  RelativeTimeStatus
} from './CalendarTimeModels';

const MS_PER_DAY = 86_400_000;
const FUTURE_GRACE_SECONDS = 60;
const RECENT_WINDOW_SECONDS = 3_600;
const WEEK_DAYS_WINDOW = 7;
const MONTH_DAYS_WINDOW = 30;

/**
 * Pure domain service encapsulating DST-safe local calendar date comparisons
 * and semantic time tier classification. Accepts an explicit reference clock
 * (`now`) to uphold Dependency Inversion and deterministic unit testing.
 */
export const CalendarTimeClassifier = {
  parseDate(input: DateInput): ParsedDateResult {
    if (input === null || input === undefined || input === '') {
      return { kind: 'empty' };
    }
    const candidate = input instanceof Date ? input : new Date(input);
    if (Number.isNaN(candidate.getTime())) {
      return { kind: 'invalid' };
    }
    return { kind: 'valid', date: candidate };
  },

  /**
   * Computes exact integer difference in local calendar days (`target - now`).
   * Uses Date.UTC with local Y/M/D components to eliminate DST 23h/25h drift.
   *
   * Examples:
   * - Same local calendar day  =>  0
   * - Yesterday                => -1
   * - Two days ago (anteayer)  => -2
   * - Tomorrow                 => +1
   */
  getLocalCalendarDayDiff(target: Date, now: Date): number {
    const targetMidnightUtc = Date.UTC(
      target.getFullYear(),
      target.getMonth(),
      target.getDate()
    );
    const nowMidnightUtc = Date.UTC(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    return Math.round((targetMidnightUtc - nowMidnightUtc) / MS_PER_DAY);
  },

  isSameLocalYear(target: Date, now: Date): boolean {
    return target.getFullYear() === now.getFullYear();
  },

  /**
   * Classifies an update timestamp against the local calendar so a record from
   * yesterday evening never displays as "Hoy" after midnight.
   */
  classifyRelativeStatus(target: Date, now: Date = new Date()): RelativeTimeStatus {
    const diffSeconds = Math.floor((target.getTime() - now.getTime()) / 1000);
    if (diffSeconds > FUTURE_GRACE_SECONDS) {
      return 'future';
    }

    const absSeconds = Math.abs(diffSeconds);
    if (absSeconds < RECENT_WINDOW_SECONDS) {
      return 'recent';
    }

    const calendarDayDiff = this.getLocalCalendarDayDiff(target, now);
    if (calendarDayDiff >= 0) {
      return 'today';
    }
    if (calendarDayDiff === -1) {
      return 'yesterday';
    }
    if (calendarDayDiff >= -WEEK_DAYS_WINDOW) {
      return 'week';
    }
    if (calendarDayDiff >= -MONTH_DAYS_WINDOW) {
      return 'month';
    }
    return 'old';
  },

  /**
   * Classifies a record creation timestamp against the local calendar.
   */
  classifyCreationTier(target: Date, now: Date = new Date()): CreationTimeTier {
    const diffSeconds = Math.floor((target.getTime() - now.getTime()) / 1000);
    if (diffSeconds > FUTURE_GRACE_SECONDS) {
      return 'future';
    }

    const calendarDayDiff = this.getLocalCalendarDayDiff(target, now);
    if (calendarDayDiff >= 0) {
      return 'new';
    }
    if (calendarDayDiff === -1) {
      return 'yesterday';
    }
    if (calendarDayDiff >= -WEEK_DAYS_WINDOW) {
      return 'week';
    }
    if (calendarDayDiff >= -MONTH_DAYS_WINDOW) {
      return 'month';
    }
    if (this.isSameLocalYear(target, now)) {
      return 'year';
    }
    return 'legacy';
  }
} as const;
