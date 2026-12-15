import { DAY_MS, HOUR_MS, MINUTE_MS, SECOND_MS } from './time.constants.js';
import { USAGE_TIME_ZONE } from './usage.constants.js';

/** Today in Firestore's billing day, and when it and its billing month began. */
export interface IUsageDay {
  /** e.g. `2026-12-15`. */
  readonly day: string;
  readonly start: Date;
  /** Midnight Pacific on the first of the month: Cloud Billing's month. */
  readonly monthStart: Date;
}

const FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: USAGE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/**
 * @param now The current time.
 * @returns The Pacific day `now` falls in, and when it and its month began. In a month in which the
 *   clocks change, the starts can be an hour off, which only moves the count by that hour.
 */
export function usageDay(now: Date): IUsageDay {
  const parts = new Map<string, string>(
    FORMAT.formatToParts(now).map((part) => [part.type, part.value]),
  );
  const part = (type: string): string => parts.get(type) ?? '0';
  const sinceMidnight =
    Number(part('hour')) * HOUR_MS +
    Number(part('minute')) * MINUTE_MS +
    Number(part('second')) * SECOND_MS;
  const start = now.getTime() - sinceMidnight - now.getMilliseconds();
  return {
    day: `${part('year')}-${part('month')}-${part('day')}`,
    start: new Date(start),
    monthStart: new Date(start - (Number(part('day')) - 1) * DAY_MS),
  };
}
