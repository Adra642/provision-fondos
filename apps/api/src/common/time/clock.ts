import { Injectable } from '@nestjs/common';

const TIME_ZONE = 'Europe/Madrid';

/** Source of "now"; tests replace it to control dates. */
@Injectable()
export class Clock {
  now(): Date {
    return new Date();
  }
}

/** Calendar year in Madrid, used as the budget period ("año en curso"). */
export function currentPeriod(now: Date): number {
  return Number(
    new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: TIME_ZONE }).format(now),
  );
}

/** Today's date in Madrid as a Date at 00:00 UTC, suitable for `@db.Date` columns. */
export function todayInMadrid(now: Date): Date {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(now);
  return new Date(`${parts}T00:00:00.000Z`);
}

/** Adds whole days to a date. */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

/** Formats a date as AAAA-MM-DD. */
export function toDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}
