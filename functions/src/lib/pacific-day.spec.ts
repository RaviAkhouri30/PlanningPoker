import { describe, expect, it } from 'vitest';
import { usageDay } from './pacific-day.js';

describe('usageDay', () => {
  it('should give the Pacific day and its midnight in winter (UTC-8)', () => {
    expect(usageDay(new Date('2026-12-15T10:30:15.250Z'))).toEqual({
      day: '2026-12-15',
      start: new Date('2026-12-15T08:00:00.000Z'),
      monthStart: new Date('2026-12-01T08:00:00.000Z'),
    });
  });

  it('should still be yesterday in Pacific time early in the UTC day', () => {
    expect(usageDay(new Date('2026-12-15T05:00:00Z')).day).toBe('2026-12-14');
  });

  it('should start the month on the first, at midnight Pacific', () => {
    expect(usageDay(new Date('2027-01-01T09:00:00Z')).monthStart).toEqual(
      new Date('2027-01-01T08:00:00Z'),
    );
  });

  it('should follow summer time (UTC-7)', () => {
    expect(usageDay(new Date('2026-07-01T12:00:00Z')).start).toEqual(
      new Date('2026-07-01T07:00:00Z'),
    );
  });
});
