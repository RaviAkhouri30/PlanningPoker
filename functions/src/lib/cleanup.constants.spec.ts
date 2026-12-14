import { describe, expect, it } from 'vitest';
import { inactiveSince } from './cleanup.constants.js';

describe('inactiveSince', () => {
  it('should go back twelve months when asked today', () => {
    expect(inactiveSince(new Date('2026-12-14T03:00:00Z'))).toEqual(
      new Date('2025-12-14T03:00:00Z'),
    );
  });
});
